"use client";

import { useEffect, useState } from "react";
import { Download, Eye, ShieldAlert } from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import { mockAdminService, mockSettingsService } from "@/services/mock";
import {
  fetchAdminSubmissions,
  fetchEventSettings,
  isLiveBackendConfigured,
  moderateSubmission,
  updateEventSettings,
} from "@/services/live";
import type {
  AdminSubmissionRow,
  EventSettingsState,
  SubmissionStatus,
} from "@/services/types";

export default function AdminShellPage() {
  const [rows, setRows] = useState<AdminSubmissionRow[]>([]);
  const [settings, setSettings] = useState<EventSettingsState | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selected, setSelected] = useState<AdminSubmissionRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const liveMode = isLiveBackendConfigured();

  useEffect(() => {
    if (liveMode) {
      fetchAdminSubmissions()
        .then((data) => {
          if (data) {
            setRows(data);
            if (data[0]) setSelected(data[0]);
          }
        })
        .catch(() => setNotice("Sign in as an Admin at /login to view live submissions."));
      fetchEventSettings().then((s) => {
        if (s) setSettings(s);
      });
    } else if (process.env.NODE_ENV !== "production") {
      mockAdminService.listSubmissions().then((data) => {
        setRows(data);
        if (data[0]) setSelected(data[0]);
      });
      mockSettingsService.getSettings().then(setSettings);
    }
  }, [liveMode]);

  const filtered =
    statusFilter === "all"
      ? rows
      : rows.filter((r) => r.status === statusFilter);

  async function handleAction(id: string, status: SubmissionStatus) {
    if (liveMode) {
      const res = await moderateSubmission(id, status);
      setNotice(res.message);
      if (res.ok) {
        setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      }
      return;
    }
    const res = await mockAdminService.updateStatus(id, status);
    setNotice(res.message);
  }

  async function handleToggleSubmissionsOpen() {
    if (!settings) return;
    if (settings.submissionOpen) {
      const confirmed = window.confirm(
        "Closing submissions will immediately block all student uploads on the server. Confirm?"
      );
      if (!confirmed) return;
    }
    if (liveMode) {
      const res = await updateEventSettings({ submissionOpen: !settings.submissionOpen });
      if (res.ok) {
        setSettings({ ...settings, submissionOpen: !settings.submissionOpen });
        setNotice(`Submissions ${!settings.submissionOpen ? "opened" : "closed"}.`);
      }
    }
  }

  return (
    <div className="bg-paper min-h-dvh-screen py-8 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        <div className="border-b border-ink pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="font-mono text-xs uppercase tracking-widest text-forest">
              {EVENT_CONFIG.name} · ADMIN CONSOLE
            </div>
            <h1 className="mt-1 font-serif text-3xl sm:text-4xl text-forest">
              Moderation, Results &amp; Event Controls
            </h1>
          </div>
          {liveMode ? (
            <a
              href="/api/admin/export"
              className="inline-flex w-full sm:w-auto justify-center min-h-[48px] items-center gap-2 border border-ink bg-paper px-4 py-2 font-mono text-xs uppercase tracking-wider text-ink hover:bg-sage/40"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </a>
          ) : (
            <button
              type="button"
              onClick={() =>
                setNotice(
                  "Connect Supabase credentials to enable live server-side CSV export."
                )
              }
              className="inline-flex w-full sm:w-auto justify-center min-h-[48px] items-center gap-2 border border-ink bg-paper px-4 py-2 font-mono text-xs uppercase tracking-wider text-ink hover:bg-sage/40"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </button>
          )}
        </div>

        <div className="border border-ink bg-lime/35 px-4 py-3 flex items-center gap-3 font-mono text-xs text-ink">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Part A UI layout preview using development sample data. Supabase Auth
            &amp; RLS enforcement are wired in Part B.
          </span>
        </div>

        {notice && (
          <div
            role="status"
            className="border border-ink bg-mint px-4 py-3 font-mono text-xs text-forest"
          >
            {notice}
          </div>
        )}

        {/* Metrics row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-ink bg-mint divide-y lg:divide-y-0 lg:divide-x divide-ink">
          {[
            { label: "Total Entries", value: rows.length },
            {
              label: "Pending",
              value: rows.filter((r) => r.status === "pending").length,
            },
            {
              label: "Approved",
              value: rows.filter((r) => r.status === "approved").length,
            },
            {
              label: "Shortlisted",
              value: rows.filter((r) => r.status === "shortlisted").length,
            },
          ].map((m) => (
            <div key={m.label} className="p-5">
              <div className="font-mono text-[11px] uppercase tracking-widest text-charcoal">
                {m.label}
              </div>
              <div className="mt-1 font-mono text-3xl font-semibold text-ink">
                {m.value}
              </div>
            </div>
          ))}
        </div>

        {/* Filter + Mobile Cards / Desktop Table + Preview split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="min-w-0 lg:col-span-7 border border-ink bg-paper">
            <div className="border-b border-ink p-4 flex flex-wrap items-center justify-between gap-3 bg-mint">
              <span className="font-mono text-xs uppercase tracking-wider text-ink">
                Submissions ({filtered.length})
              </span>
              <select
                aria-label="Filter submissions by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-h-[48px] border border-ink bg-paper px-3 py-2 font-mono text-base sm:text-xs text-ink"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="shortlisted">Shortlisted</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            {/* Mobile stacked cards (< 768px) */}
            <div className="md:hidden divide-y divide-ink/20">
              {filtered.length === 0 ? (
                <div className="p-6 text-center text-sm text-charcoal">
                  No submissions in this status filter.
                </div>
              ) : (
                filtered.map((row) => (
                  <div
                    key={row.id}
                    className={`p-4 space-y-3 ${
                      selected?.id === row.id ? "bg-mint" : "bg-paper"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-xs">
                      <span className="font-semibold text-forest">
                        {row.submissionCode}
                      </span>
                      <span className="border border-ink/40 bg-paper px-2 py-0.5 uppercase text-[11px]">
                        {row.status} ·{" "}
                        {row.averageScore !== null
                          ? `${row.averageScore}/100`
                          : "—"}
                      </span>
                    </div>
                    <div className="font-serif text-lg text-ink leading-snug">
                      {row.ideaTitle}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-charcoal truncate">
                        {row.participantName}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelected(row)}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 border border-ink bg-lime px-3 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Inspect
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop table (>= 768px) with sticky first column */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ink bg-sage/40 font-mono text-[11px] uppercase tracking-wider text-ink">
                  <tr>
                    <th className="sticky left-0 z-10 bg-sage px-4 py-3">Code</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/20">
                  {filtered.map((row) => (
                    <tr
                      key={row.id}
                      className={
                        selected?.id === row.id ? "bg-mint" : "bg-paper"
                      }
                    >
                      <td
                        className={`sticky left-0 z-10 px-4 py-3 font-mono text-xs ${
                          selected?.id === row.id ? "bg-mint" : "bg-paper"
                        }`}
                      >
                        {row.submissionCode}
                      </td>
                      <td className="px-4 py-3 font-medium text-ink max-w-[220px] truncate">
                        {row.ideaTitle}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs uppercase">
                        {row.status}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {row.averageScore !== null
                          ? `${row.averageScore}/100`
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setSelected(row)}
                          className="inline-flex min-h-[44px] items-center gap-1 font-mono text-xs underline text-forest"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right detail panel */}
          <div className="min-w-0 lg:col-span-5 border border-ink bg-mint p-5 sm:p-6 space-y-5">
            {selected ? (
              <>
                <div className="border-b border-ink/20 pb-3">
                  <div className="font-mono text-xs text-forest">
                    {selected.submissionCode} · {selected.category}
                  </div>
                  <h2 className="mt-1 font-serif text-2xl text-ink">
                    {selected.ideaTitle}
                  </h2>
                  <p className="mt-1 font-mono text-xs text-charcoal">
                    {selected.participantName} · {selected.institution}
                  </p>
                </div>

                <p className="text-sm text-charcoal leading-relaxed">
                  {selected.description}
                </p>

                <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 pt-2">
                  {(["approved", "shortlisted", "rejected"] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleAction(selected.id, st)}
                        className="min-h-[48px] border border-ink bg-paper px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink hover:bg-lime"
                      >
                        Mark {st}
                      </button>
                    )
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-charcoal">
                Select a submission to inspect details.
              </p>
            )}

            {settings && (
              <div className="border-t border-ink/20 pt-4 space-y-2 font-mono text-xs">
                <div className="uppercase tracking-wider text-forest font-semibold">
                  Event Controls
                </div>
                <div>
                  Submissions Open:{" "}
                  <span className="font-semibold">
                    {settings.submissionOpen ? "Yes" : "No"}
                  </span>
                  {liveMode && (
                    <button
                      type="button"
                      onClick={handleToggleSubmissionsOpen}
                      className="ml-3 inline-flex min-h-[44px] items-center border border-ink bg-paper px-3 py-1.5 text-xs uppercase hover:bg-lime"
                    >
                      {settings.submissionOpen ? "Pause" : "Reopen"}
                    </button>
                  )}
                </div>
                <div>
                  Public Showcase:{" "}
                  <span className="font-semibold">
                    {settings.publicShowcaseEnabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
                <div>
                  Results Published:{" "}
                  <span className="font-semibold">
                    {settings.resultsPublished ? "Published" : "Unpublished"}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
