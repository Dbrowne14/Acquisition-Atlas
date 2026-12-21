// Acquisition Atlas data model. Mirrors the prototype's persisted workspace (v2).

export type Status = "c" | "e"; // confirmed | estimate
/** A figure. v === null means UNKNOWN; never treat it as 0. */
export type Fig = { v: number | null; s: Status };

export type Priority = "High" | "Medium" | "Low";
export type ObjKind = "caps" | "rec" | "margin" | "segMax" | "intl";
export type Complexity = "Low" | "Low–Medium" | "Medium" | "Medium–High" | "High";
export type ScenKey = "down" | "base" | "up" | "custom";
export type RecChoice = "Proceed" | "Proceed subject to conditions" | "Defer" | "Reject";

export interface Category {
  id: string;
  name: string;
  v: number;
}

export interface Capability {
  id: string;
  name: string;
  /** used only when basis = 'judgement' */
  cur: number;
  /** desired level 0–5 (0.5 steps) */
  des: number;
  imp: number;
  impAuto: boolean;
  basis: "evidence" | "judgement";
  segs?: string[];
  geos?: string[];
  gm?: number | null;
  bench?: number;
  overlay?: number;
  why: string;
}

export interface Objective {
  id: string;
  text: string;
  pr: Priority;
  kind: ObjKind;
  caps?: string[];
  seg?: string;
  target?: number | null;
}

export interface TargetFin {
  rev: Fig;
  ebitdaR: Fig;
  ebitdaN: Fig;
  rec: Fig;
  growth: Fig;
  ev: Fig;
  mult: Fig;
  netDebt: Fig;
}

export interface TargetDeal {
  cs: Fig;
  rs: Fig;
  margin: Fig;
  integ: Fig;
  fee: Fig;
}

export interface Target {
  id: string;
  demo?: boolean;
  source: string;
  created: number;
  updated?: number | null;
  codename: string;
  name: string;
  desc: string;
  sub: string;
  hq: string;
  presence: string;
  ownership: string;
  model: string;
  status: string;
  fin: TargetFin;
  valBasis: "ev" | "mult";
  segs: Record<string, number>;
  geos: Record<string, number>;
  secs: Record<string, number>;
  caps: Record<string, number>;
  customers: string;
  expansion: string;
  ip: string;
  deal: TargetDeal;
  cx: Complexity | string;
  risks: string[];
  thesis: string;
  oneLine: string;
  dir: string;
  synNote: string;
  integList: string[];
  dd: string[];
  notes: string;
}

export interface DealAssumptions {
  mult: number | null;
  normE: number | null;
  /** EV used when no multiple can be derived (EBITDA ≤ 0 or unknown) */
  evFixed: number | null;
  cs: number | null;
  rs: number | null;
  margin: number;
  integ: number | null;
  fee: number;
  years: number;
}

export interface Stress {
  syn: number;
  attr: number;
  norm: number;
  integ: number;
  val: number;
}

export interface Scenario {
  id: string;
  tid: string;
  name: string;
  assump: Partial<DealAssumptions>;
  stress: Stress;
  scen: ScenKey;
  hurdle: number;
  stressLabel: string;
  at: number;
}

export type Currency = "GBP" | "USD" | "EUR";

export interface Group {
  name: string;
  /** Reporting currency for every figure in the workspace. No FX conversion is applied. */
  currency: Currency;
  rev: number | null;
  ebitda: number | null;
  rec: number | null;
  budget: number | null;
  home: string | null;
}

/** A target's stress case. Each target is stressed on its own; the hurdle rate is group policy. */
export interface TargetStress {
  stress: Stress;
  scen: ScenKey;
}

/**
 * Group investment policy: the thresholds behind the indicative signal and stress test.
 * Percentages (45 means 45%).
 */
export interface DecisionRules {
  /** Share of the weighted gap a deal must close to Proceed. */
  proceedGap: number;
  /** Share of the weighted gap for Proceed subject to conditions. */
  conditionalGap: number;
  /** A yield at least this share of the hurdle is a near miss: Defer, not Reject. */
  nearMiss: number;
  /** EBITDA margin lost on revenue that churns in the attrition stress. */
  attrMargin: number;
}

export interface Baseline {
  locked: boolean;
  at?: string | null;
  unlockedAt?: string;
  draft?: string;
}

export interface Workspace {
  v: 2;
  mode: "demo" | "custom";
  group: Group;
  caps: Capability[];
  segs: Category[];
  geos: Category[];
  secs: Category[];
  objs: Objective[];
  targets: Target[];
  scenarios: Scenario[];
  assump: Record<string, Partial<DealAssumptions>>;
  rec: Record<string, RecChoice>;
  notes: Record<string, string>;
  hurdle: number;
  rules: DecisionRules;
  discount: number;
  pins: string[];
  /** Stress case per target id. A target with no entry uses the base case. */
  stressBy: Record<string, TargetStress>;
  baseline: Baseline;
}
