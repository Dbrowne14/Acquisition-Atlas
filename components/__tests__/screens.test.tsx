import { describe, it, expect, vi, beforeEach } from "vitest";
let tab = "";
vi.mock("next/navigation", () => ({
  useSearchParams: () => ({ get: () => tab }),
  useRouter: () => ({ replace: () => {}, push: () => {} }),
  usePathname: () => "/simulator",
}));
vi.mock("@radix-ui/react-dialog", async (orig) => {
  const m: any = await orig();
  return { ...m, Portal: ({ children }: any) => children };
});
import { renderToString } from "react-dom/server";
import { ProfileScreen } from "@/components/screens/Profile";
import { GapsScreen } from "@/components/screens/Gaps";
import { TargetsScreen } from "@/components/screens/Targets";
import { SimulatorScreen } from "@/components/screens/Simulator";
import { AssessmentScreen } from "@/components/screens/Assessment";
import { GlobalDialogs } from "@/components/dialogs/GlobalDialogs";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { demoWorkspace } from "@/lib/data/demo";
import { blankTarget } from "@/lib/model/factory";

// Server rendering reads each store's initial state, so tests write patches there as well.
const put = <T extends object>(store: { setState: (p: Partial<T>) => void; getInitialState: () => T }, p: Partial<T>) => {
  store.setState(p);
  Object.assign(store.getInitialState(), p);
};
const ui = (p: Partial<ReturnType<typeof useUI.getState>>) => put(useUI, p);
const wsSet = (p: Partial<ReturnType<typeof useWorkspace.getState>>) => put(useWorkspace, p);

const strip = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const r = (C: any, t: string) => { tab = t; return strip(renderToString(<C />)); };

beforeEach(() => {
  wsSet({ ws: demoWorkspace() });
  ui({ sel: "atlas", cmp: "nova", compare: false, capP: null, quick: null, wizard: null, csv: false, quickStart: false, about: false, committee: false, assumOpen: false, moreOpen: true });
});

describe("screens render with demo data", () => {
  it("profile", () => { for (const t of ["overview", "edit", "objectives"]) expect(r(ProfileScreen, t).length).toBeGreaterThan(100); });
  it("gaps", () => {
    const h = r(GapsScreen, "gaps"); expect(h).toContain("46.5");
    r(GapsScreen, "heatmap"); r(GapsScreen, "manage");
  });
  it("targets", () => { const h = r(TargetsScreen, "table"); expect(h).toContain("57%"); const m = r(TargetsScreen, "matrix"); expect(m).toContain("Not plotted"); expect(m).toContain("Tucana"); });
  it("simulator Halden", () => {
    const o = r(SimulatorScreen, "overview");
    for (const x of ["57%", "£65.0m", "21.5%", "66.9%", "23.1%"]) expect(o, x).toContain(x);
    const f = r(SimulatorScreen, "financials");
    for (const x of ["£32.0m", "£30.0m", "£34.5m", "8.0x", "6.2x", "14.8%", "69%"]) expect(f, x).toContain(x);
    r(SimulatorScreen, "mix"); r(SimulatorScreen, "scenarios");
  });
  it("compare Halden + Nova", () => {
    ui({ compare: true });
    const h = r(SimulatorScreen, "overview");
    for (const x of ["84%", "£53.8m", "68.4%", "108%"]) expect(h, x).toContain(x);
  });
  it("assessment Halden", () => {
    const s = r(AssessmentScreen, "summary"); expect(s).toContain("Proceed");
    const st = r(AssessmentScreen, "stress");
    for (const x of ["9.4%", "£22.9m", "14.8%", "£34.0m", "16.2%", "£35.6m"]) expect(st, x).toContain(x);
    r(AssessmentScreen, "risks");
  });
  it("assessment Nova / Sirius / Tucana", () => {
    ui({ sel: "nova" }); expect(r(AssessmentScreen, "summary")).toContain("Proceed subject to conditions");
    ui({ sel: "sirius" }); expect(r(AssessmentScreen, "summary")).toContain("Defer");
    ui({ sel: "tucana" }); expect(r(AssessmentScreen, "summary")).toContain("Insufficient data");
  });
  it("dialogs", () => {
    ui({ capP: { id: "cyber", tid: "atlas" } });
    const sp = r(GlobalDialogs, ""); expect(sp).toContain("1.56"); expect(sp).toContain("1.71");
    ui({ capP: { id: "cyber", tid: null, edit: true } }); r(GlobalDialogs, "");
    ui({ capP: null, quick: blankTarget() }); expect(r(GlobalDialogs, "")).toContain("Quick add");
    for (let step = 0; step < 5; step++) { ui({ quick: null, wizard: { mode: "edit", step, draft: demoWorkspace().targets[0], err: "" } }); r(GlobalDialogs, ""); }
    ui({ wizard: null, csv: true }); expect(r(GlobalDialogs, "")).toContain("Download CSV template");
    ui({ csv: false, quickStart: true }); expect(r(GlobalDialogs, "")).toContain("Quick start");
    ui({ quickStart: false, about: true }); expect(r(GlobalDialogs, "")).toContain("deliberately");
    ui({ about: false, committee: true });
    const cm = r(AssessmentScreen, "summary");
    for (const x of ["Print / save as PDF", "walk-away price", "What must be true", "Downside case:", "Appendix"]) expect(cm, x).toContain(x);
    ui({ committee: false, assumOpen: true }); expect(r(SimulatorScreen, "overview")).toContain("Reset to profile");
  });
  it("empty workspace", async () => {
    const { emptyWorkspace } = await import("@/lib/model/factory");
    wsSet({ ws: emptyWorkspace() }); ui({ sel: null });
    for (const [C, t] of [[ProfileScreen, "overview"], [GapsScreen, "gaps"], [GapsScreen, "heatmap"], [TargetsScreen, "table"], [SimulatorScreen, "overview"], [AssessmentScreen, "summary"]] as const) r(C, t);
  });
});
