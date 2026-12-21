// Workspace context, pro forma simulation and revenue mix.
import type { Category, DealAssumptions, Target, Workspace } from "@/lib/model/types";
import { closure, deriveCaps, totalWeightedGap, type DerivedCap } from "./capability";
import { div, m1, nz, pc0, dpt } from "./format";
import { assumptionsFor, displayName, evOf, rampShortfall, tv } from "./target";

export interface GroupFigures {
  rev: number | null;
  ebitda: number | null;
  rec: number | null;
  budget: number | null;
}

/** Everything derived once per workspace state. */
export interface Ctx {
  ws: Workspace;
  caps: DerivedCap[];
  disc: number;
  totW: number;
  g: GroupFigures;
  homeName: string;
}

export const buildCtx = (ws: Workspace): Ctx => {
  const caps = deriveCaps(ws);
  const G = ws.group;
  const num = (v: number | null) => (nz(v) ? null : +(v as number));
  const home = ws.geos.find((x) => x.id === G.home);
  return {
    ws,
    caps,
    disc: ws.discount == null ? 0.5 : ws.discount,
    totW: totalWeightedGap(caps),
    g: { rev: num(G.rev), ebitda: num(G.ebitda), rec: num(G.rec), budget: num(G.budget) },
    homeName: home ? home.name : "home market",
  };
};

export interface SimResult {
  okRev: boolean;
  okE: boolean;
  okEV: boolean;
  okRecT: boolean;
  miss: string[];
  na: string[];
  usedReported: string[];
  trev: number;
  tE: number;
  syn: number;
  cs: number;
  rs: number;
  ev: number;
  fees: number;
  integ: number;
  tRec: number;
  y1: number;
  /** Synergy ramp-up shortfall (one-off), charged in the yield. */
  ramp: number;
  netDebt: number;
  ndKnown: boolean;
  revPF: number | null;
  eStand: number | null;
  ePost: number | null;
  revPost: number | null;
  rec0: number | null;
  rec0P: number | null;
  recPF: number | null;
  recPct: number | null;
  m0: number | null;
  mPF: number | null;
  mPost: number | null;
  evK: number | null;
  head: number | null;
  synAdj: number | null;
  inv: number | null;
  equity: number | null;
  budUse: number | null;
  left: number | null;
  contrib: number | null;
  yld: number | null;
  y1E: number | null;
  intl0: number | null;
  intl: number | null;
  segShare0: (id: string | undefined) => number | null;
  segShare: (id: string | undefined) => number | null;
  close: number | null;
}

const segVal = (t: Target, field: "segs" | "geos" | "secs", id: string) => +((t[field] || {})[id] || 0) || 0;

/** Pro forma simulation for one or more targets acquired together. */
export const simulate = (ctx: Ctx, list: Target[], ovr: Record<string, DealAssumptions> = {}): SimResult => {
  const { ws, g } = ctx;
  const r = {
    okRev: g.rev != null,
    okE: g.ebitda != null,
    okEV: true,
    okRecT: true,
    miss: [] as string[],
    na: [] as string[],
    usedReported: [] as string[],
    trev: 0,
    tE: 0,
    syn: 0,
    rs: 0,
    cs: 0,
    ev: 0,
    fees: 0,
    integ: 0,
    tRec: 0,
    y1: 0,
    ramp: 0,
    netDebt: 0,
    ndKnown: true,
  };
  list.forEach((t) => {
    const a = ovr[t.id] || assumptionsFor(t, ws);
    const rev = tv(t, "rev");
    const nm = displayName(t);
    if (rev == null) {
      r.okRev = false;
      r.miss.push(nm + ": revenue");
    } else r.trev += rev;
    if (a.normE == null) {
      r.okE = false;
      r.miss.push(nm + ": EBITDA");
    } else {
      r.tE += a.normE;
      if (tv(t, "ebitdaN") == null && !(ws.assump[t.id] || {}).normE) r.usedReported.push(nm);
    }
    const ev = evOf(a);
    if (ev == null) {
      r.okEV = false;
      r.miss.push(nm + ": valuation");
    } else {
      r.ev += ev;
      r.fees += (ev * a.fee) / 100;
    }
    if (a.cs == null) r.na.push(nm + " cost synergies");
    if (a.rs == null) r.na.push(nm + " revenue synergies");
    if (a.integ == null) r.na.push(nm + " integration costs");
    const cs = a.cs || 0,
      rs = a.rs || 0,
      se = cs + (rs * a.margin) / 100;
    r.syn += se;
    r.cs += cs;
    r.rs += rs;
    r.integ += a.integ || 0;
    r.y1 += se / Math.max(1, a.years);
    r.ramp += rampShortfall(se, a.years);
    const rec = tv(t, "rec");
    if (rec == null || rev == null) {
      r.okRecT = false;
      if (rec == null) r.miss.push(nm + ": recurring %");
    } else r.tRec += (rev * rec) / 100;
    const nd = tv(t, "netDebt");
    if (nd == null) r.ndKnown = false;
    else r.netDebt += nd;
  });

  const revPF = r.okRev ? (g.rev as number) + r.trev : null;
  const eStand = r.okE ? (g.ebitda as number) + r.tE : null;
  const ePost = eStand != null ? eStand + r.syn : null;
  const revPost = revPF != null ? revPF + r.rs : null;
  const rec0 = g.rec != null && g.rev != null ? (g.rev * g.rec) / 100 : null;
  const rec0P = g.rec != null ? g.rec / 100 : null;
  // Recurring % always from combined £, never averaged percentages.
  const recPF = rec0 != null && r.okRecT && r.okRev ? rec0 + r.tRec : null;
  const evK = r.okEV ? r.ev : null;
  const inv = r.okEV ? r.ev + r.fees + r.integ : null;
  const contrib = r.okE ? r.tE + r.syn : null;

  const G = ws.group;
  const shareOf = (field: "segs" | "geos", defs: Category[], pred: (d: Category) => boolean) => {
    if (revPF == null) return null;
    const gv = defs.filter(pred).reduce((s, d) => s + (+d.v || 0), 0);
    const tvv = list.reduce((s, t) => s + defs.filter(pred).reduce((x, d) => x + segVal(t, field, d.id), 0), 0);
    return (gv + tvv) / revPF;
  };
  const share0 = (defs: Category[], pred: (d: Category) => boolean) =>
    g.rev ? defs.filter(pred).reduce((s, d) => s + (+d.v || 0), 0) / g.rev : null;

  return {
    ...r,
    revPF,
    eStand,
    ePost,
    revPost,
    rec0,
    rec0P,
    recPF,
    recPct: div(recPF, revPF),
    m0: div(g.ebitda, g.rev),
    mPF: div(eStand, revPF),
    mPost: div(ePost, revPost),
    evK,
    head: r.okEV && r.okE && r.tE > 0 ? r.ev / r.tE : null,
    synAdj: r.okEV && r.okE && r.tE + r.syn > 0 ? r.ev / (r.tE + r.syn) : null,
    inv,
    equity: r.okEV && r.ndKnown ? r.ev - r.netDebt : null,
    budUse: div(inv, g.budget),
    left: inv != null && g.budget != null ? g.budget - inv : null,
    contrib,
    // Run-rate yield, charging the synergy ramp-up as a one-off cost. Budget use stays cash only.
    yld: div(contrib, inv == null ? null : inv + r.ramp),
    y1E: eStand != null ? eStand + r.y1 : null,
    intl0: G.home ? share0(ws.geos, (d) => d.id !== G.home) : null,
    intl: G.home ? shareOf("geos", ws.geos, (d) => d.id !== G.home) : null,
    segShare0: (id) => share0(ws.segs, (d) => d.id === id),
    segShare: (id) => shareOf("segs", ws.segs, (d) => d.id === id),
    close: closure(list, ctx.caps, ctx.disc),
  };
};

export interface MixRow {
  name: string;
  c: string;
  bv: number;
  av: number;
  bP: number;
  aP: number;
  /** "New", "+1.5 pts", or "" for unallocated */
  d: string;
  tone: "pos" | "neg" | "neutral" | "new";
  un?: boolean;
}

/** An addition to a mix: a revenue total and its allocation by category id. */
export interface MixAddition {
  rev: number | null;
  alloc: Record<string, number>;
}

/**
 * Before/after mix. Group £ plus each addition's £ per category.
 * Unallocated revenue shows as its own slice; it is never dropped.
 */
export const mix = (defs: Category[], groupRev: number | null, adds: MixAddition[], pal: string[]): MixRow[] => {
  const b = defs.map((d) => +d.v || 0);
  const gAlloc = b.reduce((x, y) => x + y, 0);
  const gTot = groupRev != null ? Math.max(groupRev, gAlloc) : gAlloc;
  const gUn = Math.max(0, gTot - gAlloc);
  const a = defs.map((d, i) => b[i] + adds.reduce((s, t) => s + (+(t.alloc[d.id] || 0) || 0), 0));
  let tUn = 0;
  adds.forEach((t) => {
    if (t.rev != null) {
      const al = defs.reduce((s, d) => s + (+(t.alloc[d.id] || 0) || 0), 0);
      tUn += Math.max(0, t.rev - al);
    }
  });
  const aTot = a.reduce((x, y) => x + y, 0) + gUn + tUn;
  const rows: { name: string; c: string; bv: number; av: number; un?: boolean }[] = defs.map((d, i) => ({
    name: d.name,
    c: pal[i % pal.length],
    bv: b[i],
    av: a[i],
  }));
  if (gUn + tUn > 0.05) rows.push({ name: "Unallocated", c: "#E3E7ED", bv: gUn, av: gUn + tUn, un: true });
  return rows
    .filter((x) => x.av > 0.0001 || x.bv > 0.0001)
    .map((x) => {
      const bP = gTot ? x.bv / gTot : 0,
        aP = aTot ? x.av / aTot : 0,
        dd = aP - bP;
      const isNew = !x.un && bP === 0 && aP > 0;
      return {
        ...x,
        bP,
        aP,
        d: x.un ? "" : isNew ? "New" : dpt(dd),
        tone: x.un ? "neutral" : isNew ? "new" : dd > 0.0005 ? "pos" : dd < -0.0005 ? "neg" : "neutral",
      };
    });
};

export const mixFor = (ctx: Ctx, field: "segs" | "geos" | "secs", list: Target[], pal: string[]) =>
  mix(
    ctx.ws[field],
    ctx.g.rev,
    list.map((t) => ({ rev: tv(t, "rev"), alloc: t[field] || {} })),
    pal,
  );

/** Recurring vs non-recurring mix, or [] when group or target recurring % is unknown. */
export const recurringMix = (ctx: Ctx, list: Target[]): MixRow[] => {
  const { rev, rec } = ctx.g;
  if (rev == null || rec == null) return [];
  const defs: Category[] = [
    { id: "r", name: "Recurring", v: (rev * rec) / 100 },
    { id: "n", name: "Non-recurring", v: rev * (1 - rec / 100) },
  ];
  const adds: MixAddition[] = [];
  for (const t of list) {
    const tr = tv(t, "rev"),
      trc = tv(t, "rec");
    if (tr == null || trc == null) return [];
    adds.push({ rev: tr, alloc: { r: (tr * trc) / 100, n: tr * (1 - trc / 100) } });
  }
  return mix(defs, rev, adds, ["#1E3A5F", "#C3CEDB"]);
};

export const mixLabel = (r: MixRow) => ({ b: pc0(r.bP), a: pc0(r.aP), bv: m1(r.bv) });
