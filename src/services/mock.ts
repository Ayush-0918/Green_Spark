import { EVENT_CONFIG } from "@/config/event";
import type {
  AdminService,
  AdminSubmissionRow,
  EvaluationService,
  EventSettingsState,
  JudgeEvaluationRecord,
  SettingsService,
  ShowcaseProject,
  ShowcaseQuery,
  ShowcaseResponse,
  ShowcaseService,
  SubmissionResult,
  SubmissionService,
} from "./types";

/**
 * Development-only sample data for Part A UI verification.
 * Clearly labelled "Development sample — not a real submission" in the UI
 * and never returned in production mode when real backend is active.
 */
export const DEV_SAMPLE_PROJECTS: ShowcaseProject[] = [
  {
    id: "00000000-0000-4000-8000-000000000101",
    slug: "gs26-sample1",
    submissionCode: "GS26-SAMPLE1",
    ideaTitle: "Modular Biochar Greywater Biofilter for Campus Hostels",
    category: "Water Pollution",
    description:
      "A gravity-fed, zero-electricity greywater filtration column using locally pyrolyzed agricultural husk biochar and gravel media to treat hostel washwater for landscape irrigation.",
    problemStatement:
      "Institutional hostels discharge large volumes of mildly soapy greywater directly into storm drains while simultaneously drawing groundwater for campus gardens.",
    proposedSolution:
      "Layered vertical biofilter cartridges packed with rice-husk biochar, coarse sand, and aquatic root beds that reduce turbidity and surfactant load without mechanical pumps.",
    environmentalImpact:
      "Cuts potable water demand for campus landscaping and diverts agricultural crop residue from open-field burning into stable carbon-rich filter media.",
    prototypeStatus: "Working Prototype",
    projectUrl: null,
    participantName: "Development Sample — A. Sharma",
    institution: "CT Group of Institutions (Sample)",
    featured: true,
    status: "approved",
    createdAt: "2026-12-01T10:30:00+05:30",
    thumbnailUrl: "/samples/biofilter.svg",
    files: [
      {
        id: "f-101",
        originalFilename: "biofilter-diagram.svg",
        fileType: "image",
        mimeType: "image/svg+xml",
        fileSize: 12400,
        url: "/samples/biofilter.svg",
      },
      {
        id: "f-102",
        originalFilename: "greywater-spec-sheet.pdf",
        fileType: "pdf",
        mimeType: "application/pdf",
        fileSize: 420000,
        url: "#sample-pdf",
      },
    ],
    isSample: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000102",
    slug: "gs26-sample2",
    submissionCode: "GS26-SAMPLE2",
    ideaTitle: "Acoustic Baffle Tiles from Shredded E-Waste Polymer & Coir",
    category: "Noise Pollution",
    description:
      "Pressed composite acoustic panels combining non-recyclable ABS e-waste casings with coconut coir fibers to dampen traffic noise along urban school perimeters.",
    problemStatement:
      "Roadside educational buildings experience sustained noise above 70 dB while shredded e-waste plastics often end up in mixed landfills.",
    proposedSolution:
      "A low-temperature compression molding process binding granulated ABS polymer with natural coir mats into interlocking perforated boundary tiles.",
    environmentalImpact:
      "Upcycles hard-to-recycle electronics housings and provides measurable mid-frequency noise attenuation for classrooms.",
    prototypeStatus: "Wireframe / Design",
    projectUrl: null,
    participantName: "Development Sample — R. Kaur",
    institution: "CT Group of Institutions (Sample)",
    featured: true,
    status: "shortlisted",
    createdAt: "2026-12-01T14:15:00+05:30",
    thumbnailUrl: "/samples/acoustic-tile.svg",
    files: [
      {
        id: "f-201",
        originalFilename: "acoustic-panel-cross-section.svg",
        fileType: "image",
        mimeType: "image/svg+xml",
        fileSize: 11200,
        url: "/samples/acoustic-tile.svg",
      },
      {
        id: "f-202",
        originalFilename: "ewaste-coir-deck.pptx",
        fileType: "ppt",
        mimeType:
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        fileSize: 1850000,
        url: "#sample-ppt",
      },
    ],
    isSample: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000103",
    slug: "gs26-sample3",
    submissionCode: "GS26-SAMPLE3",
    ideaTitle: "Solar-Assisted Paddy Residue Moisture & Composting Probe",
    category: "Sustainable Agriculture",
    description:
      "A low-cost IoT soil and windrow probe powered by a 2W solar cell that guides farmers on optimal in-situ decomposition timing to replace stubble burning.",
    problemStatement:
      "Narrow sowing windows push farmers toward burning paddy straw, degrading regional air quality and topsoil microbial health.",
    proposedSolution:
      "Ruggedized temperature, moisture, and C:N proxy probe with simple LED status indicators for microbial decomposer readiness.",
    environmentalImpact:
      "Reduces particulate matter emissions during post-harvest weeks and retains organic carbon in agricultural soil.",
    prototypeStatus: "Concept / Ideation",
    projectUrl: null,
    participantName: "Development Sample — M. Singh",
    institution: "CT Group of Institutions (Sample)",
    featured: false,
    status: "approved",
    createdAt: "2026-12-02T09:00:00+05:30",
    thumbnailUrl: "/samples/soil-probe.svg",
    files: [
      {
        id: "f-301",
        originalFilename: "probe-field-sketch.svg",
        fileType: "image",
        mimeType: "image/svg+xml",
        fileSize: 9800,
        url: "/samples/soil-probe.svg",
      },
    ],
    isSample: true,
  },
];

export const mockSubmissionService: SubmissionService = {
  async submit(): Promise<SubmissionResult> {
    await new Promise((r) => setTimeout(r, 400));
    return {
      ok: false,
      mode: "backend_not_connected",
      message:
        "Frontend preview mode (Part A): Supabase backend is not connected yet. Your draft is saved locally in this browser.",
    };
  },
};

export const mockShowcaseService: ShowcaseService = {
  async list(query: ShowcaseQuery): Promise<ShowcaseResponse> {
    if (process.env.NODE_ENV === "production") {
      return {
        items: [],
        total: 0,
        page: query.page ?? 1,
        pageSize: query.pageSize ?? 12,
        showcaseEnabled: true,
      };
    }
    const search = (query.search ?? "").trim().toLowerCase();
    const category = query.category ?? "All";
    const sort = query.sort ?? "latest";
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 9;

    let filtered = [...DEV_SAMPLE_PROJECTS];
    if (category !== "All") {
      filtered = filtered.filter((p) => p.category === category);
    }
    if (search) {
      filtered = filtered.filter(
        (p) =>
          p.ideaTitle.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search)
      );
    }
    if (sort === "featured") {
      filtered.sort((a, b) => Number(b.featured) - Number(a.featured));
    } else {
      filtered.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    const total = filtered.length;
    const start = (page - 1) * pageSize;
    return {
      items: filtered.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      showcaseEnabled: true,
    };
  },

  async getBySlug(slug: string): Promise<ShowcaseProject | null> {
    if (process.env.NODE_ENV === "production") {
      return null;
    }
    return (
      DEV_SAMPLE_PROJECTS.find(
        (p) => p.slug === slug || p.submissionCode.toLowerCase() === slug.toLowerCase()
      ) ?? null
    );
  },
};

const sampleAdminRows: AdminSubmissionRow[] = DEV_SAMPLE_PROJECTS.map((p, idx) => ({
  id: p.id,
  submissionCode: p.submissionCode,
  participantName: p.participantName ?? "Sample Participant",
  email: `sample${idx + 1}@example.invalid`,
  institution: p.institution ?? "CT Group of Institutions (Sample)",
  department: "Environmental Engineering",
  course: "B.Tech",
  academicYear: "3rd Year",
  ideaTitle: p.ideaTitle,
  category: p.category,
  description: p.description,
  problemStatement: p.problemStatement,
  proposedSolution: p.proposedSolution,
  environmentalImpact: p.environmentalImpact,
  prototypeStatus: p.prototypeStatus,
  projectUrl: p.projectUrl ?? null,
  publicShowcaseConsent: true,
  status: p.status,
  featured: p.featured,
  createdAt: p.createdAt,
  files: p.files,
  averageScore: idx === 0 ? 84 : idx === 1 ? 88 : null,
  evaluationCount: idx < 2 ? 1 : 0,
  isSample: true,
}));

export const mockAdminService: AdminService = {
  async listSubmissions(): Promise<AdminSubmissionRow[]> {
    return sampleAdminRows;
  },
  async updateStatus(): Promise<{ ok: boolean; message: string }> {
    return {
      ok: false,
      message: "UI layout preview (Part A): connect Supabase in Part B to persist status changes.",
    };
  },
};

export const mockEvaluationService: EvaluationService = {
  async listAssigned(): Promise<AdminSubmissionRow[]> {
    return sampleAdminRows;
  },
  async getMyEvaluation(): Promise<JudgeEvaluationRecord | null> {
    return null;
  },
  async saveEvaluation(): Promise<{ ok: boolean; message: string }> {
    return {
      ok: false,
      message: "UI layout preview (Part A): connect Supabase in Part B to save evaluations.",
    };
  },
};

export const mockSettingsService: SettingsService = {
  async getSettings(): Promise<EventSettingsState> {
    return {
      eventName: EVENT_CONFIG.name,
      submissionOpen: true,
      submissionDeadline: EVENT_CONFIG.dates.deadlineISO,
      resultsPublished: false,
      publicShowcaseEnabled: true,
    };
  },
  async updateSettings(): Promise<{ ok: boolean; message: string }> {
    return {
      ok: false,
      message: "UI layout preview (Part A): settings persistence activates in Part B.",
    };
  },
};
