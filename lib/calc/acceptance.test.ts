import { describe, expect, it } from "vitest";
import { demoWorkspace } from "@/lib/data/demo";
import { PRESETS } from "@/lib/model/constants";
import type { Target } from "@/lib/model/types";
import { indicativeSignal, stressTest } from "./assessment";
import { capEvidence, closure, gapOf } from "./capability";
import { m1, pc, pc0, xx } from "./format";
import { buildCtx, simulate } from "./simulate";
import { assumptionsFor, estimateCount, missingFor, targetEV, tv } from "./target";

const ws = demoWorkspace();
const ctx = buildCtx(ws);
const T = (id: string) => ws.targets.find((t) => t.id === id) as Target;
const sim = (...ids: string[]) => simulate(ctx, ids.map(T));
const signalFor = (id: string, stress = PRESETS.base) => {
  const t = T(id);
  const a = assumptionsFor(t, ws);
  const st = stressTest(a, tv(t, "rev"), stress, ws.hurdle);
  return indicativeSignal(st, closure([t], ctx.caps, ctx.disc), ws.hurdle, estimateCount(t), missingFor(t)).signal;
};
const stressFor = (id: string, key: keyof typeof PRESETS) => {
  const t = T(id);
  return stressTest(assumptionsFor(t, ws), tv(t, "rev"), PRESETS[key], ws.hurdle)!;
};

describe("Acceptance checks (demo-data.json)", () => {
  it("weighted gap total is 46.5 with the expected per-capability weights", () => {
    expect(ctx.totW).toBeCloseTo(46.5, 6);
    const w = Object.fromEntries(ctx.caps.map((c) => [c.id, c.imp * gapOf(c)]));
    expect(w).toMatchObject({ cyber: 12.5, software: 12.5, europe: 12.5, data: 4.5, ai: 4.5, msp: 0, cloud: 0 });
  });

  it("cybersecurity score breakdown: £2.0m → 1.50; margin 18% vs 35% → 1.71; anchor 1.56 → 1.5", () => {
    const c = ws.caps.find((x) => x.id === "cyber")!;
    const e = capEvidence(c, ws);
    expect(e.rev).toBe(2);
    expect(e.rs.toFixed(2)).toBe("1.50");
    expect(e.ms!.toFixed(2)).toBe("1.71");
    expect(e.anchor.toFixed(2)).toBe("1.56");
    expect(e.score).toBe(1.5);
  });

  it("Project Halden closes 57% of the weighted gap", () => {
    expect(pc0(sim("atlas").close)).toBe("57%");
  });

  it("Halden pro forma", () => {
    const r = sim("atlas");
    expect(m1(r.revPF)).toBe("£65.0m");
    expect(pc(r.mPF)).toBe("21.5%");
    expect(pc(r.recPct)).toBe("66.9%");
    expect(pc(r.intl)).toBe("23.1%");
  });

  it("Halden valuation", () => {
    const r = sim("atlas");
    expect(m1(r.evK)).toBe("£32.0m");
    expect(m1(r.equity)).toBe("£30.0m");
    expect(m1(r.inv)).toBe("£34.5m");
    expect(xx(r.head)).toBe("8.0x");
    expect(xx(r.synAdj)).toBe("6.2x");
    expect(pc(r.yld)).toBe("14.8%"); // 5.2 ÷ (34.5 + 0.6 synergy ramp-up)
    expect(pc0(r.budUse)).toBe("69%");
  });

  it("Halden stress cases", () => {
    const d = stressFor("atlas", "down"),
      b = stressFor("atlas", "base"),
      u = stressFor("atlas", "up");
    expect([pc(d.yld), m1(d.maxEV)]).toEqual(["9.4%", "£22.9m"]);
    expect([pc(b.yld), m1(b.maxEV)]).toEqual(["14.8%", "£34.0m"]);
    expect([pc(u.yld), m1(u.maxEV)]).toEqual(["16.2%", "£35.6m"]);
  });

  it("Halden signal: Base → Proceed, Downside → Defer", () => {
    expect(signalFor("atlas")).toBe("Proceed");
    expect(signalFor("atlas", PRESETS.down)).toBe("Defer");
  });

  it("Nova", () => {
    const r = sim("nova");
    expect(pc0(r.close)).toBe("27%");
    expect(pc(r.recPct)).toBe("62.8%");
    expect(m1(r.evK)).toBe("£18.0m");
    expect(m1(r.equity)).toBe("£19.0m");
    expect(pc(r.yld)).toBe("16.5%");
    expect(pc0(r.budUse)).toBe("39%");
    expect(signalFor("nova")).toBe("Proceed subject to conditions");
  });

  it("Orion", () => {
    const r = sim("orion");
    expect(pc0(r.close)).toBe("35%");
    expect(pc(r.recPct)).toBe("60.5%");
    expect(pc(r.yld)).toBe("16.0%");
    expect(r.equity).toBeNull();
  });

  it("Sirius", () => {
    const r = sim("sirius");
    expect(pc0(r.close)).toBe("54%");
    expect(xx(r.head)).toBe("26.7x");
    expect(pc(r.yld)).toBe("7.9%");
    expect(signalFor("sirius")).toBe("Defer");
  });

  it("Tucana: EV unknown → valuation outputs '—', Insufficient data, not plotted", () => {
    const t = T("tucana");
    const r = sim("tucana");
    expect(targetEV(t)).toBeNull();
    expect(m1(r.evK)).toBe("—");
    expect(m1(r.inv)).toBe("—");
    expect(pc(r.yld)).toBe("—");
    expect(signalFor("tucana")).toBe("Insufficient data");
    const plotted = ws.targets.filter((x) => targetEV(x) != null && closure([x], ctx.caps, ctx.disc) != null).map((x) => x.id);
    expect(plotted).not.toContain("tucana");
  });

  it("Halden + Nova together", () => {
    const r = sim("atlas", "nova");
    expect(pc0(r.close)).toBe("84%");
    expect(m1(r.inv)).toBe("£53.8m");
    expect(m1(ctx.g.budget)).toBe("£50.0m");
    expect(pc0(r.budUse)).toBe("108%");
    expect(pc(r.recPct)).toBe("68.4%");
  });
});
