"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Copy,
  FileText,
  Info,
  RotateCw,
  Trash2,
  Upload,
  WifiOff,
  X,
} from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import { normalizeFileMimeType } from "@/lib/submission-helpers";
import { BrandLogos } from "@/components/BrandLogos";
import { prepareImageForUpload } from "@/lib/mobile-image";
import {
  countWords,
  fullSubmissionSchema,
  type FullSubmissionInput,
} from "@/lib/validation";
import { liveSubmissionService } from "@/services/live";
import type { FileKind, LocalUploadFile, SubmissionResult } from "@/services/types";

const DRAFT_STORAGE_KEY = "green_spark_2026_submission_draft_v1";

const STEPS = [
  { id: 0, code: "01", title: "Participant" },
  { id: 1, code: "02", title: "Innovation" },
  { id: 2, code: "03", title: "Materials" },
  { id: 3, code: "04", title: "Review & Submit" },
] as const;

const STEP_FIELDS: Record<number, (keyof FullSubmissionInput)[]> = {
  0: [
    "participantName",
    "email",
    "institution",
    "department",
    "course",
    "academicYear",
    "rollNumber",
    "phone",
  ],
  1: [
    "ideaTitle",
    "category",
    "description",
    "problemStatement",
    "proposedSolution",
    "environmentalImpact",
    "prototypeStatus",
  ],
  2: ["projectUrl"],
  3: [
    "originalityDeclaration",
    "institutionalEvaluationConsent",
    "publicShowcaseConsent",
  ],
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function classifyFile(file: File): FileKind | null {
  const lower = file.name.toLowerCase();
  if (
    ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"].includes(
      file.type
    ) ||
    /\.(jpe?g|png|webp|heic|heif)$/i.test(lower)
  ) {
    return "image";
  }
  if (file.type === "application/pdf" || lower.endsWith(".pdf")) {
    return "pdf";
  }
  if (
    [
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ].includes(file.type) ||
    /\.(ppt|pptx)$/i.test(lower)
  ) {
    return "ppt";
  }
  return null;
}

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

export function SubmitFormClient() {
  const [step, setStep] = useState(0);
  const [files, setFiles] = useState<LocalUploadFile[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [liveMessage, setLiveMessage] = useState("");
  const [submitResult, setSubmitResult] = useState<SubmissionResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    () => true
  );
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [startedAt] = useState(() => Date.now());
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);
  const cancelUploadRef = useRef<(() => void) | null>(null);
  const uploadedClientIdsRef = useRef<Set<string>>(new Set());
  const dropZoneId = useId();

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm<FullSubmissionInput>({
    resolver: zodResolver(fullSubmissionSchema),
    mode: "onBlur",
    defaultValues: {
      participantName: "",
      email: "",
      institution: "",
      department: "",
      course: "",
      academicYear: "",
      rollNumber: "",
      phone: "",
      ideaTitle: "",
      category: EVENT_CONFIG.categories[0],
      description: "",
      problemStatement: "",
      proposedSolution: "",
      environmentalImpact: "",
      prototypeStatus: EVENT_CONFIG.prototypeStatuses[0],
      projectUrl: "",
      originalityDeclaration: false,
      institutionalEvaluationConsent: false,
      publicShowcaseConsent: false,
    },
  });

  const watchedValues = watch();
  const descriptionWords = countWords(watchedValues.description ?? "");
  const totalBytes = files.reduce((sum, f) => sum + f.file.size, 0);
  const imageCount = files.filter((f) => f.kind === "image").length;

  // Restore local draft (text fields only, never files)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<FullSubmissionInput>;
        reset({ ...watchedValues, ...parsed });
        setLiveMessage("Restored saved text draft from this browser.");
      }
    } catch {
      // Ignore malformed draft
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Autosave text fields to localStorage
  useEffect(() => {
    if (!isDirty) return;
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(watchedValues));
    } catch {
      // Ignore storage quota errors
    }
  }, [watchedValues, isDirty]);

  // visualViewport keyboard awareness
  useEffect(() => {
    if (typeof window === "undefined") return;
    const vv = window.visualViewport;
    const onResize = () => {
      if (!vv) return;
      setKeyboardOpen(vv.height < window.innerHeight * 0.78);
    };
    vv?.addEventListener("resize", onResize);

    return () => {
      vv?.removeEventListener("resize", onResize);
    };
  }, []);

  // Unsaved changes / active upload guard
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (submitting || ((isDirty || files.length > 0) && !submitResult?.ok)) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty, files.length, submitResult, submitting]);

  // Cleanup object URLs
  useEffect(() => {
    return () => {
      files.forEach((f) => {
        if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
      });
    };
  }, [files]);

  async function addIncomingFiles(incoming: FileList | null) {
    if (!incoming || incoming.length === 0) return;
    setFileError(null);
    setCompressing(true);

    try {
      const nextFiles = [...files];
      for (const rawFile of Array.from(incoming)) {
        const kind = classifyFile(rawFile);
        if (!kind) {
          setFileError(
            `Unsupported file "${rawFile.name}". Allowed: JPEG, PNG, WebP, PDF, PPT, or PPTX.`
          );
          continue;
        }

        let processedFile = rawFile;
        const originalSize = rawFile.size;

        if (kind === "image") {
          const currentImages = nextFiles.filter((f) => f.kind === "image").length;
          if (currentImages >= EVENT_CONFIG.limits.maxImages) {
            setFileError(`Maximum ${EVENT_CONFIG.limits.maxImages} prototype images allowed.`);
            continue;
          }
          const prep = await prepareImageForUpload(rawFile);
          if (!prep.ok || !prep.file) {
            setFileError(prep.error || "Could not prepare image.");
            continue;
          }
          processedFile = prep.file;
          if (processedFile.size > EVENT_CONFIG.limits.imageMaxBytes) {
            setFileError(`"${processedFile.name}" exceeds the 5 MB per-image limit.`);
            continue;
          }
        }

        if (kind === "pdf") {
          const currentPdfs = nextFiles.filter((f) => f.kind === "pdf").length;
          if (currentPdfs >= EVENT_CONFIG.limits.maxPdfs) {
            setFileError("Maximum 1 PDF brief allowed. Remove the existing PDF to replace it.");
            continue;
          }
          if (processedFile.size > EVENT_CONFIG.limits.pdfMaxBytes) {
            setFileError(`"${processedFile.name}" exceeds the 10 MB PDF limit.`);
            continue;
          }
        }

        if (kind === "ppt") {
          const currentPpts = nextFiles.filter((f) => f.kind === "ppt").length;
          if (currentPpts >= EVENT_CONFIG.limits.maxPpts) {
            setFileError("Maximum 1 PPT/PPTX deck allowed. Remove the existing deck to replace it.");
            continue;
          }
          if (processedFile.size > EVENT_CONFIG.limits.pptMaxBytes) {
            setFileError(`"${processedFile.name}" exceeds the 15 MB presentation limit.`);
            continue;
          }
        }

        // Normalize MIME and materialize document bytes into memory so mobile content URIs
        // (e.g. Android PDFs picked from WhatsApp/Downloads) never go stale before Step 4 submit.
        if (kind !== "image") {
          const normalizedMime = normalizeFileMimeType(
            processedFile.name,
            processedFile.type
          );
          try {
            const buffer = await processedFile.arrayBuffer();
            processedFile = new File([buffer], processedFile.name, {
              type: normalizedMime,
              lastModified: processedFile.lastModified || Date.now(),
            });
          } catch {
            if (processedFile.type !== normalizedMime) {
              processedFile = new File([processedFile], processedFile.name, {
                type: normalizedMime,
                lastModified: processedFile.lastModified || Date.now(),
              });
            }
          }
        }

        const projectedTotal =
          nextFiles.reduce((s, f) => s + f.file.size, 0) + processedFile.size;
        if (projectedTotal > EVENT_CONFIG.limits.totalMaxBytes) {
          setFileError("Total upload size across all files cannot exceed 30 MB.");
          continue;
        }

        const previewUrl =
          kind === "image" ? URL.createObjectURL(processedFile) : undefined;
        nextFiles.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file: processedFile,
          kind,
          previewUrl,
          originalSize,
          progress: 0,
          status: "pending",
        });
      }

      setFiles(nextFiles);
      setLiveMessage(`Attached ${nextFiles.length} file(s).`);
    } finally {
      setCompressing(false);
    }
  }

  function removeFile(id: string) {
    if (submitting) cancelUploadRef.current?.();
    uploadedClientIdsRef.current.delete(id);
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
    setFileError(null);
  }

  async function goToStep(targetStep: number) {
    if (submitting) return;
    if (targetStep > step) {
      const fields = STEP_FIELDS[step] ?? [];
      const valid = await trigger(fields);
      if (!valid) {
        setLiveMessage("Please fix the highlighted fields before continuing.");
        setTimeout(() => errorSummaryRef.current?.focus(), 50);
        return;
      }
      if (step === 2 && imageCount < EVENT_CONFIG.limits.minImages) {
        setFileError("At least one prototype image (JPEG, PNG, or WebP) is required.");
        setLiveMessage("At least one prototype image is required.");
        return;
      }
    }
    setStep(targetStep);
    setLiveMessage(`Step ${targetStep + 1} of ${STEPS.length}: ${STEPS[targetStep].title}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function onFormSubmit(data: FullSubmissionInput) {
    if (submittingRef.current) return;
    if (imageCount < EVENT_CONFIG.limits.minImages) {
      setStep(2);
      setFileError("At least one prototype image (JPEG, PNG, or WebP) is required.");
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitResult(null);

    let wakeLock: { release?: () => Promise<void> } | null = null;
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock) {
        wakeLock = await nav.wakeLock.request("screen").catch(() => null);
      }

      const result = await liveSubmissionService.submit(data, files, {
        idempotencyKey,
        honeypot,
        startedAt,
        callbacks: {
          uploadedClientIds: uploadedClientIdsRef.current,
          registerCancel: (fn) => {
            cancelUploadRef.current = fn;
          },
          onFileProgress: (clientId, progress, status, errorMessage) => {
            if (status === "uploaded") {
              uploadedClientIdsRef.current.add(clientId);
            }
            setFiles((prev) =>
              prev.map((f) =>
                f.id === clientId
                  ? { ...f, progress, status, errorMessage }
                  : f
              )
            );
          },
        },
      });
      setSubmitResult(result);
      setLiveMessage(result.message);
      if (result.ok) {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    } finally {
      wakeLock?.release?.().catch(() => {});
      cancelUploadRef.current = null;
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function onInvalidSubmit() {
    setLiveMessage("Submission has validation errors. Please review the form.");
    setTimeout(() => errorSummaryRef.current?.focus(), 50);
  }

  const stepErrors = STEP_FIELDS[step]
    .map((key) => errors[key]?.message)
    .filter((m): m is string => Boolean(m));

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12">

        {/* Live region for screen readers */}
        <div className="sr-only" aria-live="polite">
          {liveMessage}
        </div>

        {/* Offline detection banner */}
        {!isOnline && (
          <div
            role="alert"
            className="mb-6 border border-ink bg-ink text-paper p-4 flex items-center gap-3 font-mono text-xs"
          >
            <WifiOff className="h-4 w-4 text-lime shrink-0" aria-hidden="true" />
            <span>
              You are offline. Your form draft is saved locally — reconnect to
              upload files and submit.
            </span>
          </div>
        )}

        {/* Active upload keep-awake hint */}
        {submitting && (
          <div
            role="status"
            className="mb-6 border border-ink bg-lime p-4 flex items-center justify-between gap-3 font-mono text-xs text-ink"
          >
            <span>
              Uploading files one at a time… <strong>Keep this page open</strong>{" "}
              until your reference ID appears.
            </span>
            <button
              type="button"
              onClick={() => cancelUploadRef.current?.()}
              className="min-h-[44px] border border-ink bg-paper px-3 py-1.5 font-semibold uppercase"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Compact mobile stepper + thin lime progress bar */}
        <nav aria-label="Submission steps" className="mb-6 sm:mb-8">
          <div className="sm:hidden border border-ink bg-mint p-3.5 space-y-2.5">
            <div className="flex items-center justify-between font-mono text-xs uppercase tracking-wider text-ink">
              <span>
                Step {step + 1} of {STEPS.length}
              </span>
              <span className="font-semibold text-forest">
                {STEPS[step].title}
              </span>
            </div>
            <div className="h-1.5 w-full bg-paper border border-ink/30 overflow-hidden">
              <div
                style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
                className="h-full bg-lime transition-all duration-300"
              />
            </div>
          </div>

          <ol className="hidden sm:grid sm:grid-cols-4 border border-ink bg-mint">
            {STEPS.map((s, idx) => {
              const isCurrent = idx === step;
              const isDone = idx < step;
              return (
                <li
                  key={s.id}
                  className={`border-r last:border-r-0 border-ink ${
                    isCurrent ? "bg-lime" : isDone ? "bg-sage/70" : "bg-paper"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => idx <= step && goToStep(idx)}
                    disabled={idx > step || submitting}
                    aria-current={isCurrent ? "step" : undefined}
                    className="w-full min-h-[48px] px-3 py-3 text-left flex items-center justify-between gap-2 disabled:opacity-60"
                  >
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-widest text-charcoal">
                        Step {s.code}
                      </div>
                      <div className="font-mono text-xs font-semibold text-ink">
                        {s.title}
                      </div>
                    </div>
                    {isDone && (
                      <Check className="h-4 w-4 text-forest shrink-0" aria-hidden="true" />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Error summary */}
        {stepErrors.length > 0 && (
          <div
            ref={errorSummaryRef}
            tabIndex={-1}
            role="alert"
            className="mb-6 border border-ink bg-paper p-4 border-l-4 border-l-ink"
          >
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              Please resolve the following before continuing:
            </div>
            <ul className="mt-2 list-disc pl-5 text-sm text-charcoal space-y-1">
              {stepErrors.map((msg, i) => (
                <li key={i}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Submission result / confirmed screen */}
        {submitResult && (
          <div
            role="status"
            className={`mb-6 border border-ink p-5 sm:p-6 space-y-4 ${
              submitResult.ok ? "bg-mint" : "bg-sage/70"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-ink/20 pb-4">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-forest">
                <Info className="h-4 w-4" aria-hidden="true" />
                {submitResult.ok
                  ? "Submission Confirmed"
                  : submitResult.mode === "backend_not_connected"
                  ? "Backend Not Configured Yet"
                  : "Submission Attention Required"}
              </div>
              {submitResult.ok && <BrandLogos compact />}
            </div>

            {submitResult.ok && submitResult.submissionCode && (
              <div className="space-y-3">
                <div className="border border-ink bg-lime p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-widest text-charcoal">
                      Official Reference ID
                    </div>
                    <div className="font-mono text-2xl sm:text-3xl font-bold text-ink tracking-wider">
                      {submitResult.submissionCode}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(submitResult.submissionCode || "");
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 2500);
                      } catch {
                        // Clipboard fallback ignored
                      }
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 border border-ink bg-paper px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        Copy ID
                      </>
                    )}
                  </button>
                </div>
                <p className="font-mono text-xs uppercase tracking-wider text-forest">
                  Take a screenshot or copy this reference ID for your records.
                </p>
              </div>
            )}

            <p className="text-sm text-ink leading-relaxed">
              {submitResult.message}
            </p>

            {!submitResult.ok && submitResult.mode === "live" && (
              <button
                type="button"
                onClick={handleSubmit(onFormSubmit, onInvalidSubmit)}
                disabled={submitting || !isOnline}
                className="inline-flex min-h-[48px] items-center gap-2 border border-ink bg-lime px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm disabled:opacity-50"
              >
                <RotateCw className="h-4 w-4" aria-hidden="true" />
                Retry Remaining Upload
              </button>
            )}
          </div>
        )}

        <form
          onSubmit={handleSubmit(onFormSubmit, onInvalidSubmit)}
          onFocusCapture={(e) => {
            const target = e.target as HTMLElement | null;
            if (
              target &&
              (target.tagName === "INPUT" ||
                target.tagName === "TEXTAREA" ||
                target.tagName === "SELECT")
            ) {
              setTimeout(() => {
                target.scrollIntoView({ block: "center", behavior: "smooth" });
              }, 180);
            }
          }}
          noValidate
          className="border border-ink bg-paper p-5 sm:p-8 space-y-6"
        >
          {/* Honeypot */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website_url_hp">Leave blank</label>
            <input
              id="website_url_hp"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {/* STEP 1: PARTICIPANT */}
          {step === 0 && (
            <div className="space-y-5">
              <h2 className="font-serif text-2xl text-forest border-b border-ink/20 pb-3">
                01 — Participant Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="participantName"
                    className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                  >
                    Full Name <span className="text-forest">*</span>
                  </label>
                  <input
                    id="participantName"
                    type="text"
                    autoComplete="name"
                    enterKeyHint="next"
                    {...register("participantName")}
                    className="w-full min-h-[48px] border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                  />
                  {errors.participantName && (
                    <p className="mt-1 text-xs text-ink font-medium">
                      {errors.participantName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                  >
                    Email Address <span className="text-forest">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    enterKeyHint="next"
                    {...register("email")}
                    className="w-full min-h-[48px] border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-ink font-medium">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="institution"
                    className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                  >
                    College / University <span className="text-forest">*</span>
                  </label>
                  <input
                    id="institution"
                    type="text"
                    autoComplete="organization"
                    enterKeyHint="next"
                    {...register("institution")}
                    className="w-full min-h-[48px] border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                  />
                  {errors.institution && (
                    <p className="mt-1 text-xs text-ink font-medium">
                      {errors.institution.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="department"
                    className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                  >
                    Department <span className="text-forest">*</span>
                  </label>
                  <input
                    id="department"
                    type="text"
                    enterKeyHint="next"
                    {...register("department")}
                    className="w-full min-h-[48px] border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                  />
                  {errors.department && (
                    <p className="mt-1 text-xs text-ink font-medium">
                      {errors.department.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="course"
                    className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                  >
                    Course <span className="text-forest">*</span>
                  </label>
                  <input
                    id="course"
                    type="text"
                    enterKeyHint="next"
                    placeholder="e.g. B.Tech CSE, B.Sc Agriculture"
                    {...register("course")}
                    className="w-full min-h-[48px] border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                  />
                  {errors.course && (
                    <p className="mt-1 text-xs text-ink font-medium">
                      {errors.course.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="academicYear"
                    className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                  >
                    Academic Year <span className="text-forest">*</span>
                  </label>
                  <input
                    id="academicYear"
                    type="text"
                    enterKeyHint="next"
                    placeholder="e.g. 2nd Year / Semester 4"
                    {...register("academicYear")}
                    className="w-full min-h-[48px] border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                  />
                  {errors.academicYear && (
                    <p className="mt-1 text-xs text-ink font-medium">
                      {errors.academicYear.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="rollNumber"
                    className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                  >
                    Roll Number (if applicable)
                  </label>
                  <input
                    id="rollNumber"
                    type="text"
                    inputMode="numeric"
                    enterKeyHint="next"
                    {...register("rollNumber")}
                    className="w-full min-h-[48px] border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                  />
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                  >
                    Phone Number (optional)
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    enterKeyHint="done"
                    {...register("phone")}
                    className="w-full min-h-[48px] border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-ink font-medium">
                      {errors.phone.message}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: INNOVATION */}
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="font-serif text-2xl text-forest border-b border-ink/20 pb-3">
                02 — Innovation Brief
              </h2>

              <div>
                <label
                  htmlFor="ideaTitle"
                  className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                >
                  Innovation Title <span className="text-forest">*</span>
                </label>
                <input
                  id="ideaTitle"
                  type="text"
                  enterKeyHint="next"
                  {...register("ideaTitle")}
                  className="w-full min-h-[48px] border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                />
                {errors.ideaTitle && (
                  <p className="mt-1 text-xs text-ink font-medium">
                    {errors.ideaTitle.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="category"
                    className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                  >
                    Primary Category <span className="text-forest">*</span>
                  </label>
                  <select
                    id="category"
                    {...register("category")}
                    className="w-full min-h-[48px] border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                  >
                    {EVENT_CONFIG.categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="prototypeStatus"
                    className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                  >
                    Prototype Status <span className="text-forest">*</span>
                  </label>
                  <select
                    id="prototypeStatus"
                    {...register("prototypeStatus")}
                    className="w-full min-h-[48px] border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                  >
                    {EVENT_CONFIG.prototypeStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="description"
                    className="font-mono text-xs uppercase tracking-wider text-ink"
                  >
                    Concise Summary (Max 100 words){" "}
                    <span className="text-forest">*</span>
                  </label>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      descriptionWords > EVENT_CONFIG.limits.descriptionMaxWords
                        ? "text-ink font-bold underline"
                        : "text-charcoal"
                    }`}
                  >
                    {descriptionWords} / {EVENT_CONFIG.limits.descriptionMaxWords}{" "}
                    words
                  </span>
                </div>
                <textarea
                  id="description"
                  rows={4}
                  {...register("description")}
                  className="w-full border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-ink font-medium">
                    {errors.description.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="problemStatement"
                  className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                >
                  Problem Addressed <span className="text-forest">*</span>
                </label>
                <textarea
                  id="problemStatement"
                  rows={3}
                  {...register("problemStatement")}
                  className="w-full border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                />
                {errors.problemStatement && (
                  <p className="mt-1 text-xs text-ink font-medium">
                    {errors.problemStatement.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="proposedSolution"
                  className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                >
                  Proposed Solution <span className="text-forest">*</span>
                </label>
                <textarea
                  id="proposedSolution"
                  rows={3}
                  {...register("proposedSolution")}
                  className="w-full border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                />
                {errors.proposedSolution && (
                  <p className="mt-1 text-xs text-ink font-medium">
                    {errors.proposedSolution.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="environmentalImpact"
                  className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                >
                  Expected Environmental Impact{" "}
                  <span className="text-forest">*</span>
                </label>
                <textarea
                  id="environmentalImpact"
                  rows={3}
                  {...register("environmentalImpact")}
                  className="w-full border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                />
                {errors.environmentalImpact && (
                  <p className="mt-1 text-xs text-ink font-medium">
                    {errors.environmentalImpact.message}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: MATERIALS */}
          {step === 2 && (
            <div className="space-y-6">
              <h2 className="font-serif text-2xl text-forest border-b border-ink/20 pb-3">
                03 — Supporting Materials
              </h2>

              <div
                id={dropZoneId}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  addIncomingFiles(e.dataTransfer.files);
                }}
                className={`border-2 border-dashed border-ink p-8 text-center transition-colors ${
                  isDragging ? "bg-lime/30" : "bg-mint"
                }`}
              >
                <Upload
                  className="h-8 w-8 mx-auto text-forest"
                  aria-hidden="true"
                />
                <p className="mt-3 font-serif text-lg text-ink">
                  Drag &amp; drop prototype images, PDF brief, or PPT/PPTX deck
                </p>
                <p className="mt-1 font-mono text-xs text-charcoal">
                  Required: ≥1 image (JPEG/PNG/WebP; HEIC auto-converted when
                  supported, large phone photos auto-resized under 5 MB).
                  Optional: 1 PDF (10 MB), 1 PPT/PPTX (15 MB). Total cap: 30 MB.
                </p>
                <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif,.pdf,.ppt,.pptx"
                    onChange={(e) => {
                      addIncomingFiles(e.target.files);
                      e.target.value = "";
                    }}
                    className="sr-only"
                    id="file-upload-input"
                  />
                  <label
                    htmlFor="file-upload-input"
                    className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 border border-ink bg-paper px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm hover:bg-lime"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    {compressing ? "Preparing Photo..." : "Choose Gallery / Files"}
                  </label>

                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => {
                      addIncomingFiles(e.target.files);
                      e.target.value = "";
                    }}
                    className="sr-only"
                    id="camera-upload-input"
                  />
                  <label
                    htmlFor="camera-upload-input"
                    className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 border border-ink bg-lime px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    Take Photo
                  </label>
                </div>
              </div>

              {fileError && (
                <div
                  role="alert"
                  className="border border-ink bg-paper p-3 text-sm text-ink flex items-center gap-2"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{fileError}</span>
                </div>
              )}

              <div className="flex items-center justify-between font-mono text-xs text-charcoal border-b border-ink/15 pb-2">
                <span>
                  Prototype images: {imageCount}/{EVENT_CONFIG.limits.maxImages}{" "}
                  (min 1)
                </span>
                <span>
                  Total size: {formatBytes(totalBytes)} / 30.00 MB
                </span>
              </div>

              {files.length > 0 && (
                <ul className="divide-y divide-ink/20 border border-ink">
                  {files.map((item) => {
                    const pct = item.progress ?? 0;
                    const compressedDiff =
                      item.originalSize && item.originalSize > item.file.size;

                    return (
                      <li
                        key={item.id}
                        className="p-3.5 bg-paper space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            {item.previewUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.previewUrl}
                                alt={item.file.name}
                                className="h-12 w-12 object-cover border border-ink shrink-0"
                              />
                            ) : (
                              <div className="h-12 w-12 border border-ink bg-mint flex items-center justify-center shrink-0">
                                <FileText
                                  className="h-5 w-5 text-forest"
                                  aria-hidden="true"
                                />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium text-ink">
                                {item.file.name}
                              </div>
                              <div className="font-mono text-[11px] uppercase text-charcoal">
                                {item.kind} · {formatBytes(item.file.size)}
                                {compressedDiff
                                  ? ` (from ${formatBytes(item.originalSize!)})`
                                  : ""}
                                {item.status === "uploaded" ? " · Uploaded" : ""}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {item.status === "uploading" && (
                              <button
                                type="button"
                                onClick={() => cancelUploadRef.current?.()}
                                aria-label={`Cancel upload of ${item.file.name}`}
                                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-ink px-2 font-mono text-[10px] uppercase text-ink"
                              >
                                <X className="h-4 w-4" aria-hidden="true" />
                              </button>
                            )}
                            {item.status === "error" && (
                              <button
                                type="button"
                                onClick={handleSubmit(onFormSubmit, onInvalidSubmit)}
                                aria-label={`Retry upload of ${item.file.name}`}
                                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-ink bg-lime px-2 text-ink"
                              >
                                <RotateCw className="h-4 w-4" aria-hidden="true" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeFile(item.id)}
                              aria-label={`Remove ${item.file.name}`}
                              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-ink/30 p-2 text-charcoal hover:bg-sage/50 hover:text-ink"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {(item.status === "uploading" ||
                          item.status === "uploaded" ||
                          item.errorMessage) && (
                          <div className="space-y-1">
                            <div className="h-1.5 w-full bg-mint border border-ink/20 overflow-hidden">
                              <div
                                style={{ width: `${pct}%` }}
                                className={`h-full transition-all duration-200 ${
                                  item.status === "error"
                                    ? "bg-ink"
                                    : "bg-lime"
                                }`}
                              />
                            </div>
                            {item.errorMessage && (
                              <p className="font-mono text-[11px] text-ink">
                                {item.errorMessage}
                              </p>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              <div>
                <label
                  htmlFor="projectUrl"
                  className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
                >
                  Optional GitHub / Demo / Project Link (https:// only)
                </label>
                <input
                  id="projectUrl"
                  type="url"
                  inputMode="url"
                  enterKeyHint="done"
                  placeholder="https://..."
                  {...register("projectUrl")}
                  className="w-full min-h-[48px] border border-ink bg-paper px-3.5 py-2.5 text-base text-ink"
                />
                {errors.projectUrl && (
                  <p className="mt-1 text-xs text-ink font-medium">
                    {errors.projectUrl.message}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: REVIEW & SUBMIT */}
          {step === 3 && (
            <div className="space-y-6">
              <h2 className="font-serif text-2xl text-forest border-b border-ink/20 pb-3">
                04 — Review &amp; Declarations
              </h2>

              <div className="border border-ink bg-mint p-5 space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="font-mono text-[11px] uppercase text-charcoal block">
                      Participant
                    </span>
                    <span className="font-medium text-ink">
                      {watchedValues.participantName} ({watchedValues.email})
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-[11px] uppercase text-charcoal block">
                      Institution
                    </span>
                    <span className="font-medium text-ink">
                      {watchedValues.institution} · {watchedValues.department}
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-[11px] uppercase text-charcoal block">
                      Innovation Title
                    </span>
                    <span className="font-medium text-ink">
                      {watchedValues.ideaTitle}
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-[11px] uppercase text-charcoal block">
                      Category &amp; Status
                    </span>
                    <span className="font-medium text-ink">
                      {watchedValues.category} · {watchedValues.prototypeStatus}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="font-mono text-[11px] uppercase text-charcoal block">
                    Summary ({descriptionWords} words)
                  </span>
                  <p className="text-charcoal leading-relaxed mt-1">
                    {watchedValues.description}
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[11px] uppercase text-charcoal block">
                    Attached Files ({files.length})
                  </span>
                  <p className="font-mono text-xs text-ink mt-1">
                    {files.map((f) => f.file.name).join(", ") || "None"}
                  </p>
                </div>
              </div>

              <div className="space-y-4 border-t border-ink/20 pt-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    {...register("originalityDeclaration")}
                    className="mt-1 h-4 w-4 accent-forest"
                  />
                  <span className="text-sm text-ink">
                    <strong>Originality Declaration (Required):</strong> I
                    confirm this submission is my original work and does not
                    infringe third-party intellectual property.
                  </span>
                </label>
                {errors.originalityDeclaration && (
                  <p className="text-xs text-ink font-medium pl-7">
                    {errors.originalityDeclaration.message}
                  </p>
                )}

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    {...register("institutionalEvaluationConsent")}
                    className="mt-1 h-4 w-4 accent-forest"
                  />
                  <span className="text-sm text-ink">
                    <strong>Evaluation Consent (Required):</strong> I consent to
                    institutional review of this submission by the{" "}
                    {EVENT_CONFIG.organizer.full} judging panel.
                  </span>
                </label>
                {errors.institutionalEvaluationConsent && (
                  <p className="text-xs text-ink font-medium pl-7">
                    {errors.institutionalEvaluationConsent.message}
                  </p>
                )}

                <label className="flex items-start gap-3 cursor-pointer border border-ink/30 bg-mint p-3">
                  <input
                    type="checkbox"
                    {...register("publicShowcaseConsent")}
                    className="mt-1 h-4 w-4 accent-forest"
                  />
                  <span className="text-sm text-ink">
                    <strong>Public Showcase Consent (Optional):</strong> If
                    approved, display my innovation title, summary, prototype
                    visuals, name, and institution in the public showcase. Email,
                    phone, and roll number are never shown publicly.
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Sticky mobile-friendly action bar (hides when on-screen keyboard is open) */}
          <div
            className={`sticky bottom-0 z-20 -mx-5 -mb-5 sm:-mx-8 sm:-mb-8 border-t border-ink bg-paper/98 px-5 sm:px-6 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] items-center justify-between gap-3 ${
              keyboardOpen ? "hidden sm:flex" : "flex"
            }`}
          >
            {step > 0 ? (
              <button
                type="button"
                disabled={submitting}
                onClick={() => goToStep(step - 1)}
                className="inline-flex min-h-[48px] items-center gap-2 border border-ink bg-paper px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink hover:bg-sage/40 disabled:opacity-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
            ) : (
              <span className="font-mono text-[11px] uppercase tracking-wider text-charcoal">
                Step 01 of 04
              </span>
            )}

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                disabled={submitting}
                onClick={() => goToStep(step + 1)}
                className="inline-flex min-h-[48px] items-center gap-2 border border-ink bg-lime px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm disabled:opacity-50"
              >
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting || !isOnline}
                className="inline-flex min-h-[48px] items-center gap-2 border border-ink bg-lime px-6 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm disabled:opacity-60"
              >
                {submitting ? "Uploading & Verifying..." : "Submit Innovation"}
              </button>
            )}
          </div>
        </form>
    </div>
  );
}
