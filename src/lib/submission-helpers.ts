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
 * Normalizes text for duplicate-idea comparison (case-insensitive, collapsed whitespace).
 */
export function normalizeComparableText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Normalizes a phone number to comparable digits (last 10 digits when country code is included).
 */
export function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

/**
 * Computes normalized duplicate hash of lower-cased email + normalized title.
 */
export function computeDuplicateHash(email: string, title: string): string {
  const normEmail = normalizeComparableText(email);
  const normTitle = normalizeComparableText(title);
  return crypto
    .createHash("sha256")
    .update(`${normEmail}::${normTitle}`)
    .digest("hex");
}

export interface ComparableSubmissionFields {
  email: string;
  phone?: string;
  ideaTitle: string;
  description: string;
  proposedSolution: string;
}

/**
 * Returns whether an incoming submission is a duplicate of an already-completed idea.
 * Different ideas from the same email, phone number, or IP are permitted.
 */
export function detectDuplicateIdea(
  incoming: ComparableSubmissionFields,
  existing: ComparableSubmissionFields
): { duplicate: boolean; message?: string } {
  const inTitle = normalizeComparableText(incoming.ideaTitle);
  const exTitle = normalizeComparableText(existing.ideaTitle);
  const inEmail = normalizeComparableText(incoming.email);
  const exEmail = normalizeComparableText(existing.email);
  const inDesc = normalizeComparableText(incoming.description);
  const exDesc = normalizeComparableText(existing.description);
  const inSol = normalizeComparableText(incoming.proposedSolution);
  const exSol = normalizeComparableText(existing.proposedSolution);

  if (inTitle && inTitle === exTitle) {
    if (inEmail && inEmail === exEmail) {
      return {
        duplicate: true,
        message: "This idea has already been submitted with this email address.",
      };
    }

    const inPhone = normalizePhoneDigits(incoming.phone ?? "");
    const exPhone = normalizePhoneDigits(existing.phone ?? "");
    if (inPhone.length >= 7 && inPhone === exPhone) {
      return {
        duplicate: true,
        message: "This idea has already been submitted with this phone number.",
      };
    }

    if ((inDesc && inDesc === exDesc) || (inSol && inSol === exSol)) {
      return {
        duplicate: true,
        message:
          "This same idea has already been submitted. Please submit a different innovation.",
      };
    }
  }

  if (
    inDesc.length >= 30 &&
    inSol.length >= 20 &&
    inDesc === exDesc &&
    inSol === exSol
  ) {
    return {
      duplicate: true,
      message:
        "An innovation with the same summary and proposed solution has already been submitted.",
    };
  }

  return { duplicate: false };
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
