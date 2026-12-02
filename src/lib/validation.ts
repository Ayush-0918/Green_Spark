import { z } from "zod";
import { EVENT_CONFIG } from "@/config/event";

export function countWords(value: string): number {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^0\.0\.0\.0$/,
  /^\[?::1\]?$/,
  /^169\.254\./,
  /\.local$/i,
  /\.internal$/i,
];

export function isSafeHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || PRIVATE_HOST_PATTERNS.some((re) => re.test(host))) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export const participantSchema = z.object({
  participantName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must be 120 characters or fewer."),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(180, "Email is too long."),
  institution: z
    .string()
    .trim()
    .min(2, "College or university name is required.")
    .max(180, "Institution name is too long."),
  department: z
    .string()
    .trim()
    .min(2, "Department is required.")
    .max(120, "Department name is too long."),
  course: z
    .string()
    .trim()
    .min(2, "Course is required.")
    .max(120, "Course name is too long."),
  academicYear: z
    .string()
    .trim()
    .min(1, "Academic year or level is required.")
    .max(40, "Academic year is too long."),
  rollNumber: z
    .string()
    .trim()
    .max(60, "Roll number must be 60 characters or fewer."),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^[+\d\s()-]{7,20}$/.test(val),
      "Enter a valid phone number (7–20 digits) or leave blank."
    ),
});

export const innovationSchema = z.object({
  ideaTitle: z
    .string()
    .trim()
    .min(4, "Innovation title must be at least 4 characters.")
    .max(
      EVENT_CONFIG.limits.maxTitleLength,
      `Title must be ${EVENT_CONFIG.limits.maxTitleLength} characters or fewer.`
    ),
  category: z.enum(EVENT_CONFIG.categories, {
    message: "Select an environmental category.",
  }),
  description: z
    .string()
    .trim()
    .min(10, "Provide a concise summary of at least 10 characters.")
    .refine(
      (val) => countWords(val) <= EVENT_CONFIG.limits.descriptionMaxWords,
      `Summary must not exceed ${EVENT_CONFIG.limits.descriptionMaxWords} words.`
    ),
  problemStatement: z
    .string()
    .trim()
    .min(20, "Describe the environmental problem (at least 20 characters).")
    .max(
      EVENT_CONFIG.limits.maxLongTextLength,
      `Problem statement must be ${EVENT_CONFIG.limits.maxLongTextLength} characters or fewer.`
    ),
  proposedSolution: z
    .string()
    .trim()
    .min(20, "Describe your proposed solution (at least 20 characters).")
    .max(
      EVENT_CONFIG.limits.maxLongTextLength,
      `Proposed solution must be ${EVENT_CONFIG.limits.maxLongTextLength} characters or fewer.`
    ),
  environmentalImpact: z
    .string()
    .trim()
    .min(20, "Describe the expected environmental impact (at least 20 characters).")
    .max(
      EVENT_CONFIG.limits.maxLongTextLength,
      `Expected impact must be ${EVENT_CONFIG.limits.maxLongTextLength} characters or fewer.`
    ),
  prototypeStatus: z.enum(EVENT_CONFIG.prototypeStatuses, {
    message: "Select your current prototype status.",
  }),
});

export const materialsSchema = z.object({
  projectUrl: z
    .string()
    .trim()
    .refine(
      (val) => isSafeHttpsUrl(val),
      "Project link must be a valid public https:// URL."
    ),
});

export const consentSchema = z.object({
  originalityDeclaration: z
    .boolean()
    .refine((val) => val === true, "You must confirm originality to submit."),
  institutionalEvaluationConsent: z
    .boolean()
    .refine(
      (val) => val === true,
      "Consent for institutional evaluation is required."
    ),
  publicShowcaseConsent: z.boolean(),
});

export const fullSubmissionSchema = participantSchema
  .merge(innovationSchema)
  .merge(materialsSchema)
  .merge(consentSchema);

export type ParticipantInput = z.infer<typeof participantSchema>;
export type InnovationInput = z.infer<typeof innovationSchema>;
export type MaterialsInput = z.infer<typeof materialsSchema>;
export type ConsentInput = z.infer<typeof consentSchema>;
export type FullSubmissionInput = z.infer<typeof fullSubmissionSchema>;

export const evaluationSchema = z.object({
  submissionId: z.string().uuid(),
  practicalityScore: z.number().int().min(0).max(30),
  environmentalImpactScore: z.number().int().min(0).max(30),
  creativityScore: z.number().int().min(0).max(25),
  presentationScore: z.number().int().min(0).max(15),
  remarks: z.string().trim().max(2000).optional().default(""),
});

export type EvaluationInput = z.infer<typeof evaluationSchema>;
