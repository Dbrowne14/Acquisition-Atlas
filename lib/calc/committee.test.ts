import { describe, expect, it } from "vitest";
import { demoWorkspace } from "@/lib/data/demo";
import { PRESETS } from "@/lib/model/constants";
import type { Target } from "@/lib/model/types";
import { objectiveScorecard, stressTest, type ObjCard } from "./assessment";
import { committeeHeadline, conditionList, whyList } from "./committee";
import { buildCtx, simulate } from "./simulate";
import { assumptionsFor, missingFor, tv } from "./target";

const ws = demoWorkspace();
const ctx = buildCtx(ws);
const T = (id: string) => ws.targets.find((t) => t.id === id) as Target;
const headlineFor = (id: string) => {
  const t = T(id);
  const a = assumptionsFor(t, ws);
  const st = (k: keyof typeof PRESETS) => stressTest(a, tv(t, "rev"), PRESETS[k], ws.hurdle);
  return committeeHeadline({ name: t.codename, base: st("base"), down: st("down"), hurdlePct: ws.hurdle, close: simulate(ctx, [t]).close, missing: missingFor(t) });
};

describe("committee headline", () => {
  it("Halden: clears the hurdle, but thin headroom and fails in the downside", () => {
    expect(headlineFor("atlas")).toBe(
      "Project Halden at £32.0m closes 57% of our strategic gap and clears the 14% hurdle (14.8% yield), but with only £2.0m of headroom below the £34.0m walk-away price. It misses the hurdle in the downside case (9.4%, worth £22.9m).",
    );
  });
  it("Sirius: misses the hurdle and is priced above the walk-away", () => {
    const h = headlineFor("sirius");
    expect(h).toContain("misses the 14% hurdle");
    expect(h).toContain("above the");
  });
  it("Tucana: no price view, and says what is missing", () => {
    expect(headlineFor("tucana")).toBe("Project Tucana: no price view yet. Needs enterprise value.");
  });
});

describe("committee lists", () => {
  const card = (text: string, tone: ObjCard["tone"]): ObjCard => ({ id: text, text, st: "Met", det: "", tone });
  it("why: delivered objectives first, then partly delivered, at most three", () => {
    expect(whyList([card("a", "bad"), card("b", "mid"), card("c", "good"), card("d", "good"), card("e", "good")])).toEqual(["c", "d", "e"]);
    expect(whyList([card("a", "mid"), card("b", "na")])).toEqual(["a"]);
  });
  it("conditions: splits numbered, semicolon and line lists and drops the 'Proceed subject to' prefix", () => {
    expect(conditionList("Proceed subject to: (1) QoE on R&D; (2) retain the CTO; (3) price below £34m.", [])).toEqual(["QoE on R&D", "Retain the CTO", "Price below £34m"]);
    expect(conditionList("1. one\n2. two", [])).toEqual(["One", "Two"]);
    expect(conditionList("", ["fallback a", "fallback b"])).toEqual(["fallback a", "fallback b"]);
  });
  it("Halden's page 1 lists", () => {
    const t = T("atlas");
    const why = whyList(objectiveScorecard(ctx, [t], simulate(ctx, [t])));
    expect(why).toHaveLength(3);
    expect(conditionList(ws.notes.atlas ?? t.notes, [])).toHaveLength(3);
  });
});
