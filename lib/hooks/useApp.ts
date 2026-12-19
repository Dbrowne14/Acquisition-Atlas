"use client";
import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { buildCtx, type Ctx } from "@/lib/calc/simulate";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import type { Target, Workspace } from "@/lib/model/types";

export type Screen = "profile" | "gaps" | "targets" | "simulator" | "assessment";

export const SCREENS: { id: Screen; label: string; tabs: [string, string][] }[] = [
  { id: "profile", label: "Group Profile", tabs: [["overview", "Overview"], ["edit", "Edit group"], ["objectives", "Objectives"]] },
  { id: "gaps", label: "Strategic Gap Analysis", tabs: [["gaps", "Gaps"], ["heatmap", "Heatmap"], ["manage", "Manage capabilities"]] },
  { id: "targets", label: "Target Universe", tabs: [["table", "Table"], ["matrix", "Opportunity matrix"]] },
  { id: "simulator", label: "Acquisition Simulator", tabs: [["overview", "Overview"], ["financials", "Financials"], ["mix", "Revenue mix"], ["scenarios", "Scenarios"]] },
  { id: "assessment", label: "Investment Assessment", tabs: [["summary", "Summary"], ["stress", "Stress test"], ["risks", "Risks and diligence"]] },
];

/** Memoised derived context for the current workspace. */
export const useCtx = (): Ctx => {
  const ws = useWorkspace((s) => s.ws);
  return useMemo(() => buildCtx(ws), [ws]);
};

/** The selected target (falls back to the first) and the comparison target. */
export const useSelection = (): { t: Target | null; tc: Target | null } => {
  const targets = useWorkspace((s) => s.ws.targets);
  const sel = useUI((s) => s.sel);
  const cmp = useUI((s) => s.cmp);
  const t = targets.find((x) => x.id === sel) || targets[0] || null;
  let tc = targets.find((x) => x.id === cmp) || null;
  if (!tc || (t && tc.id === t.id)) tc = targets.find((x) => t && x.id !== t.id) || null;
  return { t, tc };
};

/** Current tab, kept in the URL (?tab=…). */
export const useTab = (screen: Screen): [string, (id: string) => void] => {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tabs = SCREENS.find((s) => s.id === screen)!.tabs;
  const q = params.get("tab");
  const cur = tabs.some((t) => t[0] === q) ? (q as string) : tabs[0][0];
  const set = (id: string) => router.replace(`${pathname}?tab=${id}`, { scroll: false });
  return [cur, set];
};

/** Navigate to a workspace (and optionally a tab). */
export const useGo = () => {
  const router = useRouter();
  return (screen: Screen, tab?: string) => router.push(`/${screen}${tab ? `?tab=${tab}` : ""}`);
};

/** Immutable workspace update helpers. */
export const useActions = () => {
  const update = useWorkspace((s) => s.update);
  return {
    update,
    patch: (p: Partial<Workspace>) => update((w) => ({ ...w, ...p })),
    group: (p: Partial<Workspace["group"]>) => update((w) => ({ ...w, group: { ...w.group, ...p } })),
    target: (id: string, fn: (t: Target) => Target) =>
      update((w) => ({ ...w, targets: w.targets.map((t) => (t.id === id ? fn(t) : t)) })),
    cap: (id: string, fn: (c: Workspace["caps"][number]) => Partial<Workspace["caps"][number]>) =>
      update((w) => ({ ...w, caps: w.caps.map((c) => (c.id === id ? { ...c, ...fn(c) } : c)) })),
  };
};

export const isLocked = (ws: Workspace) => !!ws.baseline?.locked;
