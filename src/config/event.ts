export const EVENT_CONFIG = {
  name: "GREEN SPARK IDEATHON 2026",
  tagline: "Innovation for a Greener Tomorrow",
  type: "Environmental Innovation Ideathon",
  organizer: {
    council: "Institution's Innovation Council (IIC)",
    institution: "CT Group of Institutions",
    campus: "Shahpur Campus, Jalandhar",
    full: "Institution's Innovation Council (IIC), CT Group of Institutions, Shahpur Campus, Jalandhar",
  },
  dates: {
    eventDateDisplay: "3 December 2026",
    eventDateISO: "2026-12-03",
    deadlineDisplay: "3 December 2026, 12:00 AM (Midnight) IST",
    deadlineISO: "2026-12-04T00:00:00+05:30",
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
    headline: "To be announced",
    details:
      "Recognition for Winner, First Runner-up, Second Runner-up, and participation e-certificates. Specific prize details will be announced by the Institution's Innovation Council (IIC), CT Group of Institutions.",
    tiers: [
      { rank: "Winner", reward: "To be announced" },
      { rank: "First Runner-up", reward: "To be announced" },
      { rank: "Second Runner-up", reward: "To be announced" },
    ],
  },
  limits: {
    descriptionMaxWords: 100,
    maxTitleLength: 140,
    maxLongTextLength: 2000,
    maxSubmissionsPerEmail: 3,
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
