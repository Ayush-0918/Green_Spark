export const EVENT_CONFIG = {
  name: "GREEN SPARK IDEATHON 2026",
  tagline: "Innovation for a Greener Tomorrow",
  type: "Environmental Innovation Ideathon",
  organizer: {
    council: "Institution's Innovation Council (IIC)",
    institution: "CT Institute of Technology",
    campus: "Shahpur Campus, Jalandhar",
    full: "Institution's Innovation Council (IIC), CT Institute of Technology, Shahpur Campus, Jalandhar",
  },
  dates: {
    eventDateDisplay: "3–4 December 2026",
    eventDateISO: "2026-12-04",
    deadlineDisplay: "4 December 2026, 11:59 PM IST",
    deadlineISO: "2026-12-04T23:59:59+05:30",
    timezone: "Asia/Kolkata",
  },
  participation: {
    format: "Individual, open to all",
    eligibility: "Open to all individual innovators and students.",
    registrationFee: "To be announced",
  },
  categories: [
    "Air Pollution",
    "Water Pollution",
    "Soil Pollution",
    "Noise Pollution",
    "Green Electronics and E-Waste",
    "Renewable Energy",
    "Waste Management",
    "Sustainable Agriculture",
    "Climate and Environmental Innovation",
    "Other Environmental Solutions",
  ] as const,
  prototypeStatuses: [
    "Concept / Ideation",
    "Wireframe / Design",
    "Working Prototype",
    "Pilot / Field Tested",
  ] as const,
  judgingCriteria: [
    {
      id: "practicality",
      label: "Practicality and Feasibility",
      maxPoints: 30,
      description:
        "Technical viability, implementation readiness, resource realism, and operational sustainability.",
    },
    {
      id: "environmental_impact",
      label: "Environmental Impact",
      maxPoints: 30,
      description:
        "Measurable potential to reduce pollution, conserve resources, or mitigate climate and ecological harm.",
    },
    {
      id: "creativity",
      label: "Creativity and Originality",
      maxPoints: 25,
      description:
        "Novelty of approach, systems thinking, and differentiation from conventional solutions.",
    },
    {
      id: "presentation",
      label: "Clarity of Presentation",
      maxPoints: 15,
      description:
        "Coherence of problem framing, visual documentation, and precision of communication.",
    },
  ] as const,
  rewards: {
    headline: "Winners Have Goodies & Certificates",
    details:
      "Special Recognition, Certificates, and Winner Goodies for top standings, plus official e-certificates for all participants from the Institution's Innovation Council (IIC), CT Institute of Technology.",
    tiers: [
      { rank: "Winner", reward: "Special Recognition, Certificate & Goodies" },
      { rank: "First Runner-up", reward: "Special Recognition, Certificate & Goodies" },
      { rank: "Second Runner-up", reward: "Special Recognition, Certificate & Goodies" },
    ],
  },
  limits: {
    descriptionMaxWords: 100,
    maxTitleLength: 140,
    maxLongTextLength: 2000,
    /** Distinct ideas from the same email, phone, or IP are allowed without a per-email cap. */
    maxSubmissionsPerEmail: null as number | null,
    ipRateLimitPerHour: 1000,
    emailRateLimitPerHour: 500,
    rateLimitWindowSeconds: 3600,
    rateLimitKeyVersion: "v3",
    imageMaxBytes: 5 * 1024 * 1024, // 5 MB
    pdfMaxBytes: 10 * 1024 * 1024, // 10 MB
    pptMaxBytes: 15 * 1024 * 1024, // 15 MB
    totalMaxBytes: 30 * 1024 * 1024, // 30 MB
    maxImages: 5,
    minImages: 1,
    maxPdfs: 1,
    maxPpts: 1,
  },
  contact: {
    email: "To be announced",
    phone: "To be announced",
    venue: "CT Group of Institutions, Shahpur Campus, Jalandhar",
    socialLinks: [
      { label: "CT Group Official", href: null as string | null, status: "To be announced" },
      { label: "IIC Portal", href: null as string | null, status: "To be announced" },
    ],
  },
  judges: {
    panelStatus: "To be announced",
  },
} as const;

export type EnvironmentalCategory = (typeof EVENT_CONFIG.categories)[number];
export type PrototypeStatus = (typeof EVENT_CONFIG.prototypeStatuses)[number];
