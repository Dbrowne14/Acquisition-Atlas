import type { Complexity, Currency, DecisionRules, ObjKind, Priority, Stress } from "./types";

export const CURRENCIES: { v: Currency; l: string }[] = [
  { v: "GBP", l: "£ Pound sterling" },
  { v: "USD", l: "$ US dollar" },
  { v: "EUR", l: "€ Euro" },
];

export const STORAGE_KEY = "acquisition-atlas-workspace-v2";

export const PAL = ["#1E3A5F", "#5A7896", "#A9B8C8", "#0F766E", "#2FA394", "#93D5CA", "#C2793A", "#7A93AD", "#3E5C7C", "#BFE5DE", "#8A6D3B", "#DCE3EB"];
export const SECPAL = ["#1E3A5F", "#3E5C7C", "#6A84A0", "#97A9BE", "#BCC8D6", "#DCE3EB", "#2FA394", "#0F766E", "#93D5CA", "#C2793A", "#7A93AD", "#5A7896"];
export const RECPAL = ["#1E3A5F", "#C3CEDB"];

export const STATUSES = ["Screening", "Monitoring", "Approached", "Under evaluation", "Due diligence", "On hold", "Declined"];
export const OWNERSHIP = ["Founder-owned", "Private equity-backed", "Venture-backed", "Corporate carve-out", "Listed", "Other / unknown"];
export const MODELS = ["Recurring SaaS", "Managed services", "Licence & maintenance", "Project / consulting", "Hybrid", "Other"];
export const SUBSECTORS = ["Vertical SaaS", "Cybersecurity", "Data & analytics", "Cloud infrastructure", "Managed IT services", "Other"];
export const COMPLEXITY: Complexity[] = ["Low", "Low–Medium", "Medium", "Medium–High", "High"];
export const SUB_COLOURS: Record<string, string> = {
  "Vertical SaaS": "#0F766E",
  Cybersecurity: "#1E3A5F",
  "Data & analytics": "#C2793A",
  "Cloud infrastructure": "#6A84A0",
  "Managed IT services": "#B9C4D0",
};
export const SUB_OTHER = "#8A6D3B";

export const OBJ_KINDS: { v: ObjKind; l: string }[] = [
  { v: "caps", l: "Close capability gap" },
  { v: "rec", l: "Recurring revenue at least" },
  { v: "margin", l: "EBITDA margin at least" },
  { v: "segMax", l: "Segment share at most" },
  { v: "intl", l: "Revenue outside home market at least" },
];

export const PRIORITY_WEIGHT: Record<Priority, number> = { High: 5, Medium: 3, Low: 1 };
export const PRIORITY_CYCLE: Record<Priority, Priority> = { High: "Medium", Medium: "Low", Low: "High" };

/**
 * Revenue score bands as a share of the acquiring group's revenue: [% of group revenue, score].
 * A capability is scored by how material it is to *this* group, so the same scale works for a
 * £50m group and a £5bn one. At £50m these give £1m = 1, £3m = 2, £8m = 3, £15m = 4, £30m = 5.
 */
export const BAND_SHARES: [number, number][] = [
  [0, 0],
  [2, 1],
  [6, 2],
  [16, 3],
  [30, 4],
  [60, 5],
];
/** Group revenue (in millions) assumed while the real figure is unknown. */
export const REFERENCE_REVENUE = 50;

export const PRESETS: Record<"down" | "base" | "up", Stress> = {
  down: { syn: 50, attr: 8, norm: -10, integ: 50, val: 10 },
  base: { syn: 100, attr: 0, norm: 0, integ: 0, val: 0 },
  up: { syn: 120, attr: 0, norm: 0, integ: 0, val: -5 },
};

export const DEFAULT_RULES: DecisionRules = { proceedGap: 45, conditionalGap: 25, nearMiss: 80, attrMargin: 45 };

export const REC_CHOICES = ["Proceed", "Proceed subject to conditions", "Defer", "Reject"] as const;

const SECS0 = ["Public sector", "Financial services", "Healthcare", "Professional services", "Retail & logistics", "Manufacturing"];

export interface Template {
  l: string;
  d: string;
  caps: [string, number][];
  segs: string[];
  secs: string[];
}

export const TEMPLATES: Record<"tech" | "software" | "services" | "blank", Template> = {
  tech: {
    l: "Technology services",
    d: "Managed IT, cloud, security and software",
    caps: [
      ["Managed IT services", 30],
      ["Cloud infrastructure", 35],
      ["Cybersecurity", 35],
      ["Proprietary software", 75],
      ["Data & analytics", 45],
      ["AI & automation", 45],
      ["International presence", 30],
    ],
    segs: ["Managed services", "Cloud", "Professional services", "Security services"],
    secs: SECS0,
  },
  software: {
    l: "Software",
    d: "SaaS, licence and platform businesses",
    caps: [
      ["Core product platform", 75],
      ["Adjacent product modules", 75],
      ["Data & AI features", 70],
      ["Payments & embedded finance", 60],
      ["Go-to-market scale", 70],
      ["International presence", 70],
      ["Security & compliance", 70],
    ],
    segs: ["Subscription", "Licence & maintenance", "Services", "Payments"],
    secs: SECS0,
  },
  services: {
    l: "Business services",
    d: "Outsourcing, consulting and specialist services",
    caps: [
      ["Service delivery scale", 25],
      ["Technology enablement", 35],
      ["Data & analytics", 40],
      ["Specialist expertise", 40],
      ["Sector coverage", 30],
      ["International presence", 30],
      ["Recurring contracts", 30],
    ],
    segs: ["Recurring contracts", "Project work", "Consulting"],
    secs: SECS0,
  },
  blank: { l: "Blank", d: "Add your own capabilities", caps: [], segs: [], secs: [] },
};
export type TemplateKey = keyof typeof TEMPLATES;
