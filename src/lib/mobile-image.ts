import { EVENT_CONFIG } from "@/config/event";

export interface ImagePrepResult {
  ok: boolean;
  file?: File;
  originalBytes: number;
  compressedBytes?: number;
  error?: string;
}

const MAX_LONG_EDGE = 2000;

export function isHeicFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    name.endsWith(".heic") ||
    name.endsWith(".heif")
  );
}

async function decodeToCanvasSource(
  file: File
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; cleanup: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  return await new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("IMAGE_DECODE_FAILED"));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

/**
 * Resizes and compresses mobile camera photos (max 2000px long edge, JPEG/WebP quality ~0.82)
 * so 5–12 MB phone photos fit cleanly under the 5 MB limit. Handles HEIC decoding gracefully.
 */
export async function prepareImageForUpload(file: File): Promise<ImagePrepResult> {
  const originalBytes = file.size;
  const heic = isHeicFile(file);

  // Small standard JPEG/PNG/WebP under 1.5 MB can pass straight through without Canvas if non-HEIC
  if (!heic && originalBytes <= 1.5 * 1024 * 1024 && typeof document !== "undefined") {
    return { ok: true, file, originalBytes, compressedBytes: originalBytes };
  }

  try {
    const src = await decodeToCanvasSource(file);
    try {
      const longEdge = Math.max(src.width, src.height);
      const scale = longEdge > MAX_LONG_EDGE ? MAX_LONG_EDGE / longEdge : 1;
      const targetW = Math.max(1, Math.round(src.width * scale));
      const targetH = Math.max(1, Math.round(src.height * scale));

      // Keep original file if it's already within dimensions & size limit and not HEIC
      if (!heic && scale === 1 && originalBytes <= EVENT_CONFIG.limits.imageMaxBytes) {
        return { ok: true, file, originalBytes, compressedBytes: originalBytes };
      }

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return {
          ok: false,
          originalBytes,
          error: "Could not initialize image compressor in this browser.",
        };
      }
      ctx.drawImage = ctx.drawImage.bind(ctx);
      src.draw(ctx, targetW, targetH);

      const targetMime =
        file.type === "image/webp" ? "image/webp" : "image/jpeg";
      const baseName = file.name.replace(/\.[^.]+$/, "");
      const outExt = targetMime === "image/webp" ? "webp" : "jpg";

      let blob = await canvasToBlob(canvas, targetMime, 0.82);
      if (blob && blob.size > EVENT_CONFIG.limits.imageMaxBytes) {
        blob = await canvasToBlob(canvas, "image/jpeg", 0.68);
      }

      if (!blob) {
        return {
          ok: false,
          originalBytes,
          error: "Image compression failed. Please choose a smaller JPG or PNG.",
        };
      }

      if (blob.size > EVENT_CONFIG.limits.imageMaxBytes) {
        return {
          ok: false,
          originalBytes,
          error: `"${file.name}" is still larger than 5 MB after compression. Please pick a smaller image.`,
        };
      }

      const outFile = new File([blob], `${baseName}.${outExt}`, {
        type: blob.type || "image/jpeg",
        lastModified: Date.now(),
      });

      return {
        ok: true,
        file: outFile,
        originalBytes,
        compressedBytes: outFile.size,
      };
    } finally {
      src.cleanup();
    }
  } catch {
    if (heic) {
      return {
        ok: false,
        originalBytes,
        error:
          "Please choose a JPG or PNG, or set iPhone Camera to Most Compatible.",
      };
    }
    if (originalBytes <= EVENT_CONFIG.limits.imageMaxBytes) {
      return { ok: true, file, originalBytes, compressedBytes: originalBytes };
    }
    return {
      ok: false,
      originalBytes,
      error: `"${file.name}" exceeds 5 MB and could not be compressed in this browser.`,
    };
  }
}
