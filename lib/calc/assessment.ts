// Objective scorecard, capability ladder, stress test and indicative signal.
import { DEFAULT_RULES, PRESETS } from "@/lib/model/constants";
import type { DealAssumptions, DecisionRules, Stress, Target, TargetStress, Workspace } from "@/lib/model/types";
import { afterList, closedList, gapOf, targetCap } from "./capability";
import { div, pc } from "./format";
import type { Ctx, SimResult } from "./simulate";
import { evOf, rampShortfall, tv } from "./target";

export type ObjStatus =
  | "Addressed"
  | "Partly addressed"
  | "Not addressed"
  | "No gap"
  | "No capability linked"
  | "Met"
  | "Improved"
  | "Unchanged"
  | "Worse"
  | "Insufficient data";

export interface ObjCard {
  id: string;
  text: string;
  st: ObjStatus;
  det: string;
  tone: "good" | "mid" | "na" | "bad";
}

export const objTone = (st: ObjStatus): ObjCard["tone"] =>
  st === "Addressed" || st === "Met"
    ? "good"
    : st === "Partly addressed" || st === "Improved"
      ? "mid"
      : st === "No gap" || st === "Insufficient data" || st === "No capability linked"
        ? "na"
        : "bad";

export const objectiveScorecard = (ctx: Ctx, list: Target[], r: SimResult): ObjCard[] =>
  ctx.ws.objs.map((o) => {
    let st: ObjStatus;
    let det = "";
    const kind = o.kind || "caps";
    if (kind === "caps") {
      const cl = (o.caps || []).map((id) => ctx.caps.find((c) => c.id === id)).filter((c): c is NonNullable<typeof c> => !!c);
      const gs = cl.filter((c) => gapOf(c) > 0);
      if (!cl.length) st = "No capability linked";
      else if (!gs.length) st = "No gap";
      else if (gs.every((c) => afterList(list, c, ctx.disc) >= c.des)) st = "Addressed";
      else if (gs.some((c) => afterList(list, c, ctx.disc) > c.cur)) st = "Partly addressed";
      else st = "Not addressed";
      det = cl.map((c) => c.name + " " + c.cur.toFixed(1) + " → " + afterList(list, c, ctx.disc).toFixed(1)).join(" · ");
    } else {
      let b: number | null, a: number | null, lbl: string;
      if (kind === "rec") {
        b = r.rec0P;
        a = r.recPct;
        lbl = "Recurring";
      } else if (kind === "margin") {
        b = r.m0;
        a = r.mPost;
        lbl = "Post-synergy margin";
      } else if (kind === "segMax") {
        b = r.segShare0(o.seg);
        a = r.segShare(o.seg);
        const sg = ctx.ws.segs.find((x) => x.id === o.seg);
        lbl = (sg ? sg.name : "Segment") + " share";
      } else {
        b = r.intl0;
        a = r.intl;
        lbl = "Outside " + ctx.homeName;
      }
      const tg = (+(o.target ?? 0) || 0) / 100;
      if (a == null || b == null) {
        st = "Insufficient data";
        det = lbl + ": needs " + (list.length ? "complete financials" : "group data");
      } else {
        const up = kind !== "segMax";
        if (up ? a >= tg : a <= tg) st = "Met";
        else if (up ? a > b + 0.0005 : a < b - 0.0005) st = "Improved";
        else if (Math.abs(a - b) < 0.0005) st = "Unchanged";
        else st = "Worse";
        det = lbl + " " + pc(b) + " → " + pc(a) + " (" + (up ? "target " : "max ") + (+(o.target ?? 0) || 0) + "%)";
      }
    }
    return { id: o.id, text: o.text || "Untitled objective", st, det, tone: objTone(st) };
  });

export interface LadderRow {
  id: string;
  name: string;
  cur: number;
  after: number;
  des: number;
  rem: number;
  status: string;
  tone: "closed" | "partly" | "remains" | "overlap" | "none";
  nums: string;
}

export const ladderOf = (ctx: Ctx, list: Target[]): LadderRow[] =>
  ctx.caps.map((c) => {
    const cu = c.cur,
      af = list.length ? afterList(list, c, ctx.disc) : cu,
      de = c.des,
      gp = gapOf(c);
    const ov = list.some((t) => targetCap(t, c) >= 2.5) && cu >= 3;
    let status: string, tone: LadderRow["tone"];
    if (gp === 0) {
      status = ov ? "Overlap · not double-counted" : "At desired level";
      tone = ov ? "overlap" : "none";
    } else if (af >= de) {
      status = "Gap closed";
      tone = "closed";
    } else if (af > cu) {
      status = "Partly closed";
      tone = "partly";
    } else {
      status = "Gap remains";
      tone = "remains";
    }
    return {
      id: c.id,
      name: c.name,
      cur: cu,
      after: af,
      des: de,
      rem: Math.max(0, de - af),
      status,
      tone,
      nums: (af > cu ? cu.toFixed(1) + " → " + af.toFixed(1) : cu.toFixed(1)) + " · desired " + de.toFixed(1),
    };
  });

/** A target's own stress case; targets that were never stressed use the base case. */
export const targetStress = (ws: Pick<Workspace, "stressBy">, tid: string): TargetStress =>
  ws.stressBy?.[tid] ?? { stress: { ...PRESETS.base }, scen: "base" };

export interface StressResult {
  normE: number;
  lostE: number;
  syn: number;
  ev: number;
  integ: number;
  /** Synergy EBITDA not yet earned while synergies ramp up to run-rate (one-off). */
  ramp: number;
  contrib: number;
  inv: number;
  yld: number | null;
  maxEV: number;
  head: number;
  eff: number | null;
}

/**
 * Stress test. Price stays on vendor EBITDA; only the contribution is stressed.
 *
 * Yield = run-rate EBITDA contribution ÷ (total investment + synergy ramp-up shortfall).
 * Synergies take `years` to reach run-rate, so the EBITDA missed on the way is charged as a
 * one-off cost of the deal rather than assuming full synergies from day one.
 * Maximum EV is the price at which that yield equals the hurdle.
 * Returns null when valuation or EBITDA is unknown.
 */
export const stressTest = (
  a: DealAssumptions,
  targetRev: number | null,
  st: Stress,
  hurdlePct: number,
  attrMarginPct: number = DEFAULT_RULES.attrMargin,
): StressResult | null => {
  const h = hurdlePct / 100;
  const ev0 = evOf(a);
  if (a.normE == null || ev0 == null) return null;
  const normE = a.normE * (1 + st.norm / 100);
  const lostE = targetRev == null ? 0 : ((targetRev * st.attr) / 100) * (attrMarginPct / 100);
  const syn = (((a.cs || 0) + ((a.rs || 0) * a.margin) / 100) * st.syn) / 100;
  const ramp = rampShortfall(syn, a.years);
  const ev = ev0 * (1 + st.val / 100);
  const integ = (a.integ || 0) * (1 + st.integ / 100);
  const contrib = normE - lostE + syn;
  const inv = ev * (1 + a.fee / 100) + integ;
  const maxEV = Math.max(0, (contrib / h - integ - ramp) / (1 + a.fee / 100));
  return { normE, lostE, syn, ev, integ, ramp, contrib, inv, yld: div(contrib, inv + ramp), maxEV, head: maxEV - ev, eff: normE - lostE > 0 ? ev / (normE - lostE) : null };
};

export const stressPresets = (a: DealAssumptions, t: Target, hurdlePct: number, rules: DecisionRules = DEFAULT_RULES) =>
  (["down", "base", "up"] as const).map((k) => ({ key: k, r: stressTest(a, tv(t, "rev"), PRESETS[k], hurdlePct, rules.attrMargin) }));

export type Signal = "Proceed" | "Proceed subject to conditions" | "Defer" | "Reject" | "Insufficient data";

/**
 * Indicative signal: a 2×2 of price (yield vs hurdle) and strategy (share of weighted gap closed).
 *   Proceed                        yield ≥ hurdle and gap closed ≥ proceedGap
 *   Proceed subject to conditions  yield ≥ hurdle and gap closed ≥ conditionalGap
 *   Defer                          yield ≥ hurdle but little strategic value; or a near miss on
 *                                  price (yield ≥ nearMiss% of hurdle); or strategic but over-priced
 *   Reject                         below the hurdle with limited strategic value
 */
export const indicativeSignal = (
  stress: StressResult | null,
  strat: number | null,
  hurdlePct: number,
  estimates: number,
  missing: string[],
  rules: DecisionRules = DEFAULT_RULES,
): { signal: Signal; why: string } => {
  const h = hurdlePct / 100;
  const s = strat == null ? 0 : strat;
  const pro = rules.proceedGap / 100,
    con = rules.conditionalGap / 100,
    near = rules.nearMiss / 100;
  const p0 = (v: number) => Math.round(v * 100) + "%";
  let signal: Signal, why: string;
  if (!stress) {
    signal = "Insufficient data";
    why = "A valuation and EBITDA are needed before an investment signal can be given. Missing: " + missing.join(", ") + ".";
  } else {
    const y = stress.yld ?? -Infinity;
    if (y >= h && s >= pro) {
      signal = "Proceed";
      why = "Clears the " + hurdlePct + "% hurdle and closes " + p0(s) + " of the weighted strategic gap (" + rules.proceedGap + "% needed).";
    } else if (y >= h && s >= con) {
      signal = "Proceed subject to conditions";
      why = "Financially attractive (" + pc(stress.yld) + " yield) but closes only " + p0(s) + " of the strategic gap (" + rules.proceedGap + "% for Proceed). Needs a clear role in a wider plan.";
    } else if (y >= h) {
      signal = "Defer";
      why = "Meets the hurdle but adds little strategically (" + p0(s) + " of the gap, below " + rules.conditionalGap + "%).";
    } else if (y >= h * near || s >= pro) {
      signal = "Defer";
      why =
        "Yield of " + pc(stress.yld) + " is below the " + hurdlePct + "% hurdle in this case" +
        (s >= pro ? ", though it is strategically important. Renegotiate price or structure." : ", but within " + (100 - rules.nearMiss) + "% of it.");
    } else {
      signal = "Reject";
      why = "Below the hurdle (" + pc(stress.yld) + ") with limited strategic contribution in this case.";
    }
    if (estimates) why += " Based partly on " + estimates + " estimated figure(s).";
  }
  return { signal, why };
};

/** Capabilities a target closes, with points closed. */
export const gapsAddressed = (ctx: Ctx, t: Target) =>
  ctx.caps.map((c) => ({ c, cl: closedList([t], c, ctx.disc) })).filter((x) => x.cl > 0);
