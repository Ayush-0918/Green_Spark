import type { FileKind } from "@/services/types";

const EXECUTABLE_OR_DANGEROUS_EXT = /\.(exe|bat|cmd|sh|ps1|msi|dll|so|dylib|js|mjs|cjs|ts|html|htm|svg|php|py|rb|jar|scr|vbs)$/i;

export function sanitizeFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "file";
  return base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
}

export function hasSuspiciousExtension(filename: string): boolean {
  const clean = filename.trim().toLowerCase();
  if (EXECUTABLE_OR_DANGEROUS_EXT.test(clean)) return true;

  // Reject double extensions like "prototype.pdf.exe" or "image.png.html"
  const parts = clean.split(".");
  if (parts.length > 2) {
    const intermediate = parts.slice(1, -1);
    const badMiddle = new Set(["exe", "sh", "js", "html", "htm", "svg", "php", "bat", "cmd"]);
    if (intermediate.some((p) => badMiddle.has(p))) return true;
  }
  return false;
}

export interface MagicCheckResult {
  valid: boolean;
  detectedMime?: string;
  reason?: string;
}

/**
 * Verifies actual file header magic bytes against expected FileKind and MIME type.
 */
export function verifyMagicBytes(
  bytes: Uint8Array,
  expectedKind: FileKind,
  declaredMime: string,
  filename: string
): MagicCheckResult {
  if (hasSuspiciousExtension(filename)) {
    return { valid: false, reason: "Dangerous or double file extension rejected." };
  }

  if (bytes.length < 12) {
    return { valid: false, reason: "File is empty or too small to be valid." };
  }

  // Reject SVG / HTML / script payloads disguised under another extension
  const headText = new TextDecoder("utf-8", { fatal: false })
    .decode(bytes.slice(0, 256))
    .trimStart()
    .toLowerCase();
  if (
    headText.startsWith("<svg") ||
    headText.startsWith("<!doctype html") ||
    headText.startsWith("<html") ||
    headText.includes("<script")
  ) {
    return { valid: false, reason: "Active HTML/SVG script content rejected." };
  }

  // Reject PE/ELF/Mach-O/Shebang executables
  if (
    (bytes[0] === 0x4d && bytes[1] === 0x5a) || // MZ (PE)
    (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) || // ELF
    (bytes[0] === 0x23 && bytes[1] === 0x21) // #!
  ) {
    return { valid: false, reason: "Executable binary signature rejected." };
  }

  if (expectedKind === "image") {
    // JPEG: FF D8 FF
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      if (declaredMime !== "image/jpeg") {
        return { valid: false, reason: "MIME mismatch for JPEG signature." };
      }
      return { valid: true, detectedMime: "image/jpeg" };
    }
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    ) {
      if (declaredMime !== "image/png") {
        return { valid: false, reason: "MIME mismatch for PNG signature." };
      }
      return { valid: true, detectedMime: "image/png" };
    }
    // WebP: RIFF....WEBP
    if (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    ) {
      if (declaredMime !== "image/webp") {
        return { valid: false, reason: "MIME mismatch for WebP signature." };
      }
      return { valid: true, detectedMime: "image/webp" };
    }
    return { valid: false, reason: "Invalid or unsupported image magic bytes." };
  }

  if (expectedKind === "pdf") {
    // %PDF-
    if (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    ) {
      if (declaredMime !== "application/pdf") {
        return { valid: false, reason: "MIME mismatch for PDF signature." };
      }
      return { valid: true, detectedMime: "application/pdf" };
    }
    return { valid: false, reason: "Invalid PDF signature (%PDF- missing)." };
  }

  if (expectedKind === "ppt") {
    // OLE2 (.ppt): D0 CF 11 E0 A1 B1 1A E1
    const isOle =
      bytes[0] === 0xd0 &&
      bytes[1] === 0xcf &&
      bytes[2] === 0x11 &&
      bytes[3] === 0xe0 &&
      bytes[4] === 0xa1 &&
      bytes[5] === 0xb1 &&
      bytes[6] === 0x1a &&
      bytes[7] === 0xe1;
    // ZIP/OOXML (.pptx): PK 03 04
    const isZip =
      bytes[0] === 0x50 &&
      bytes[1] === 0x4b &&
      bytes[2] === 0x03 &&
      bytes[3] === 0x04;

    if (isOle && declaredMime === "application/vnd.ms-powerpoint") {
      return { valid: true, detectedMime: "application/vnd.ms-powerpoint" };
    }
    if (
      isZip &&
      declaredMime ===
        "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    ) {
      return {
        valid: true,
        detectedMime:
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      };
    }
    return { valid: false, reason: "Invalid PPT/PPTX signature or MIME mismatch." };
  }

  return { valid: false, reason: "Unsupported file kind." };
}
