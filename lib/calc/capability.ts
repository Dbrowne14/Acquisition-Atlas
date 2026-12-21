// Capability scoring, importance, gaps and post-deal capability levels.
import { BAND_SHARES, PRIORITY_WEIGHT, REFERENCE_REVENUE } from "@/lib/model/constants";
import type { Capability, Group, Objective, Target, Workspace } from "@/lib/model/types";
import { clamp, m1, nz, r05 } from "./format";

/** Revenue the bands are measured against: group revenue, or the reference while it is unknown. */
export const scoringBase = (groupRev: number | null | undefined) =>
  groupRev != null && isFinite(groupRev) && groupRev > 0 ? groupRev : REFERENCE_REVENUE;

/** The band thresholds in money for a given base, e.g. base 50 → [0, 1, 3, 8, 15, 30]. */
export const bandAmounts = (base: number): [number, number][] => BAND_SHARES.map(([pct, sc]) => [(pct * base) / 100, sc]);

/**
 * Revenue score 0–5: piecewise linear through the bands, measured against `base` (group revenue).
 * With the default base of 50 this is (0,0),(1,1),(3,2),(8,3),(15,4),(30,5).
 */
export const revScore = (v: number | null | undefined, base: number = REFERENCE_REVENUE): number => {
  if (v == null || v <= 0) return 0;
  const B = bandAmounts(base);
  for (let i = 1; i < B.length; i++) {
    const a = B[i - 1],
      b = B[i];
    if (v <= b[0]) return a[1] + ((v - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return 5;
};

/** One-line explanation of the bands, with the money amounts for this group. */
export const bandText = (groupRev: number | null | undefined) => {
  const base = scoringBase(groupRev);
  const pcts = BAND_SHARES.slice(1)
    .map(([p, sc], i, all) => p + "%" + (i === all.length - 1 ? "+" : "") + " = " + sc)
    .join(" · ");
  const amts = bandAmounts(base)
    .slice(1)
    .map(([v, sc]) => m1(v) + " = " + sc)
    .join(" · ");
  const who = groupRev != null && groupRev > 0 ? "For this " + m1(base) + " group" : "Group revenue not set, so using a " + m1(base) + " reference";
  return { pcts: "Share of group revenue: " + pcts, amts: who + ": " + amts };
};

export interface RevenueLine {
  id: string;
  kind: "segs" | "geos";
  name: string;
  v: number;
}

export interface CapEvidence {
  basis: "evidence" | "judgement";
  score: number;
  raw: number;
  anchor: number;
  ov: number;
  lines: RevenueLine[];
  rev: number;
  /** Revenue the bands were measured against (group revenue, or the reference). */
  base: number;
  rs: number;
  gm: number | null;
  bench: number;
  mOn: boolean;
  ms: number | null;
  why: string;
}

type CatSource = Pick<Workspace, "segs" | "geos"> & { group?: Pick<Group, "rev"> };

export const linesOf = (c: Capability, ws: CatSource): RevenueLine[] => {
  const L: RevenueLine[] = [];
  (c.segs || []).forEach((id) => {
    const x = ws.segs.find((s) => s.id === id);
    if (x) L.push({ id, kind: "segs", name: x.name, v: +x.v || 0 });
  });
  (c.geos || []).forEach((id) => {
    const x = ws.geos.find((s) => s.id === id);
    if (x) L.push({ id, kind: "geos", name: x.name, v: +x.v || 0 });
  });
  return L;
};

/** Group capability score with its full evidence breakdown. */
export const capEvidence = (c: Capability, ws: CatSource): CapEvidence => {
  const base = scoringBase(ws.group?.rev);
  if (c.basis !== "evidence") {
    const sc = r05(+c.cur || 0);
    return { basis: "judgement", score: sc, raw: sc, anchor: 0, ov: 0, lines: [], rev: 0, base, rs: 0, gm: null, bench: 35, mOn: false, ms: null, why: c.why || "" };
  }
  const lines = linesOf(c, ws);
  const rev = lines.reduce((a, l) => a + l.v, 0);
  const rs = revScore(rev, base);
  const gm = nz(c.gm) ? null : +(c.gm as number);
  const bench = nz(c.bench) || +(c.bench as number) <= 0 ? 35 : +(c.bench as number);
  // Margin only counts once the capability reaches the first band; below that it's too small to mean much.
  const mOn = gm != null && rev >= bandAmounts(base)[1][0];
  const ms = mOn ? clamp((5 * (gm as number)) / (1.5 * bench), 0, 5) : null;
  const anchor = mOn ? 0.7 * rs + 0.3 * (ms as number) : rs;
  const ov = +(c.overlay || 0) || 0;
  const raw = clamp(anchor + ov, 0, 5);
  return { basis: "evidence", lines, rev, base, rs, gm, bench, mOn, ms, anchor, ov, raw, score: r05(raw), why: c.why || "" };
};

/** Highest priority among capability objectives linked to this capability. */
export const importanceFromObjectives = (c: Capability, objs: Objective[]): { v: number; src: Objective | null } => {
  let m = 0;
  let src: Objective | null = null;
  objs.forEach((o) => {
    if ((o.kind || "caps") === "caps" && (o.caps || []).includes(c.id) && PRIORITY_WEIGHT[o.pr] > m) {
      m = PRIORITY_WEIGHT[o.pr];
      src = o;
    }
  });
  return { v: m || 1, src };
};

/** A capability with its derived score (cur) and importance (imp). */
export interface DerivedCap extends Capability {
  cur: number;
  imp: number;
  impAuto: boolean;
  ev: CapEvidence;
  impSrc: Objective | null;
}

export const deriveCaps = (ws: Pick<Workspace, "caps" | "segs" | "geos" | "objs"> & { group?: Pick<Group, "rev"> }): DerivedCap[] =>
  ws.caps.map((c) => {
    const e = capEvidence(c, ws);
    const io = importanceFromObjectives(c, ws.objs);
    const auto = c.impAuto !== false;
    return { ...c, cur: e.score, ev: e, imp: auto ? io.v : +c.imp || 1, impAuto: auto, impSrc: io.src };
  });

export const gapOf = (c: { des: number; cur: number }) => Math.max(0, c.des - c.cur);

export const totalWeightedGap = (caps: DerivedCap[]) => caps.reduce((a, c) => a + c.imp * gapOf(c), 0);

type CapHolder = Pick<Target, "caps">;

export const targetCap = (t: CapHolder, c: { id: string }) =>
  t.caps && !nz(t.caps[c.id]) ? +t.caps[c.id] : 0;

/** Post-deal level for one target: the higher of the group and the target minus the integration discount. */
export const afterOne = (t: CapHolder, c: DerivedCap, disc: number) => Math.min(5, Math.max(c.cur, targetCap(t, c) - disc));

/** Post-deal level for a list of targets. Scores are never summed; overlaps count once. */
export const afterList = (list: CapHolder[], c: DerivedCap, disc: number) =>
  list.reduce((m, t) => Math.max(m, afterOne(t, c, disc)), c.cur);

export const closedList = (list: CapHolder[], c: DerivedCap, disc: number) =>
  Math.max(0, Math.min(gapOf(c), afterList(list, c, disc) - c.cur));

/** Weighted gap closed (0–1), or null if no weighted gap exists. */
export const closure = (list: CapHolder[], caps: DerivedCap[], disc: number): number | null => {
  const totW = totalWeightedGap(caps);
  return totW > 0 ? caps.reduce((a, c) => a + c.imp * closedList(list, c, disc), 0) / totW : null;
};

export const importanceLabel = (imp: number) =>
  imp >= 5 ? "Critical" : imp >= 4 ? "High" : imp >= 3 ? "Medium" : imp >= 2 ? "Low" : "Minimal";

/**
 * Revenue-only evidence suggestion for a target's score in an evidence-based capability.
 * Measured against the acquiring group's revenue: how much capability it would add to *us*.
 */
export const targetEvidenceSuggestion = (
  c: DerivedCap,
  t: Pick<Target, "segs" | "geos">,
): { rev: number; sug: number | null } => {
  if (c.ev.basis !== "evidence") return { rev: 0, sug: null };
  const rev = c.ev.lines.reduce((a, l) => a + (+(t[l.kind] || {})[l.id] || 0), 0);
  return { rev, sug: rev > 0 ? r05(revScore(rev, c.ev.base)) : null };
};
