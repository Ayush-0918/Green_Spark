import crypto from "node:crypto";
import { EVENT_CONFIG } from "@/config/event";

/**
 * Generates a human-friendly unique submission code like GS26-A4K9P2.
 */
export function generateSubmissionCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `GS26-${suffix}`;
}

/**
 * Computes normalized duplicate hash of lower-cased email + normalized title.
 */
export function computeDuplicateHash(email: string, title: string): string {
  const normEmail = email.trim().toLowerCase();
  const normTitle = title.trim().toLowerCase().replace(/\s+/g, " ");
  return crypto
    .createHash("sha256")
    .update(`${normEmail}::${normTitle}`)
    .digest("hex");
}

/**
 * Server-side enforcement of submission open flag and Asia/Kolkata deadline.
 */
export function isSubmissionWindowOpen(params: {
  submissionOpen: boolean;
  deadlineISO: string;
  nowMs?: number;
}): { open: boolean; reason?: string } {
  if (!params.submissionOpen) {
    return { open: false, reason: "Submissions are currently closed by organizers." };
  }
  const deadlineMs = new Date(params.deadlineISO || EVENT_CONFIG.dates.deadlineISO).getTime();
  const now = params.nowMs ?? Date.now();
  if (Number.isNaN(deadlineMs) || now > deadlineMs) {
    return {
      open: false,
      reason: `Submission deadline (${EVENT_CONFIG.dates.deadlineDisplay}) has passed.`,
    };
  }
  return { open: true };
}

/**
 * Normalizes missing or legacy mobile/browser MIME strings for supported file extensions.
 */
export function normalizeFileMimeType(filename: string, rawMime: string): string {
  const mime = rawMime.trim().toLowerCase();
  const ext = filename.trim().toLowerCase().split(".").pop() ?? "";

  if (ext === "pdf" && (!mime || mime === "application/octet-stream" || mime.includes("pdf"))) {
    return "application/pdf";
  }
  if (ext === "ppt" && (!mime || mime === "application/octet-stream" || mime.includes("powerpoint"))) {
    return "application/vnd.ms-powerpoint";
  }
  if (ext === "pptx" && (!mime || mime === "application/octet-stream")) {
    return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  }
  if ((ext === "jpg" || ext === "jpeg") && (!mime || mime === "application/octet-stream" || mime === "image/jpg")) {
    return "image/jpeg";
  }
  if (ext === "png" && (!mime || mime === "application/octet-stream")) {
    return "image/png";
  }
  if (ext === "webp" && (!mime || mime === "application/octet-stream")) {
    return "image/webp";
  }
  return rawMime.trim() || "application/octet-stream";
}
