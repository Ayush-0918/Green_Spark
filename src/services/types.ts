import type { EnvironmentalCategory, PrototypeStatus } from "@/config/event";
import type { FullSubmissionInput, EvaluationInput } from "@/lib/validation";

export type SubmissionStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "shortlisted"
  | "winner";

export type FileKind = "image" | "pdf" | "ppt";

export interface PublicFileItem {
  id: string;
  originalFilename: string;
  fileType: FileKind;
  mimeType: string;
  fileSize: number;
  url: string;
}

export interface ShowcaseProject {
  id: string;
  slug: string;
  submissionCode: string;
  ideaTitle: string;
  category: EnvironmentalCategory;
  description: string;
  problemStatement: string;
  proposedSolution: string;
  environmentalImpact: string;
  prototypeStatus: PrototypeStatus;
  projectUrl?: string | null;
  participantName: string | null;
  institution: string | null;
  featured: boolean;
  status: SubmissionStatus;
  createdAt: string;
  thumbnailUrl: string | null;
  files: PublicFileItem[];
  isSample?: boolean;
}

export interface ShowcaseQuery {
  search?: string;
  category?: EnvironmentalCategory | "All";
  sort?: "latest" | "featured";
  page?: number;
  pageSize?: number;
}

export interface ShowcaseResponse {
  items: ShowcaseProject[];
  total: number;
  page: number;
  pageSize: number;
  showcaseEnabled: boolean;
}

export type LocalFileStatus =
  | "pending"
  | "uploading"
  | "uploaded"
  | "error"
  | "cancelled";

export interface LocalUploadFile {
  id: string;
  file: File;
  kind: FileKind;
  previewUrl?: string;
  originalSize?: number;
  progress?: number;
  status?: LocalFileStatus;
  errorMessage?: string;
}

export interface SubmissionResult {
  ok: boolean;
  mode: "live" | "backend_not_connected";
  submissionCode?: string;
  message: string;
}

export interface AdminSubmissionRow {
  id: string;
  submissionCode: string;
  participantName: string;
  email: string;
  institution: string;
  department: string;
  course: string;
  academicYear: string;
  ideaTitle: string;
  category: EnvironmentalCategory;
  description: string;
  problemStatement: string;
  proposedSolution: string;
  environmentalImpact: string;
  prototypeStatus: PrototypeStatus;
  projectUrl: string | null;
  publicShowcaseConsent: boolean;
  status: SubmissionStatus;
  featured: boolean;
  createdAt: string;
  files: PublicFileItem[];
  averageScore: number | null;
  evaluationCount: number;
  isSample?: boolean;
}

export interface JudgeEvaluationRecord {
  id: string;
  submissionId: string;
  judgeId: string;
  practicalityScore: number;
  environmentalImpactScore: number;
  creativityScore: number;
  presentationScore: number;
  totalScore: number;
  remarks: string;
  evaluatedAt: string;
}

export interface EventSettingsState {
  eventName: string;
  submissionOpen: boolean;
  submissionDeadline: string;
  resultsPublished: boolean;
  publicShowcaseEnabled: boolean;
}

export interface UploadProgressCallbacks {
  onFileProgress?: (
    clientId: string,
    progress: number,
    status: "uploading" | "uploaded" | "error" | "cancelled",
    errorMessage?: string
  ) => void;
  registerCancel?: (cancelFn: () => void) => void;
  uploadedClientIds?: Set<string>;
}

export interface SubmissionService {
  submit(
    payload: FullSubmissionInput,
    files: LocalUploadFile[],
    meta: {
      idempotencyKey: string;
      turnstileToken?: string;
      honeypot?: string;
      startedAt: number;
      callbacks?: UploadProgressCallbacks;
    }
  ): Promise<SubmissionResult>;
}

export interface ShowcaseService {
  list(query: ShowcaseQuery): Promise<ShowcaseResponse>;
  getBySlug(slug: string): Promise<ShowcaseProject | null>;
}

export interface EvaluationService {
  listAssigned(): Promise<AdminSubmissionRow[]>;
  getMyEvaluation(submissionId: string): Promise<JudgeEvaluationRecord | null>;
  saveEvaluation(input: EvaluationInput): Promise<{ ok: boolean; message: string }>;
}

export interface AdminService {
  listSubmissions(): Promise<AdminSubmissionRow[]>;
  updateStatus(
    id: string,
    status: SubmissionStatus,
    featured?: boolean
  ): Promise<{ ok: boolean; message: string }>;
}

export interface SettingsService {
  getSettings(): Promise<EventSettingsState>;
  updateSettings(patch: Partial<EventSettingsState>): Promise<{ ok: boolean; message: string }>;
}
