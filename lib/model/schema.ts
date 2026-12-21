// Zod schemas: validate persisted data on load, and migrate older saved workspaces.
import { z } from "zod";
import { demoWorkspace } from "@/lib/data/demo";
import { DEFAULT_RULES, PRESETS, PRIORITY_WEIGHT } from "./constants";
import type { Priority, Workspace } from "./types";

const num = z.number().refine((v) => isFinite(v));
const nullableNum = z.union([num, z.null()]).catch(null);

export const FigSchema = z
  .object({ v: nullableNum, s: z.enum(["c", "e"]).catch("c") })
  .catch({ v: null, s: "c" });

const str = z.string().catch("");
const strArr = z.array(z.string()).catch([]);
const numRecord = z.record(z.string(), num).catch({});

export const CategorySchema = z.object({ id: z.string(), name: str, v: num.catch(0) });

export const CapabilitySchema = z.object({
  id: z.string(),
  name: str,
  cur: num.catch(0),
  des: num.catch(0),
  imp: num.catch(1),
  impAuto: z.boolean().catch(true),
  basis: z.enum(["evidence", "judgement"]).catch("judgement"),
  segs: strArr.optional(),
  geos: strArr.optional(),
  gm: nullableNum.optional(),
  bench: num.optional().catch(35),
  overlay: num.optional().catch(0),
  why: str,
});

export const ObjectiveSchema = z.object({
  id: z.string(),
  text: str,
  pr: z.enum(["High", "Medium", "Low"]).catch("Medium"),
  kind: z.enum(["caps", "rec", "margin", "segMax", "intl"]).catch("caps"),
  caps: strArr.optional(),
  seg: z.string().optional().catch(undefined),
  target: nullableNum.optional(),
});

export const TargetSchema = z.object({
  id: z.string(),
  demo: z.boolean().optional().catch(false),
  source: z.string().catch("Manual entry"),
  created: num.catch(0),
  updated: nullableNum.optional(),
  codename: str,
  name: str,
  desc: str,
  sub: z.string().catch("Other"),
  hq: str,
  presence: str,
  ownership: z.string().catch("Other / unknown"),
  model: z.string().catch("Other"),
  status: z.string().catch("Screening"),
  fin: z.object({
    rev: FigSchema,
    ebitdaR: FigSchema,
    ebitdaN: FigSchema,
    rec: FigSchema,
    growth: FigSchema,
    ev: FigSchema,
    mult: FigSchema,
    netDebt: FigSchema,
  }),
  valBasis: z.enum(["ev", "mult"]).catch("ev"),
  segs: numRecord,
  geos: numRecord,
  secs: numRecord,
  caps: numRecord,
  customers: str,
  expansion: str,
  ip: str,
  deal: z.object({ cs: FigSchema, rs: FigSchema, margin: FigSchema, integ: FigSchema, fee: FigSchema }),
  cx: z.string().catch("Medium"),
  risks: strArr,
  thesis: str,
  oneLine: str,
  dir: str,
  synNote: str,
  integList: strArr,
  dd: strArr,
  notes: str,
});

const StressSchema = z
  .object({ syn: num, attr: num, norm: num, integ: num, val: num })
  .catch({ ...PRESETS.base });

const AssumpSchema = z
  .object({
    mult: nullableNum,
    normE: nullableNum,
    evFixed: nullableNum,
    cs: nullableNum,
    rs: nullableNum,
    margin: num,
    integ: nullableNum,
    fee: num,
    years: num,
  })
  .partial();

export const ScenarioSchema = z.object({
  id: z.string(),
  tid: z.string(),
  name: str,
  assump: AssumpSchema.catch({}),
  stress: StressSchema,
  scen: z.enum(["down", "base", "up", "custom"]).catch("custom"),
  hurdle: num.catch(14),
  stressLabel: str,
  at: num.catch(0),
});

export const WorkspaceSchema = z.object({
  v: z.literal(2),
  mode: z.enum(["demo", "custom"]).catch("custom"),
  group: z.object({
    name: str,
    currency: z.enum(["GBP", "USD", "EUR"]).catch("GBP"),
    rev: nullableNum,
    ebitda: nullableNum,
    rec: nullableNum,
    budget: nullableNum,
    home: z.union([z.string(), z.null()]).catch(null),
  }),
  caps: z.array(CapabilitySchema),
  segs: z.array(CategorySchema).catch([]),
  geos: z.array(CategorySchema).catch([]),
  secs: z.array(CategorySchema).catch([]),
  objs: z.array(ObjectiveSchema).catch([]),
  targets: z.array(TargetSchema),
  scenarios: z.array(ScenarioSchema).catch([]),
  assump: z.record(z.string(), AssumpSchema.catch({})).catch({}),
  rec: z.record(z.string(), z.enum(["Proceed", "Proceed subject to conditions", "Defer", "Reject"])).catch({}),
  notes: z.record(z.string(), z.string()).catch({}),
  hurdle: num.catch(14),
  rules: z
    .object({
      proceedGap: num.catch(DEFAULT_RULES.proceedGap),
      conditionalGap: num.catch(DEFAULT_RULES.conditionalGap),
      nearMiss: num.catch(DEFAULT_RULES.nearMiss),
      attrMargin: num.catch(DEFAULT_RULES.attrMargin),
    })
    .catch({ ...DEFAULT_RULES }),
  discount: num.catch(0.5),
  pins: strArr,
  stressBy: z
    .record(z.string(), z.object({ stress: StressSchema, scen: z.enum(["down", "base", "up", "custom"]).catch("custom") }))
    .catch({}),
  baseline: z
    .object({
      locked: z.boolean().catch(false),
      at: z.union([z.string(), z.null()]).optional().catch(undefined),
      unlockedAt: z.string().optional().catch(undefined),
      draft: z.string().optional().catch(undefined),
    })
    .catch({ locked: false }),
});

type Loose = Record<string, unknown> & {
  caps?: Record<string, unknown>[];
  objs?: { kind?: string; caps?: string[]; pr?: string }[];
  targets?: Record<string, unknown>[];
  mode?: string;
  baseline?: unknown;
};

/** Apply the prototype's migrations to a loosely shaped saved workspace. */
export const migrate = (input: unknown): unknown => {
  if (!input || typeof input !== "object") return input;
  let ws = { ...(input as Loose) };
  if (!Array.isArray(ws.targets) || !Array.isArray(ws.caps)) return ws;

  // Rename "Project Atlas" to "Project Halden".
  if (ws.targets.some((x) => x.id === "atlas" && x.codename === "Project Atlas")) {
    ws.targets = ws.targets
      .map((x) => (x.id !== "atlas" ? x : JSON.parse(JSON.stringify(x).replace(/\bAtlas\b/g, "Halden"))))
      .map((x) =>
        x.id === "rigel" && Array.isArray(x.risks)
          ? { ...x, risks: (x.risks as string[]).map((r) => r.replace(/\bAtlas\b/, "Halden")) }
          : x,
      );
  }
  // Add the strategy baseline.
  if (!ws.baseline) ws.baseline = ws.mode === "demo" ? { locked: true, at: "2 December 2026" } : { locked: false };

  // Add impAuto: auto when the stored importance equals what the objectives imply.
  if (ws.caps.length && ws.caps.every((c) => c.impAuto === undefined)) {
    const objs = ws.objs || [];
    ws = {
      ...ws,
      caps: ws.caps.map((c) => {
        let m = 0;
        objs.forEach((o) => {
          if ((o.kind || "caps") === "caps" && (o.caps || []).includes(c.id as string))
            m = Math.max(m, PRIORITY_WEIGHT[o.pr as Priority] || 0);
        });
        return { ...c, impAuto: c.imp == null || c.imp === (m || 1) };
      }),
    };
  }
  // Add capability basis.
  ws.caps = ws.caps || [];
  if (ws.caps.length && !ws.caps.some((c) => c.basis)) {
    if (ws.mode === "demo") {
      const demoCaps = demoWorkspace().caps;
      ws.caps = ws.caps.map((c) => {
        const d = demoCaps.find((x) => x.id === c.id);
        const { id: _id, name: _n, cur: _c, des: _d, imp: _i, impAuto: _a, ...evidence } = d || ({} as Record<string, unknown>);
        return { ...c, ...(d ? evidence : { basis: "judgement", why: "" }) };
      });
    } else ws.caps = ws.caps.map((c) => ({ basis: "judgement", why: "", ...c }));
  }
  // Stress used to be one setting shared by every target. It is now kept per target, so the old
  // shared case is dropped and every target starts on the base case.
  if (!ws.stressBy) {
    const { stress: _s, scen: _c, ...rest } = ws;
    ws = { ...rest, stressBy: {} };
  }
  return ws;
};

/** Validate and migrate saved data. Returns null if it isn't a usable workspace. */
export const parseWorkspace = (input: unknown): Workspace | null => {
  const res = WorkspaceSchema.safeParse(migrate(input));
  return res.success ? (res.data as Workspace) : null;
};
