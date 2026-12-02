"use client";

import { useEffect, useState } from "react";
import { EVENT_CONFIG } from "@/config/event";
import { mockEvaluationService } from "@/services/mock";
import { isLiveBackendConfigured, saveJudgeEvaluation } from "@/services/live";
import type { AdminSubmissionRow } from "@/services/types";

export default function JudgeShellPage() {
  const [submissions, setSubmissions] = useState<AdminSubmissionRow[]>([]);
  const [selected, setSelected] = useState<AdminSubmissionRow | null>(null);
  const [scores, setScores] = useState({
    practicalityScore: 0,
    environmentalImpactScore: 0,
    creativityScore: 0,
    presentationScore: 0,
  });
  const [remarks, setRemarks] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const liveMode = isLiveBackendConfigured();

  useEffect(() => {
    if (liveMode) {
      fetch("/api/judge/submissions")
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Unauthorized"))))
        .then((data: { submissions: AdminSubmissionRow[] }) => {
          setSubmissions(data.submissions ?? []);
          if (data.submissions?.[0]) setSelected(data.submissions[0]);
        })
        .catch(() => setNotice("Sign in as a Judge at /login to evaluate submissions."));
    } else if (process.env.NODE_ENV !== "production") {
      mockEvaluationService.listAssigned().then((data) => {
        setSubmissions(data);
        if (data[0]) setSelected(data[0]);
      });
    }
  }, [liveMode]);

  const totalScore =
    scores.practicalityScore +
    scores.environmentalImpactScore +
    scores.creativityScore +
    scores.presentationScore;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    if (liveMode) {
      const res = await saveJudgeEvaluation({
        submissionId: selected.id,
        ...scores,
        remarks,
      });
      setNotice(
        res.ok ? "Evaluation saved." : res.message || res.error || "Failed to save evaluation."
      );
      return;
    }
    const res = await mockEvaluationService.saveEvaluation({
      submissionId: selected.id,
      ...scores,
      remarks,
    });
    setNotice(res.message);
  }

  return (
    <div className="bg-paper min-h-dvh-screen py-8 pb-24 sm:py-14 sm:pb-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        <div className="border-b border-ink pb-5">
          <div className="font-mono text-xs uppercase tracking-widest text-forest">
            {EVENT_CONFIG.name} · JUDGE EVALUATION WORKSPACE
          </div>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl text-forest">
            Evaluation Workspace
          </h1>
        </div>

        {notice && (
          <div
            role="status"
            className="border border-ink bg-mint px-4 py-3 font-mono text-xs text-forest"
          >
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Submission selector: Mobile dropdown + Desktop list */}
          <div className="min-w-0 lg:col-span-5 border border-ink bg-paper">
            <div className="p-4 bg-mint font-mono text-xs uppercase tracking-wider text-ink border-b border-ink/20">
              Assigned Submissions ({submissions.length})
            </div>

            {submissions.length > 0 && (
              <div className="p-3 lg:hidden bg-paper">
                <label
                  htmlFor="mobile-judge-submission-select"
                  className="block font-mono text-[11px] uppercase tracking-wider text-charcoal mb-1.5"
                >
                  Select Submission
                </label>
                <select
                  id="mobile-judge-submission-select"
                  value={selected?.id ?? ""}
                  onChange={(e) => {
                    const match = submissions.find((s) => s.id === e.target.value);
                    if (match) setSelected(match);
                  }}
                  className="w-full min-h-[48px] border border-ink bg-paper px-3 py-2 text-base text-ink"
                >
                  {submissions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.submissionCode} · {item.ideaTitle}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="hidden lg:block divide-y divide-ink/20">
              {submissions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item)}
                  className={`w-full min-h-[48px] text-left p-4 transition-colors ${
                    selected?.id === item.id ? "bg-sage/60" : "hover:bg-mint"
                  }`}
                >
                  <div className="font-mono text-[11px] uppercase text-forest">
                    {item.submissionCode} · {item.category}
                  </div>
                  <div className="mt-1 font-serif text-lg text-ink">
                    {item.ideaTitle}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Scoring form */}
          <form
            onSubmit={handleSave}
            className="min-w-0 lg:col-span-7 border border-ink bg-mint p-5 sm:p-6 space-y-6"
          >
            {selected && (
              <div className="border-b border-ink/20 pb-4 space-y-2">
                <div className="font-mono text-xs text-forest">
                  Evaluating {selected.submissionCode}
                </div>
                <h2 className="font-serif text-2xl text-ink">
                  {selected.ideaTitle}
                </h2>
                <p className="text-sm text-charcoal leading-relaxed">
                  {selected.description}
                </p>
              </div>
            )}

            <div className="space-y-5">
              {EVENT_CONFIG.judgingCriteria.map((criterion) => {
                const fieldMap: Record<string, keyof typeof scores> = {
                  practicality: "practicalityScore",
                  environmental_impact: "environmentalImpactScore",
                  creativity: "creativityScore",
                  presentation: "presentationScore",
                };
                const key = fieldMap[criterion.id];
                const currentVal = scores[key];
                const updateScore = (next: number) => {
                  const clamped = Math.max(
                    0,
                    Math.min(criterion.maxPoints, Number.isNaN(next) ? 0 : next)
                  );
                  setScores((prev) => ({ ...prev, [key]: clamped }));
                };

                return (
                  <div key={criterion.id} className="space-y-2 border-b border-ink/15 pb-4 last:border-b-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 font-mono text-xs">
                      <label htmlFor={`score-${criterion.id}`} className="text-ink font-medium">
                        {criterion.label}
                      </label>
                      <span className="text-forest font-semibold shrink-0 tabular-nums">
                        {currentVal} / {criterion.maxPoints}
                      </span>
                    </div>

                    <input
                      type="range"
                      aria-label={`${criterion.label} slider`}
                      min={0}
                      max={criterion.maxPoints}
                      value={currentVal}
                      onChange={(e) => updateScore(Number(e.target.value))}
                      className="w-full h-8 accent-forest cursor-pointer"
                    />

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateScore(currentVal - 1)}
                        aria-label={`Decrease ${criterion.label}`}
                        className="min-h-[48px] min-w-[48px] border border-ink bg-paper font-mono text-base font-bold text-ink"
                      >
                        −
                      </button>
                      <input
                        id={`score-${criterion.id}`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={criterion.maxPoints}
                        value={currentVal}
                        onChange={(e) => updateScore(Number(e.target.value))}
                        className="flex-1 min-h-[48px] border border-ink bg-paper px-3 py-2 text-center font-mono text-base text-ink tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => updateScore(currentVal + 1)}
                        aria-label={`Increase ${criterion.label}`}
                        className="min-h-[48px] min-w-[48px] border border-ink bg-paper font-mono text-base font-bold text-ink"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="judge-remarks"
                className="block font-mono text-xs uppercase tracking-wider text-ink mb-1.5"
              >
                Confidential Remarks
              </label>
              <textarea
                id="judge-remarks"
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full min-h-[96px] border border-ink bg-paper px-3 py-2.5 text-base sm:text-sm text-ink"
              />
            </div>

            <div
              className="sticky bottom-0 z-20 -mx-5 px-5 py-3 bg-paper/98 border-t border-ink sm:static sm:mx-0 sm:px-0 sm:py-0 sm:bg-transparent sm:border-t-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{
                paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))",
              }}
            >
              <div className="flex items-center justify-between sm:justify-start gap-3 font-mono">
                <span className="text-xs uppercase tracking-wider text-charcoal">
                  Live Total
                </span>
                <span className="text-2xl font-semibold text-forest tabular-nums">
                  {totalScore} / 100
                </span>
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto min-h-[48px] border border-ink bg-lime px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm"
              >
                Save Evaluation
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
