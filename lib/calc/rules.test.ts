import { describe, expect, it } from "vitest";
import { demoWorkspace } from "@/lib/data/demo";
import { blankTarget, emptyWorkspace } from "@/lib/model/factory";
import { parseWorkspace } from "@/lib/model/schema";
import type { Capability, Target, Workspace } from "@/lib/model/types";
import { indicativeSignal, ladderOf, objectiveScorecard, stressTest, targetStress } from "./assessment";
import { afterList, bandAmounts, capEvidence, closedList, closure, deriveCaps, importanceFromObjectives, revScore, targetEvidenceSuggestion } from "./capability";
import { autoMap, buildImport, importFields, parseCSV, templateCSV } from "./csv";
import { F, dm, dpt, fmtHead, m1, parseNum, pc, r05, setCurrency, xx } from "./format";
import { buildCtx, mix, recurringMix, simulate } from "./simulate";
import { assumptionsFor, completeness, defaultAssumptions, estimateCount, missingFor, normE, rampShortfall, targetEV, targetMult } from "./target";

const cap = (p: Partial<Capability>): Capability => ({
  id: "x", name: "X", cur: 0, des: 0, imp: 1, impAuto: true, basis: "judgement", why: "", ...p,
});
const tgt = (p: Omit<Partial<Target>, "fin" | "deal"> & { fin?: Partial<Target["fin"]>; deal?: Partial<Target["deal"]> }): Target => {
  const b = blankTarget();
  return { ...b, ...p, fin: { ...b.fin, ...(p.fin || {}) }, deal: { ...b.deal, ...(p.deal || {}) } } as Target;
};

describe("format", () => {
  it("uses £m with 1 decimal and a Unicode minus", () => {
    expect(m1(32)).toBe("£32.0m");
    expect(m1(-1)).toBe("−£1.0m");
    expect(m1(null)).toBe("—");
    expect(pc(0.1509)).toBe("15.1%");
    expect(pc(-0.02)).toBe("−2.0%");
    expect(xx(8)).toBe("8.0x");
    expect(xx(null)).toBe("n/m");
    expect(dpt(0.015)).toBe("+1.5 pts");
    expect(dpt(-0.015)).toBe("−1.5 pts");
    expect(dpt(0.0001)).toBe("±0.0 pts");
    expect(dm(-2.5)).toBe("−£2.5m");
  });
  it("follows the reporting currency and switches to bn from a billion", () => {
    try {
      setCurrency("USD");
      expect(m1(32)).toBe("$32.0m");
      expect(dm(-2.5)).toBe("−$2.5m");
      setCurrency("EUR");
      expect(m1(1250)).toBe("€1.25bn");
      expect(fmtHead(-1500)).toBe("−€1.50bn");
    } finally {
      setCurrency("GBP");
    }
    expect(m1(999.9)).toBe("£999.9m");
    expect(m1(999.96)).toBe("£1.00bn");
  });
  it("parses £, commas, % and m; blank is unknown", () => {
    expect(parseNum("£1,250.5m")).toEqual({ v: 1250.5 });
    expect(parseNum("82%")).toEqual({ v: 82 });
    expect(parseNum("")).toEqual({ v: null });
    expect(parseNum("abc").bad).toBe(true);
  });
  it("rounds to the nearest 0.5 within 0–5", () => {
    expect(r05(1.56)).toBe(1.5);
    expect(r05(1.75)).toBe(2);
    expect(r05(6)).toBe(5);
    expect(r05(-1)).toBe(0);
  });
});

describe("capability score", () => {
  it("revScore is piecewise linear and caps at 5", () => {
    expect(revScore(0)).toBe(0);
    expect(revScore(1)).toBe(1);
    expect(revScore(2)).toBe(1.5);
    expect(revScore(5.5)).toBe(2.5);
    expect(revScore(15)).toBe(4);
    expect(revScore(30)).toBe(5);
    expect(revScore(100)).toBe(5);
    expect(revScore(null)).toBe(0);
  });
  it("bands scale with group revenue: the same share of the group gets the same score", () => {
    expect(bandAmounts(50)).toEqual([[0, 0], [1, 1], [3, 2], [8, 3], [15, 4], [30, 5]]);
    expect(bandAmounts(500)).toEqual([[0, 0], [10, 1], [30, 2], [80, 3], [150, 4], [300, 5]]);
    // £10m is 20% of a £50m group but only 2% of a £500m group.
    expect(revScore(10, 50)).toBeCloseTo(3 + 2 / 7, 9);
    expect(revScore(10, 500)).toBe(1);
    // Scale invariance: 11% of the group scores 2.5 whatever the group's size.
    expect(revScore(5.5, 50)).toBe(2.5);
    expect(revScore(550, 5000)).toBe(2.5);
  });
  const cats = { segs: [{ id: "a", name: "A", v: 0.5 }, { id: "b", name: "B", v: 8 }], geos: [{ id: "g", name: "G", v: 7 }] };
  it("scores evidence against group revenue, using a £50m reference when it is unknown", () => {
    const c = cap({ basis: "evidence", segs: ["b"], gm: null });
    expect(capEvidence(c, cats).score).toBe(3);
    expect(capEvidence(c, { ...cats, group: { rev: 50 } }).score).toBe(3);
    expect(capEvidence(c, { ...cats, group: { rev: null } }).base).toBe(50);
    // £8m in a £400m group is 2% → 1.
    const big = capEvidence(c, { ...cats, group: { rev: 400 } });
    expect(big.base).toBe(400);
    expect(big.score).toBe(1);
    // Margin only counts from the first band, which moves with the group: £8m clears it at £400m but not at £1bn.
    const withMargin = cap({ basis: "evidence", segs: ["b"], gm: 35, bench: 35 });
    expect(capEvidence(withMargin, { ...cats, group: { rev: 400 } }).mOn).toBe(true);
    expect(capEvidence(withMargin, { ...cats, group: { rev: 1000 } }).mOn).toBe(false);
  });
  it("target evidence suggestions use the acquirer's scale", () => {
    const ws = { caps: [cap({ id: "c", basis: "evidence", segs: ["b"], des: 5 })], segs: cats.segs, geos: cats.geos, objs: [], group: { rev: 500 } };
    const [c] = deriveCaps(ws);
    expect(targetEvidenceSuggestion(c, { segs: { b: 30 }, geos: {} }).sug).toBe(2);
  });
  it("ignores margin when revenue is below £1m or margin unknown", () => {
    expect(capEvidence(cap({ basis: "evidence", segs: ["a"], gm: 50, bench: 35 }), cats).mOn).toBe(false);
    expect(capEvidence(cap({ basis: "evidence", segs: ["b"], gm: null, bench: 35 }), cats).anchor).toBe(3);
  });
  it("combines 70% revenue and 30% margin, then applies the overlay and rounds once", () => {
    const e = capEvidence(cap({ basis: "evidence", segs: ["b"], geos: ["g"], gm: 35, bench: 35, overlay: 0.5 }), cats);
    // rev 15 → 4; ms = 5×35/52.5 = 3.333; anchor = 2.8 + 1 = 3.8; raw 4.3 → 4.5
    expect(e.rev).toBe(15);
    expect(e.anchor).toBeCloseTo(3.8, 6);
    expect(e.raw).toBeCloseTo(4.3, 6);
    expect(e.score).toBe(4.5);
  });
  it("judgement basis uses cur rounded to 0.5", () => {
    expect(capEvidence(cap({ cur: 2.3 }), cats).score).toBe(2.5);
  });
  it("auto importance is the max linked objective priority, default 1", () => {
    const c = cap({ id: "c1" });
    expect(importanceFromObjectives(c, []).v).toBe(1);
    expect(
      importanceFromObjectives(c, [
        { id: "1", text: "", pr: "Low", kind: "caps", caps: ["c1"] },
        { id: "2", text: "", pr: "Medium", kind: "caps", caps: ["c1"] },
        { id: "3", text: "", pr: "High", kind: "rec", caps: ["c1"] },
      ]).v,
    ).toBe(3);
  });
  it("manual importance overrides objectives", () => {
    const ws = { caps: [cap({ id: "c1", imp: 4, impAuto: false })], segs: [], geos: [], objs: [{ id: "o", text: "", pr: "High" as const, kind: "caps" as const, caps: ["c1"] }] };
    expect(deriveCaps(ws)[0].imp).toBe(4);
  });
});

describe("after a deal", () => {
  const ws = { caps: [cap({ id: "c", cur: 1, des: 4, imp: 5, impAuto: false })], segs: [], geos: [], objs: [] };
  const [c] = deriveCaps(ws);
  it("takes the higher of group and target minus discount; never sums", () => {
    const t1 = { caps: { c: 3 } },
      t2 = { caps: { c: 3.5 } };
    expect(afterList([t1], c, 0.5)).toBe(2.5);
    expect(afterList([t1, t2], c, 0.5)).toBe(3); // max, not sum
    expect(closedList([t1, t2], c, 0.5)).toBe(2);
    expect(afterList([{ caps: { c: 0.5 } }], c, 0.5)).toBe(1); // never below group
  });
  it("closed is capped at the gap and weighted gap closed is null without gaps", () => {
    expect(closedList([{ caps: { c: 5 } }], c, 0)).toBe(3);
    expect(closure([{ caps: { c: 5 } }], [c], 0)).toBe(1);
    expect(closure([], [], 0.5)).toBeNull();
  });
});

describe("target figures", () => {
  it("normalised EBITDA falls back to reported", () => {
    expect(normE(tgt({ fin: { ebitdaR: F(2), ebitdaN: F(null) } }))).toBe(2);
    expect(normE(tgt({ fin: { ebitdaR: F(2), ebitdaN: F(1.5) } }))).toBe(1.5);
  });
  it("EV from a multiple needs positive EBITDA", () => {
    expect(targetEV(tgt({ valBasis: "mult", fin: { mult: F(10), ebitdaR: F(2) } }))).toBe(20);
    expect(targetEV(tgt({ valBasis: "mult", fin: { mult: F(10), ebitdaR: F(-1) } }))).toBeNull();
    expect(targetMult(tgt({ fin: { ev: F(20), ebitdaN: F(0) } }))).toBeNull();
  });
  it("deal defaults: margin 40%, fee 3%, years 2; unknown synergies stay null", () => {
    const a = defaultAssumptions(tgt({ deal: { margin: F(null), fee: F(null) } }));
    expect(a).toMatchObject({ margin: 40, fee: 3, years: 2, cs: null, rs: null, integ: null });
  });
  it("completeness counts 12 key items; estimates are counted", () => {
    const t = tgt({ desc: "x", fin: { rev: F(10, "e"), ev: F(20, "e") } });
    expect(completeness(t, [])).toBeCloseTo(3 / 12, 6);
    expect(estimateCount(t)).toBe(2);
    expect(missingFor(t)).toEqual(["EBITDA", "recurring revenue %"]);
  });
});

describe("simulation", () => {
  const base = (): Workspace => ({
    ...emptyWorkspace(),
    group: { name: "G", currency: "GBP", rev: 100, ebitda: 20, rec: 50, budget: 40, home: "uk" },
    geos: [{ id: "uk", name: "UK", v: 90 }, { id: "fr", name: "France", v: 10 }],
  });
  const t = tgt({
    id: "t", name: "T",
    fin: { rev: F(20), ebitdaN: F(5), rec: F(100), ev: F(40), netDebt: F(5) },
    deal: { cs: F(1), rs: F(2), margin: F(50), integ: F(2), fee: F(5) },
    geos: { fr: 15 },
  });
  it("computes pro forma, recurring from combined £, and valuation", () => {
    const ws = base();
    const r = simulate(buildCtx(ws), [t]);
    expect(r.revPF).toBe(120);
    expect(r.eStand).toBe(25);
    expect(r.syn).toBe(2);
    expect(r.ePost).toBe(27);
    expect(r.revPost).toBe(122);
    expect(r.recPct).toBeCloseTo(70 / 120, 9); // not the average of 50% and 100%
    expect(r.fees).toBe(2);
    expect(r.inv).toBe(44);
    expect(r.equity).toBe(35);
    expect(r.head).toBe(8);
    expect(r.synAdj).toBeCloseTo(40 / 7, 9);
    // £2m synergies over 2 years: year 1 earns half, so £1m is charged as ramp-up.
    expect(r.ramp).toBe(1);
    expect(r.yld).toBeCloseTo(7 / 45, 9);
    expect(r.budUse).toBeCloseTo(44 / 40, 9);
    expect(r.y1E).toBe(26);
    expect(r.intl).toBeCloseTo(25 / 120, 9);
  });
  it("unknowns propagate as null, never zero", () => {
    const ws = base();
    const u = tgt({ id: "u", fin: { rev: F(null), ebitdaN: F(2), ev: F(10) } });
    const r = simulate(buildCtx(ws), [u]);
    expect(r.revPF).toBeNull();
    expect(r.recPct).toBeNull();
    expect(r.equity).toBeNull();
    expect(r.na).toHaveLength(3);
  });
  it("simulator overrides apply on top of target defaults", () => {
    const ws = { ...base(), assump: { t: { mult: 10 } } };
    expect(assumptionsFor(t, ws).mult).toBe(10);
    expect(simulate(buildCtx(ws), [t]).evK).toBe(50);
  });
  it("mix shows unallocated revenue and flags new categories", () => {
    const rows = mix([{ id: "a", name: "A", v: 60 }, { id: "b", name: "B", v: 0 }], 100, [{ rev: 20, alloc: { b: 10 } }], ["#000"]);
    const un = rows.find((r) => r.un)!;
    expect(un.bv).toBe(40);
    expect(un.av).toBe(50);
    expect(rows.find((r) => r.name === "B")!.d).toBe("New");
    expect(rows.reduce((s, r) => s + r.aP, 0)).toBeCloseTo(1, 9);
  });
  it("recurring mix needs both group and target recurring %", () => {
    const ws = base();
    expect(recurringMix(buildCtx(ws), [t]).length).toBe(2);
    expect(recurringMix(buildCtx(ws), [tgt({ fin: { rev: F(5) } })])).toEqual([]);
  });
});

describe("objectives, stress and signal", () => {
  const ws = demoWorkspace();
  const ctx = buildCtx(ws);
  const halden = ws.targets.find((t) => t.id === "atlas")!;
  it("scorecard statuses for Halden", () => {
    const card = objectiveScorecard(ctx, [halden], simulate(ctx, [halden]));
    const st = Object.fromEntries(card.map((c) => [c.id, c.st]));
    expect(st).toMatchObject({ o1: "Not addressed", o2: "Addressed", o3: "Improved", o4: "Addressed", o7: "Partly addressed", o6: "Met" });
  });
  it("metric objective is Insufficient data when an input is unknown", () => {
    const w2 = { ...ws, group: { ...ws.group, rec: null } };
    const c2 = buildCtx(w2);
    const card = objectiveScorecard(c2, [halden], simulate(c2, [halden]));
    expect(card.find((c) => c.id === "o3")!.st).toBe("Insufficient data");
  });
  it("ladder marks overlap and does not double count", () => {
    const rows = ladderOf(ctx, [ws.targets.find((t) => t.id === "lyra")!]);
    expect(rows.find((r) => r.id === "cloud")!.status).toBe("Overlap · not double-counted");
  });
  it("max acceptable EV formula", () => {
    const a = { mult: 8, normE: 4, evFixed: null, cs: 0.8, rs: 1, margin: 40, integ: 1.5, fee: 3, years: 2 };
    const r = stressTest(a, 15, { syn: 100, attr: 0, norm: 0, integ: 0, val: 0 }, 14)!;
    expect(r.contrib).toBeCloseTo(5.2, 9);
    expect(r.ramp).toBeCloseTo(0.6, 9);
    expect(r.maxEV).toBeCloseTo((5.2 / 0.14 - 1.5 - 0.6) / 1.03, 9);
    expect(stressTest({ ...a, normE: null, mult: null }, 15, { syn: 100, attr: 0, norm: 0, integ: 0, val: 0 }, 14)).toBeNull();
  });
  it("synergy ramp-up: (N − 1) / 2 years of run-rate synergies; none when immediate", () => {
    expect(rampShortfall(2, 1)).toBe(0);
    expect(rampShortfall(2, 2)).toBe(1);
    expect(rampShortfall(2, 3)).toBe(2);
    expect(rampShortfall(2, 4)).toBe(3);
    const a = { mult: 8, normE: 4, evFixed: null, cs: 0.8, rs: 1, margin: 40, integ: 1.5, fee: 3, years: 1 };
    const fast = stressTest(a, 15, { syn: 100, attr: 0, norm: 0, integ: 0, val: 0 }, 14)!;
    const slow = stressTest({ ...a, years: 4 }, 15, { syn: 100, attr: 0, norm: 0, integ: 0, val: 0 }, 14)!;
    expect(fast.ramp).toBe(0);
    expect(slow.yld!).toBeLessThan(fast.yld!);
    expect(slow.maxEV).toBeLessThan(fast.maxEV);
  });
  it("attrition uses the policy's contribution margin", () => {
    const a = { mult: 8, normE: 4, evFixed: null, cs: 0, rs: 0, margin: 40, integ: 0, fee: 3, years: 1 };
    const st = { syn: 100, attr: 10, norm: 0, integ: 0, val: 0 };
    expect(stressTest(a, 20, st, 14)!.lostE).toBeCloseTo(0.9, 9); // default 45%
    expect(stressTest(a, 20, st, 14, 30)!.lostE).toBeCloseTo(0.6, 9);
  });
  it("signal thresholds follow the group's decision rules", () => {
    const st = (yld: number) => ({ yld } as never);
    const strict = { proceedGap: 60, conditionalGap: 40, nearMiss: 90, attrMargin: 45 };
    expect(indicativeSignal(st(0.15), 0.5, 14, 0, []).signal).toBe("Proceed");
    expect(indicativeSignal(st(0.15), 0.5, 14, 0, [], strict).signal).toBe("Proceed subject to conditions");
    expect(indicativeSignal(st(0.12), 0.1, 14, 0, []).signal).toBe("Defer"); // 12% ≥ 80% of 14%
    expect(indicativeSignal(st(0.12), 0.1, 14, 0, [], strict).signal).toBe("Reject"); // 12% < 90% of 14%
  });
  it("signal thresholds", () => {
    const st = (yld: number) => ({ yld } as never);
    expect(indicativeSignal(st(0.15), 0.5, 14, 0, []).signal).toBe("Proceed");
    expect(indicativeSignal(st(0.15), 0.3, 14, 0, []).signal).toBe("Proceed subject to conditions");
    expect(indicativeSignal(st(0.15), 0.1, 14, 0, []).signal).toBe("Defer");
    expect(indicativeSignal(st(0.12), 0.1, 14, 0, []).signal).toBe("Defer");
    expect(indicativeSignal(st(0.05), 0.5, 14, 0, []).signal).toBe("Defer");
    expect(indicativeSignal(st(0.05), 0.1, 14, 0, []).signal).toBe("Reject");
    expect(indicativeSignal(null, 0.9, 14, 0, ["enterprise value"]).signal).toBe("Insufficient data");
    expect(indicativeSignal(st(0.15), 0.5, 14, 2, []).why).toContain("Based partly on 2 estimated figure(s)");
  });
});

describe("CSV import", () => {
  const caps = demoWorkspace().caps;
  const fields = importFields(caps);
  it("template round-trips through auto-mapping", () => {
    const rows = parseCSV(templateCSV(caps));
    const map = autoMap(rows[0], fields);
    expect(Object.keys(map).length).toBe(rows[0].length);
  });
  it("parses currency text, marks estimates, validates rows", () => {
    const csv = 'company,revenue,ebitda,recurring,ev,status,cybersecurity\n"Acme, Ltd","£8.5m",2.1,0.82,"1,200",Weird,4\nNoName,abc,,,,,\n,5,,,,,';
    const rows = parseCSV(csv);
    const built = buildImport(rows.slice(1), autoMap(rows[0], fields), fields);
    const [a, b, c] = built;
    expect(a.errs).toEqual([]);
    expect(a.tg.name).toBe("Acme, Ltd");
    expect(a.tg.fin.rev).toEqual({ v: 8.5, s: "e" });
    expect(a.tg.fin.rec.v).toBe(82);
    expect(a.tg.fin.ev.v).toBe(1200);
    expect(a.tg.caps.cyber).toBe(4);
    expect(a.tg.status).toBe("Screening");
    expect(a.tg.source).toBe("CSV import");
    expect(a.warns.join()).toContain("not recognised");
    expect(b.errs.join()).toContain("not a number");
    expect(c.errs).toContain("Company name is required");
  });
});

describe("per-target stress", () => {
  it("a target with no stress case uses the base case", () => {
    expect(targetStress(emptyWorkspace(), "anything")).toEqual({ stress: { syn: 100, attr: 0, norm: 0, integ: 0, val: 0 }, scen: "base" });
  });
  it("stressing one target never changes another target's signal", () => {
    const ws = demoWorkspace();
    const ctx = buildCtx(ws);
    const signal = (w: Workspace, id: string) => {
      const t = w.targets.find((x) => x.id === id)!;
      const st = stressTest(assumptionsFor(t, w), t.fin.rev.v, targetStress(w, id).stress, w.hurdle);
      return indicativeSignal(st, closure([t], ctx.caps, ctx.disc), w.hurdle, estimateCount(t), missingFor(t)).signal;
    };
    const before = signal(ws, "nova");
    const stressed: Workspace = { ...ws, stressBy: { atlas: { stress: { syn: 50, attr: 8, norm: -10, integ: 50, val: 10 }, scen: "down" } } };
    expect(signal(stressed, "atlas")).toBe("Defer");
    expect(signal(stressed, "nova")).toBe(before);
  });
});

describe("persistence schema and migration", () => {
  it("accepts the demo workspace unchanged", () => {
    expect(parseWorkspace(demoWorkspace())).toEqual(demoWorkspace());
  });
  it("rejects data that isn't a v2 workspace", () => {
    expect(parseWorkspace({ v: 1 })).toBeNull();
    expect(parseWorkspace("nope")).toBeNull();
  });
  it("migrates older data: basis, impAuto, baseline and the Project Atlas rename", () => {
    const old = demoWorkspace() as unknown as Record<string, unknown> & { caps: Record<string, unknown>[]; targets: Record<string, unknown>[] };
    delete old.baseline;
    old.caps = old.caps.map(({ id, name, cur, des, imp }) => ({ id, name, cur, des, imp }));
    old.targets = old.targets.map((t) => (t.id === "atlas" ? { ...t, codename: "Project Atlas" } : t));
    const ws = parseWorkspace(old)!;
    expect(ws.baseline).toMatchObject({ locked: true, at: "2 December 2026" });
    expect(ws.caps.every((c) => c.impAuto)).toBe(true);
    expect(ws.caps.find((c) => c.id === "cyber")!.basis).toBe("evidence");
    expect(ws.targets.find((t) => t.id === "atlas")!.codename).toBe("Project Halden");
    expect(simulate(buildCtx(ws), [ws.targets[0]]).close).toBeCloseTo(simulate(buildCtx(demoWorkspace()), [demoWorkspace().targets[0]]).close!, 9);
  });
  it("migrates the old shared stress case to per-target stress and defaults the currency to GBP", () => {
    const old = demoWorkspace() as unknown as Record<string, unknown> & { group: Record<string, unknown> };
    delete old.stressBy;
    delete old.group.currency;
    old.stress = { syn: 50, attr: 8, norm: -10, integ: 50, val: 10 };
    old.scen = "down";
    const ws = parseWorkspace(old)!;
    expect(ws.stressBy).toEqual({});
    expect(ws.group.currency).toBe("GBP");
    expect("stress" in ws).toBe(false);
  });
  it("an exported workspace imports unchanged; older files get the default decision rules", () => {
    const ws = demoWorkspace();
    expect(parseWorkspace(JSON.parse(JSON.stringify(ws)))).toEqual(ws);
    const old = demoWorkspace() as unknown as Record<string, unknown>;
    delete old.rules;
    expect(parseWorkspace(old)!.rules).toEqual({ proceedGap: 45, conditionalGap: 25, nearMiss: 80, attrMargin: 45 });
  });
});
