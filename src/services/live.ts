import type { FullSubmissionInput, EvaluationInput } from "@/lib/validation";
import type {
  AdminSubmissionRow,
  EventSettingsState,
  LocalUploadFile,
  ShowcaseQuery,
  ShowcaseResponse,
  ShowcaseService,
  SubmissionResult,
  SubmissionService,
  SubmissionStatus,
} from "./types";
import { normalizeFileMimeType } from "@/lib/submission-helpers";
import { mockShowcaseService } from "./mock";

const MAX_RELAY_UPLOAD_BYTES = 4 * 1024 * 1024;
const DEFAULT_UPLOAD_TIMEOUT_MS = 120_000;

function extractXhrErrorDetail(xhr: XMLHttpRequest): string {
  const raw = typeof xhr.responseText === "string" ? xhr.responseText.trim() : "";
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw) as { message?: string; error?: string };
    const text = parsed.message || parsed.error;
    return text ? `: ${text.slice(0, 140)}` : "";
  } catch {
    return raw.length <= 140 ? `: ${raw}` : "";
  }
}

function formatUploadFailureReason(codeOrDetail: string): string {
  if (codeOrDetail === "TIMEOUT") {
    return "Upload timed out on slow network.";
  }
  if (codeOrDetail === "NETWORK_ERROR") {
    return "Network connection dropped or storage host unreachable from this network.";
  }
  if (codeOrDetail.startsWith("HTTP_413")) {
    return "File exceeded the storage bucket size limit.";
  }
  if (codeOrDetail.startsWith("HTTP_415") || codeOrDetail.startsWith("HTTP_400")) {
    return `Storage rejected the upload (${codeOrDetail}).`;
  }
  return `Upload error (${codeOrDetail}).`;
}

export function isLiveBackendConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 25_000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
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

function uploadBlobWithXhr(
  url: string,
  file: File,
  onProgress: (pct: number) => void,
  registerXhr: (xhr: XMLHttpRequest) => void,
  options: { timeoutMs?: number; useFormData?: boolean; contentType?: string } = {}
): Promise<void> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_UPLOAD_TIMEOUT_MS;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    registerXhr(xhr);
    xhr.open("PUT", url, true);
    xhr.timeout = timeoutMs;

    let body: XMLHttpRequestBodyInit;
    if (options.useFormData) {
      const fd = new FormData();
      fd.append("cacheControl", "3600");
      fd.append("", file);
      body = fd;
    } else {
      xhr.setRequestHeader(
        "Content-Type",
        options.contentType || file.type || "application/octet-stream"
      );
      body = file;
    }

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`HTTP_${xhr.status}${extractXhrErrorDetail(xhr)}`));
      }
    };
    xhr.onerror = () => reject(new Error("NETWORK_ERROR"));
    xhr.ontimeout = () => reject(new Error("TIMEOUT"));
    xhr.onabort = () => reject(new Error("ABORTED"));
    xhr.send(body);
  });
}

async function uploadViaServerRelay(params: {
  submissionId: string;
  fileId: string;
  idempotencyKey: string;
  file: File;
}): Promise<void> {
  const form = new FormData();
  form.append("submissionId", params.submissionId);
  form.append("fileId", params.fileId);
  form.append("idempotencyKey", params.idempotencyKey);
  form.append("file", params.file);

  const resp = await fetchWithTimeout(
    "/api/submissions/relay-upload",
    { method: "POST", body: form },
    DEFAULT_UPLOAD_TIMEOUT_MS
  );
  if (!resp.ok) {
    const data = (await resp.json().catch(() => ({}))) as { message?: string };
    throw new Error(data.message ? `HTTP_${resp.status}: ${data.message}` : `HTTP_${resp.status}`);
  }
}

export const liveSubmissionService: SubmissionService = {
  async submit(
    payload: FullSubmissionInput,
    files: LocalUploadFile[],
    meta: {
      idempotencyKey: string;
      turnstileToken?: string;
      honeypot?: string;
      startedAt: number;
      callbacks?: UploadProgressCallbacks;
    }
  ): Promise<SubmissionResult> {
    if (!isLiveBackendConfigured()) {
      return {
        ok: false,
        mode: "backend_not_connected",
        message:
          "Supabase environment variables are not configured on this deployment. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to enable live submissions.",
      };
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return {
        ok: false,
        mode: "live",
        message: "You appear to be offline. Reconnect to the internet and tap Retry.",
      };
    }

    let cancelled = false;
    let activeXhr: XMLHttpRequest | null = null;
    meta.callbacks?.registerCancel?.(() => {
      cancelled = true;
      activeXhr?.abort();
    });

    try {
      const initResp = await fetchWithTimeout("/api/submissions/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submission: payload,
          files: files.map((f) => ({
            clientId: f.id,
            originalFilename: f.file.name,
            fileType: f.kind,
            mimeType: normalizeFileMimeType(f.file.name, f.file.type),
            fileSize: f.file.size,
          })),
          idempotencyKey: meta.idempotencyKey,
          turnstileToken: meta.turnstileToken,
          honeypot: meta.honeypot,
          startedAt: meta.startedAt,
        }),
      });

      const initData = (await initResp.json().catch(() => ({}))) as {
        alreadyCompleted?: boolean;
        submissionId?: string;
        submissionCode?: string;
        message?: string;
        uploadTargets?: Array<{
          clientId: string;
          fileId?: string;
          signedUrl: string;
        }>;
      };

      if (!initResp.ok) {
        return {
          ok: false,
          mode: "live",
          message: initData.message || "Could not initialize submission.",
        };
      }

      if (initData.alreadyCompleted && initData.submissionCode) {
        return {
          ok: true,
          mode: "live",
          submissionCode: initData.submissionCode,
          message: `Submission recorded with reference ID ${initData.submissionCode}.`,
        };
      }

      // Sequential one-file-at-a-time upload with backoff retry & resume
      for (const target of initData.uploadTargets ?? []) {
        if (cancelled) {
          return {
            ok: false,
            mode: "live",
            message: "Upload cancelled. Your form data is preserved.",
          };
        }

        const local = files.find((f) => f.id === target.clientId);
        if (!local) continue;

        if (meta.callbacks?.uploadedClientIds?.has(local.id)) {
          meta.callbacks?.onFileProgress?.(local.id, 100, "uploaded");
          continue;
        }

        meta.callbacks?.onFileProgress?.(local.id, 5, "uploading");

        const contentType = normalizeFileMimeType(local.file.name, local.file.type);
        let uploadedOk = false;
        let lastErr = "UPLOAD_FAILED";

        for (let attempt = 0; attempt < 3; attempt++) {
          if (cancelled) break;
          if (typeof navigator !== "undefined" && !navigator.onLine) {
            lastErr = "OFFLINE";
            break;
          }
          try {
            await uploadBlobWithXhr(
              target.signedUrl,
              local.file,
              (pct) => meta.callbacks?.onFileProgress?.(local.id, pct, "uploading"),
              (xhr) => {
                activeXhr = xhr;
              },
              { contentType }
            );
            uploadedOk = true;
            break;
          } catch (err) {
            lastErr = err instanceof Error ? err.message : "UPLOAD_FAILED";
            if (lastErr === "ABORTED") break;

            // Some storage proxies/CORS configs require Supabase FormData PUT instead of raw PUT
            if (
              !target.signedUrl.includes("__mock_storage_put__") &&
              (lastErr.startsWith("HTTP_400") || lastErr.startsWith("HTTP_415"))
            ) {
              try {
                await uploadBlobWithXhr(
                  target.signedUrl,
                  local.file,
                  (pct) => meta.callbacks?.onFileProgress?.(local.id, pct, "uploading"),
                  (xhr) => {
                    activeXhr = xhr;
                  },
                  { useFormData: true }
                );
                uploadedOk = true;
                break;
              } catch (fdErr) {
                lastErr = fdErr instanceof Error ? fdErr.message : lastErr;
              }
            }

            if (attempt < 2) {
              await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
            }
          }
        }

        // Carrier/DNS fallback via same-origin relay for files <= 4 MB when direct storage PUT drops
        if (
          !uploadedOk &&
          !cancelled &&
          (lastErr === "NETWORK_ERROR" || lastErr === "TIMEOUT") &&
          local.file.size <= MAX_RELAY_UPLOAD_BYTES &&
          !target.signedUrl.includes("__mock_storage_put__") &&
          initData.submissionId &&
          target.fileId
        ) {
          try {
            meta.callbacks?.onFileProgress?.(local.id, 65, "uploading");
            await uploadViaServerRelay({
              submissionId: initData.submissionId,
              fileId: target.fileId,
              idempotencyKey: meta.idempotencyKey,
              file: local.file,
            });
            meta.callbacks?.onFileProgress?.(local.id, 100, "uploaded");
            uploadedOk = true;
          } catch (relayErr) {
            lastErr = relayErr instanceof Error ? relayErr.message : lastErr;
          }
        }

        if (!uploadedOk) {
          const msg =
            lastErr === "ABORTED"
              ? "Cancelled"
              : lastErr === "OFFLINE"
              ? "Paused while offline"
              : `Interrupted (${lastErr}). Tap Retry.`;
          meta.callbacks?.onFileProgress?.(
            local.id,
            0,
            lastErr === "ABORTED" ? "cancelled" : "error",
            msg
          );
          return {
            ok: false,
            mode: "live",
            message: `Upload interrupted for "${local.file.name}" (${formatUploadFailureReason(lastErr)}). Your form data and completed files are preserved — tap Retry to resume.`,
          };
        }

        meta.callbacks?.onFileProgress?.(local.id, 100, "uploaded");
      }

      const finalResp = await fetchWithTimeout("/api/submissions/finalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: initData.submissionId }),
      });

      const finalData = (await finalResp.json().catch(() => ({}))) as {
        ok?: boolean;
        submissionCode?: string;
        message?: string;
      };

      if (!finalResp.ok || !finalData.ok) {
        return {
          ok: false,
          mode: "live",
          message:
            finalData.message || "File verification failed during finalize.",
        };
      }

      return {
        ok: true,
        mode: "live",
        submissionCode: finalData.submissionCode,
        message: `Submission verified and recorded. Reference ID: ${finalData.submissionCode}`,
      };
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      return {
        ok: false,
        mode: "live",
        message: isAbort
          ? "Network timeout during upload. Your form draft is preserved — tap Retry."
          : "Network error while submitting. Your form draft is preserved — tap Retry.",
      };
    }
  },
};

export const liveShowcaseService: ShowcaseService = {
  async list(query: ShowcaseQuery): Promise<ShowcaseResponse> {
    if (!isLiveBackendConfigured()) {
      return mockShowcaseService.list(query);
    }

    const params = new URLSearchParams();
    if (query.search) params.set("search", query.search);
    if (query.category && query.category !== "All")
      params.set("category", query.category);
    if (query.sort) params.set("sort", query.sort);
    if (query.page) params.set("page", String(query.page));
    if (query.pageSize) params.set("pageSize", String(query.pageSize));

    const resp = await fetch(`/api/showcase?${params.toString()}`);
    if (!resp.ok) {
      throw new Error("Failed to fetch showcase");
    }
    return (await resp.json()) as ShowcaseResponse;
  },

  async getBySlug(slug: string) {
    if (!isLiveBackendConfigured()) {
      return mockShowcaseService.getBySlug(slug);
    }
    const resp = await fetch(`/api/showcase/${encodeURIComponent(slug)}`);
    if (!resp.ok) return null;
    return await resp.json();
  },
};

export async function fetchAdminSubmissions(): Promise<AdminSubmissionRow[] | null> {
  if (!isLiveBackendConfigured()) return null;
  const resp = await fetch("/api/admin/submissions");
  if (!resp.ok) throw new Error("Unauthorized or failed to load submissions");
  const data = (await resp.json()) as { submissions: AdminSubmissionRow[] };
  return data.submissions;
}

export async function moderateSubmission(
  submissionId: string,
  status: SubmissionStatus,
  featured?: boolean
): Promise<{ ok: boolean; message: string }> {
  const resp = await fetch("/api/admin/submissions", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ submissionId, status, featured }),
  });
  if (!resp.ok) {
    return { ok: false, message: "Failed to update submission status." };
  }
  return { ok: true, message: `Updated status to ${status}.` };
}

export async function fetchEventSettings(): Promise<EventSettingsState | null> {
  if (!isLiveBackendConfigured()) return null;
  const resp = await fetch("/api/admin/settings");
  if (!resp.ok) return null;
  const data = (await resp.json()) as {
    settings?: {
      event_name: string;
      submission_open: boolean;
      submission_deadline: string;
      results_published: boolean;
      public_showcase_enabled: boolean;
    };
  };
  if (!data.settings) return null;
  return {
    eventName: data.settings.event_name,
    submissionOpen: data.settings.submission_open,
    submissionDeadline: data.settings.submission_deadline,
    resultsPublished: data.settings.results_published,
    publicShowcaseEnabled: data.settings.public_showcase_enabled,
  };
}

export async function updateEventSettings(patch: Partial<EventSettingsState>) {
  const resp = await fetch("/api/admin/settings", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  return { ok: resp.ok };
}

export async function saveJudgeEvaluation(input: EvaluationInput) {
  const resp = await fetch("/api/judge/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return (await resp.json()) as { ok?: boolean; error?: string; message?: string };
}
