// Target figures, deal assumption defaults, completeness and missing-data rules.
import type { DealAssumptions, Fig, Target, TargetDeal, TargetFin, Workspace } from "@/lib/model/types";
import { targetCap, type DerivedCap } from "./capability";
import { fv } from "./format";

export const tv = (t: Pick<Target, "fin">, k: keyof TargetFin) => fv(t.fin[k]);
export const dealV = (t: Pick<Target, "deal">, k: keyof TargetDeal) => (t.deal ? fv(t.deal[k]) : null);

/** Normalised EBITDA, falling back to reported. */
export const normE = (t: Pick<Target, "fin">) => (tv(t, "ebitdaN") != null ? tv(t, "ebitdaN") : tv(t, "ebitdaR"));
export const usesReported = (t: Pick<Target, "fin">) => tv(t, "ebitdaN") == null && tv(t, "ebitdaR") != null;

/** Enterprise value: multiple × normalised EBITDA when valued on a multiple, otherwise the entered EV. */
export const targetEV = (t: Pick<Target, "fin" | "valBasis">): number | null => {
  if (t.valBasis === "mult") {
    const m = tv(t, "mult"),
      e = normE(t);
    return m != null && e != null && e > 0 ? m * e : null;
  }
  return tv(t, "ev");
};

export const targetMult = (t: Pick<Target, "fin" | "valBasis">): number | null => {
  const ev = targetEV(t),
    e = normE(t);
  return ev != null && e != null && e > 0 ? ev / e : null;
};

/** Default deal assumptions derived from the target profile. */
export const defaultAssumptions = (t: Target): DealAssumptions => {
  const e = normE(t),
    m = targetMult(t);
  return {
    mult: m,
    normE: e,
    evFixed: m == null ? targetEV(t) : null,
    cs: dealV(t, "cs"),
    rs: dealV(t, "rs"),
    margin: dealV(t, "margin") ?? 40,
    integ: dealV(t, "integ"),
    fee: dealV(t, "fee") ?? 3,
    years: 2,
  };
};

/** Target defaults with simulator overrides applied. */
export const assumptionsFor = (t: Target, ws: Pick<Workspace, "assump">): DealAssumptions => ({
  ...defaultAssumptions(t),
  ...((ws.assump || {})[t.id] || {}),
});

/**
 * Synergy ramp-up shortfall: run-rate synergy EBITDA not earned while synergies build up.
 * With a straight-line ramp over N years, year k earns k/N of run-rate, so the total shortfall is
 * Σ(1 − k/N) = (N − 1) / 2 years of run-rate synergies. One year to run-rate means no shortfall.
 */
export const rampShortfall = (runRateSynergies: number, years: number) => (runRateSynergies * (Math.max(1, years) - 1)) / 2;

export const evOf = (a: Pick<DealAssumptions, "mult" | "normE" | "evFixed">): number | null =>
  a.mult != null && a.normE != null && a.normE > 0 ? a.mult * a.normE : a.evFixed;

export const missingFor = (t: Target): string[] => {
  const m: string[] = [];
  if (tv(t, "rev") == null) m.push("revenue");
  if (normE(t) == null) m.push("EBITDA");
  if (targetEV(t) == null) m.push(t.valBasis === "mult" ? "acquisition multiple" : "enterprise value");
  if (tv(t, "rec") == null) m.push("recurring revenue %");
  return m;
};

const KEYF: [string, "fin" | "deal"][] = [
  ["rev", "fin"],
  ["ebitdaR", "fin"],
  ["ebitdaN", "fin"],
  ["rec", "fin"],
  ["growth", "fin"],
  ["netDebt", "fin"],
  ["cs", "deal"],
  ["rs", "deal"],
  ["integ", "deal"],
];

const keyFig = (t: Target, k: [string, "fin" | "deal"]): Fig | undefined =>
  (t[k[1]] as unknown as Record<string, Fig> | undefined)?.[k[0]];

/** Share of 12 key items that are known. */
export const completeness = (t: Target, caps: DerivedCap[]) => {
  let n = KEYF.filter((k) => fv(keyFig(t, k)) != null).length;
  n += targetEV(t) != null ? 1 : 0;
  n += caps.some((c) => targetCap(t, c) > 0) ? 1 : 0;
  n += t.desc ? 1 : 0;
  return n / 12;
};

export const estimateCount = (t: Target) => {
  const valFig = t.valBasis === "mult" ? t.fin.mult : t.fin.ev;
  return (
    KEYF.filter((k) => {
      const f = keyFig(t, k);
      return fv(f) != null && f!.s === "e";
    }).length + (valFig && valFig.s === "e" && targetEV(t) != null ? 1 : 0)
  );
};

export const displayName = (t: Pick<Target, "codename" | "name"> | null | undefined) =>
  t ? t.codename || t.name || "Untitled target" : "";

export const shortName = (t: Pick<Target, "codename" | "name"> | null | undefined) => displayName(t).replace(/^Project /, "");
