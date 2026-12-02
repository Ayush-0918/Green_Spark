import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Presentation,
} from "lucide-react";
import { mockShowcaseService } from "@/services/mock";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { PublicFileItem, ShowcaseProject } from "@/services/types";
import { ProjectHeroImage } from "@/components/ProjectHeroImage";

async function loadShowcaseProject(slug: string): Promise<ShowcaseProject | null> {
  const admin = getSupabaseAdmin({ optional: true });
  if (!admin) {
    return mockShowcaseService.getBySlug(slug);
  }

  const { data: row } = await admin
    .from("public_showcase_submissions")
    .select("*")
    .eq("slug", slug.toLowerCase())
    .maybeSingle();

  if (!row) return null;

  const { data: files } = await admin
    .from("submission_files")
    .select("id, original_filename, file_type, mime_type, file_size, storage_path")
    .eq("submission_id", row.id)
    .eq("is_public", true)
    .eq("upload_status", "complete");

  const publicFiles: PublicFileItem[] = [];
  for (const f of files ?? []) {
    const { data: signed } = await admin.storage
      .from("submission-files")
      .createSignedUrl(f.storage_path, 180);
    if (signed?.signedUrl) {
      publicFiles.push({
        id: f.id,
        originalFilename: f.original_filename,
        fileType: f.file_type,
        mimeType: f.mime_type,
        fileSize: f.file_size,
        url: signed.signedUrl,
      });
    }
  }

  return {
    id: row.id,
    slug: row.slug,
    submissionCode: row.submission_code,
    ideaTitle: row.idea_title,
    category: row.category as ShowcaseProject["category"],
    description: row.description,
    problemStatement: row.problem_statement,
    proposedSolution: row.proposed_solution,
    environmentalImpact: row.environmental_impact,
    prototypeStatus: row.prototype_status as ShowcaseProject["prototypeStatus"],
    projectUrl: row.project_url,
    participantName: row.participant_name,
    institution: row.institution,
    featured: row.featured,
    status: row.status,
    createdAt: row.created_at,
    thumbnailUrl: publicFiles.find((f) => f.fileType === "image")?.url ?? null,
    files: publicFiles,
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await loadShowcaseProject(slug);

  if (!project) {
    notFound();
  }

  const images = project.files.filter((f) => f.fileType === "image");
  const pdfs = project.files.filter((f) => f.fileType === "pdf");
  const ppts = project.files.filter((f) => f.fileType === "ppt");

  return (
    <div className="bg-paper min-h-dvh-screen py-8 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Link
            href="/showcase"
            className="inline-flex min-h-[44px] items-center gap-2 font-mono text-xs uppercase tracking-wider text-ink hover:text-forest"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Showcase
          </Link>
        </div>

        {project.isSample && (
          <div className="border border-ink bg-lime/35 px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-ink">
            Development sample — not a real submission (Part A UI preview)
          </div>
        )}

        {/* Header */}
        <header className="border-b border-ink pb-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-widest">
            <span className="border border-ink bg-sage/70 px-2.5 py-1 text-ink">
              {project.category}
            </span>
            <span className="text-forest font-semibold">
              {project.submissionCode}
            </span>
            <span className="text-charcoal">{project.prototypeStatus}</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl tracking-tight text-forest leading-tight">
            {project.ideaTitle}
          </h1>

          {(project.participantName || project.institution) && (
            <p className="font-mono text-xs uppercase tracking-wider text-charcoal">
              Submitted by{" "}
              <span className="text-ink font-semibold">
                {project.participantName ?? "Participant"}
              </span>
              {project.institution ? ` · ${project.institution}` : ""}
            </p>
          )}
        </header>

        {/* Primary prototype visual with swipe carousel & pinch-zoom link */}
        {images.length > 0 && (
          <ProjectHeroImage
            slug={project.slug}
            src={images[0].url}
            alt={project.ideaTitle}
            filename={images[0].originalFilename}
            count={images.length}
            images={images}
          />
        )}

        {/* Narrative sections */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 border-b border-ink pb-10">
          <div className="min-w-0 md:col-span-4 space-y-4">
            <div className="border border-ink bg-mint p-5 space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-widest text-forest">
                Summary
              </div>
              <p className="text-sm text-charcoal leading-relaxed">
                {project.description}
              </p>
            </div>

            {project.projectUrl && (
              <a
                href={project.projectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] items-center justify-between border border-ink bg-lime px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm"
              >
                <span>External Project Link</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="min-w-0 md:col-span-8 space-y-6">
            <section className="space-y-2">
              <h2 className="font-mono text-xs uppercase tracking-widest text-forest">
                01 — Problem Addressed
              </h2>
              <p className="text-base text-ink leading-relaxed">
                {project.problemStatement}
              </p>
            </section>

            <section className="space-y-2 border-t border-ink/20 pt-5">
              <h2 className="font-mono text-xs uppercase tracking-widest text-forest">
                02 — Proposed Solution
              </h2>
              <p className="text-base text-ink leading-relaxed">
                {project.proposedSolution}
              </p>
            </section>

            <section className="space-y-2 border-t border-ink/20 pt-5">
              <h2 className="font-mono text-xs uppercase tracking-widest text-forest">
                03 — Expected Environmental Impact
              </h2>
              <p className="text-base text-ink leading-relaxed">
                {project.environmentalImpact}
              </p>
            </section>
          </div>
        </div>

        {/* Supporting documents */}
        {(pdfs.length > 0 || ppts.length > 0) && (
          <section className="space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-widest text-forest">
              Supporting Documents
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pdfs.map((pdf) => (
                <div
                  key={pdf.id}
                  className="border border-ink bg-mint p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText
                        className="h-5 w-5 text-forest shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="truncate font-medium text-sm text-ink">
                          {pdf.originalFilename}
                        </div>
                        <div className="font-mono text-[11px] uppercase text-charcoal">
                          PDF Brief · {(pdf.fileSize / 1024).toFixed(0)} KB
                        </div>
                      </div>
                    </div>
                  </div>
                  {pdf.url.startsWith("#") ? (
                    <p className="font-mono text-[11px] text-charcoal border-t border-ink/15 pt-3">
                      Sample PDF preview disabled in Part A static mode; signed
                      sandboxed PDF viewer activates in Part B.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <iframe
                        src={pdf.url}
                        title={pdf.originalFilename}
                        sandbox="allow-scripts allow-same-origin"
                        className="w-full h-56 sm:h-72 border border-ink bg-paper"
                      />
                      <p className="sm:hidden font-mono text-[11px] text-charcoal">
                        On mobile browsers, tap Open PDF in New Tab for full scrolling and pinch-zoom.
                      </p>
                      <div className="flex flex-wrap gap-2.5">
                        <a
                          href={pdf.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex flex-1 sm:flex-none min-h-[48px] items-center justify-center gap-2 border border-ink bg-lime px-3.5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          Open PDF in New Tab
                        </a>
                        <a
                          href={pdf.url}
                          download={pdf.originalFilename}
                          className="inline-flex flex-1 sm:flex-none min-h-[48px] items-center justify-center gap-2 border border-ink bg-paper px-3.5 py-2.5 font-mono text-xs uppercase tracking-wider text-ink"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          Download PDF
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {ppts.map((ppt) => (
                <div
                  key={ppt.id}
                  className="border border-ink bg-mint p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Presentation
                      className="h-5 w-5 text-forest shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="truncate font-medium text-sm text-ink">
                        {ppt.originalFilename}
                      </div>
                      <div className="font-mono text-[11px] uppercase text-charcoal">
                        PowerPoint Deck · {(ppt.fileSize / 1024).toFixed(0)} KB
                      </div>
                    </div>
                  </div>
                  {ppt.url.startsWith("#") ? (
                    <p className="font-mono text-[11px] text-charcoal border-t border-ink/15 pt-3">
                      PPT/PPTX files are provided as secure downloads (native
                      browser PowerPoint rendering is not claimed).
                    </p>
                  ) : (
                    <a
                      href={ppt.url}
                      download={ppt.originalFilename}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 border border-ink bg-paper px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      Download Presentation
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
