"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { gapOf } from "@/lib/calc/capability";
import { m1 } from "@/lib/calc/format";
import { displayName, evOf, assumptionsFor, targetEV } from "@/lib/calc/target";
import { demoWorkspace } from "@/lib/data/demo";
import { emptyWorkspace, blankTarget } from "@/lib/model/factory";
import { parseWorkspace } from "@/lib/model/schema";
import { useUI } from "@/lib/store/ui";
import { startPersistence, useWorkspace } from "@/lib/store/workspace";
import { SCREENS, useCtx, useGo, useSelection, type Screen } from "@/lib/hooks/useApp";
import { cx } from "@/components/ui/primitives";
import { Confirm } from "./Confirm";
import { GlobalDialogs } from "@/components/dialogs/GlobalDialogs";

const useScreen = (): Screen => {
  const p = usePathname() || "/profile";
  const id = p.split("/")[1] as Screen;
  return SCREENS.some((s) => s.id === id) ? id : "profile";
};

const Logo = () => (
  <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
    <rect x="0.5" y="0.5" width="25" height="25" rx="4" fill="#16283E" stroke="#2A3F58" />
    <path d="M6 19 L13 6 L20 19" fill="none" stroke="#7FD1C3" strokeWidth="1.8" />
    <path d="M9 14.5 H17" stroke="#C2793A" strokeWidth="1.8" />
  </svg>
);

const Sidebar = () => {
  const screen = useScreen();
  const ws = useWorkspace((s) => s.ws);
  const set = useUI((s) => s.set);
  const G = ws.group;
  const hasDemo = ws.mode === "demo" || ws.targets.some((t) => t.demo);
  return (
    <aside className="sticky top-0 flex h-screen w-[236px] shrink-0 flex-col overflow-y-auto bg-navy text-[#A9B6C6] max-md:w-[200px]" aria-label="Workspaces">
      <div className="flex items-start gap-2.5 px-4 pt-5 pb-5">
        <Logo />
        <div>
          <div className="text-[14px] font-semibold text-white">Acquisition Atlas</div>
          <div className="mt-0.5 text-[11px] leading-snug text-[#7E8FA3]">See how acquisitions change your business</div>
        </div>
      </div>
      <nav>
        <ul>
          {SCREENS.map((s, i) => {
            const on = s.id === screen;
            return (
              <li key={s.id}>
                <Link
                  href={`/${s.id}`}
                  aria-current={on ? "page" : undefined}
                  className={cx("flex items-center gap-3 border-l-[3px] px-4 py-2.5 text-[12.5px]", on ? "border-teal-2 bg-navy-2 text-white" : "border-transparent hover:text-white")}
                >
                  <span className={cx("num text-[11px]", on ? "text-[#7FD1C3]" : "text-[#5E7189]")}>0{i + 1}</span>
                  {s.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="px-4 pt-4">
        <button type="button" onClick={() => set({ about: true })} className="w-full rounded border border-[#2A3F58] px-3 py-2 text-left text-[12px] text-[#C9D3DE] hover:border-[#5E7189] hover:text-white">
          How Atlas fits your team →
        </button>
      </div>
      <div className="mt-auto border-t border-[#1F3249] px-4 py-4">
        <div className="label !text-[#5E7189]">Acquirer</div>
        <div className="mt-1 text-[12.5px] font-medium text-white">{G.name || "Your acquiring group"}</div>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[11.5px]">
          <dt>Revenue</dt>
          <dd className="num text-right text-[#DCE3EB]">{m1(G.rev)}</dd>
          <dt>EBITDA</dt>
          <dd className="num text-right text-[#DCE3EB]">{m1(G.ebitda)}</dd>
          <dt>Budget</dt>
          <dd className="num text-right text-[#DCE3EB]">{m1(G.budget)}</dd>
        </dl>
        {hasDemo && <p className="mt-3 text-[10.5px] leading-snug text-[#7E8FA3]">Demo data is fictional. Companies, figures and people are illustrative only.</p>}
      </div>
    </aside>
  );
};

const WorkspaceMenu = () => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const ws = useWorkspace((s) => s.ws);
  const notify = useWorkspace((s) => s.notify);
  const storageOk = useWorkspace((s) => s.storageOk);
  const replace = useWorkspace((s) => s.replace);
  const { ask, set } = useUI();
  const go = useGo();
  const demo = ws.mode === "demo";

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", h);
    document.addEventListener("keydown", k);
    return () => {
      document.removeEventListener("mousedown", h);
      document.removeEventListener("keydown", k);
    };
  }, [open]);

  const loadDemo = () => {
    setOpen(false);
    ask({
      title: demo ? "Reset demo data?" : "Load demo data?",
      body: demo
        ? "This restores the original fictional Meridian dataset and removes any changes, added targets and saved scenarios in this workspace."
        : `This replaces your current workspace (group, capabilities, ${ws.targets.length} targets and saved scenarios) with the fictional Meridian demo dataset. It can't be undone.`,
      ok: demo ? "Reset demo data" : "Replace with demo data",
      fn: () => {
        replace(demoWorkspace(), "Demo dataset loaded");
        set({ sel: "atlas", cmp: null, compare: false, activeScen: null });
        go("profile");
      },
    });
  };
  const clear = () => {
    setOpen(false);
    ask({
      title: "Clear workspace and start from scratch?",
      body: `This removes the acquiring group, capabilities, objectives, all ${ws.targets.length} targets and saved scenarios. You can load the demo dataset again at any time.`,
      ok: "Clear workspace",
      fn: () => {
        replace(emptyWorkspace(), "Workspace cleared");
        set({ sel: null, cmp: null, compare: false, activeScen: null, quickStart: true });
        go("profile");
      },
    });
  };

  /** Download the whole workspace as JSON: a backup, or a file to hand to a colleague. */
  const exportWs = () => {
    setOpen(false);
    const slug = (ws.group.name || "workspace").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const blob = new Blob([JSON.stringify(ws, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-atlas-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Workspace exported");
  };
  /** Load a workspace file. It goes through the same Zod validation and migration as saved data. */
  const importWs = (fl: File | undefined) => {
    if (!fl) return;
    if (fl.size > 10_000_000) return notify("That file is over 10 MB, so it isn't an Atlas workspace.");
    const rd = new FileReader();
    rd.onload = () => {
      let next = null;
      try {
        next = parseWorkspace(JSON.parse(String(rd.result || "")));
      } catch {
        next = null;
      }
      if (!next) return notify("That file isn't a valid Atlas workspace. Nothing was changed.");
      const w = next;
      ask({
        title: "Import “" + (w.group.name || "Untitled group") + "”?",
        body: `This replaces your current workspace with the file's ${w.targets.length} targets, ${w.caps.length} capabilities and ${w.scenarios.length} saved scenarios. You can undo straight after.`,
        ok: "Replace with imported workspace",
        fn: () => {
          replace(w, "Imported “" + (w.group.name || "workspace") + "”", true);
          set({ sel: w.targets[0]?.id ?? null, cmp: null, compare: false, activeScen: null });
          go("profile");
        },
      });
    };
    rd.onerror = () => notify("Couldn't read that file.");
    rd.readAsText(fl);
  };

  const item = "block w-full px-4 py-2 text-left text-[12.5px] hover:bg-surface disabled:opacity-45 disabled:hover:bg-transparent";
  return (
    <div className="relative" ref={ref}>
      <button type="button" className="btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        Workspace
        <span className={cx("chip !py-0", demo ? "border-[#F0D9BF] bg-amber-tint text-[#8A5A1E]" : "border-[#CFE8E2] bg-tint-3 text-teal-dk")}>{demo ? "Demo dataset" : "Your workspace"}</span>
        <span aria-hidden>▾</span>
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        aria-hidden
        onChange={(e) => {
          importWs(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {open && (
        <div role="menu" className="absolute top-9 right-0 z-30 w-[320px] rounded border border-line bg-white py-1 shadow-lg">
          <div className="px-4 py-2 text-[11.5px] text-muted">
            {ws.targets.length} targets · {ws.caps.length} capabilities · {ws.scenarios.length} saved scenarios
          </div>
          <button
            role="menuitem"
            type="button"
            className={item}
            onClick={() => {
              setOpen(false);
              set({ quickStart: true });
            }}
          >
            Start a new group · Quick start
          </button>
          <button role="menuitem" type="button" className={item} disabled={demo} onClick={loadDemo}>
            Load demo data
          </button>
          <button role="menuitem" type="button" className={item} disabled={!demo} onClick={loadDemo}>
            Reset demo data
          </button>
          <div className="my-1 border-t border-line" />
          <button role="menuitem" type="button" className={item} onClick={exportWs}>
            Export workspace (.json)
          </button>
          <button
            role="menuitem"
            type="button"
            className={item}
            onClick={() => {
              setOpen(false);
              fileRef.current?.click();
            }}
          >
            Import workspace…
          </button>
          <div className="my-1 border-t border-line" />
          <button role="menuitem" type="button" className={cx(item, "text-amber-dk")} onClick={clear}>
            Clear workspace and start from scratch
          </button>
          <p className={cx("border-t border-line px-4 pt-2 pb-1.5 text-[11px] leading-snug", storageOk ? "text-teal-dk" : "text-amber-dk")}>
            {storageOk
              ? "Saved automatically in this browser. Data stays on this device and isn't shared with anyone."
              : "This browser can't store data, so changes are lost when you refresh. Allow site storage to keep your work."}
          </p>
        </div>
      )}
    </div>
  );
};

const TopBar = () => {
  const screen = useScreen();
  const ws = useWorkspace((s) => s.ws);
  const { t } = useSelection();
  const i = SCREENS.findIndex((s) => s.id === screen);
  const ev = t ? (targetEV(t) == null ? "EV unknown" : m1(evOf(assumptionsFor(t, ws))) + " EV") : "";
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-6 py-3">
      <div>
        <div className="text-[11.5px] text-muted">
          {ws.group.name || "Your acquiring group"} / Workspace {i + 1} of 5
        </div>
        <h1 className="text-[17px] font-semibold">{SCREENS[i].label}</h1>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded border border-line px-3 py-1.5 text-[12px]">
          <span className="label">Active target</span>
          <span className="font-medium">{t ? displayName(t) : "No target selected"}</span>
          {t && <span className="num text-muted">{ev}</span>}
        </div>
        <WorkspaceMenu />
      </div>
    </header>
  );
};

const SetupStrip = () => {
  const ws = useWorkspace((s) => s.ws);
  const ctx = useCtx();
  const { set, hideSetup } = useUI();
  const go = useGo();
  if (hideSetup) return null;
  const G = ctx.g;
  const segA = ws.segs.reduce((x, y) => x + (+y.v || 0), 0);
  const geoA = ws.geos.reduce((x, y) => x + (+y.v || 0), 0);
  const hasGap = ctx.caps.some((c) => gapOf(c) > 0);
  const steps = [
    { l: "Group financials", ok: G.rev != null && G.ebitda != null && G.budget != null, go: () => go("profile", "edit"), hint: "Enter revenue, EBITDA and budget" },
    { l: "Revenue breakdown", opt: true, ok: segA > 0 && geoA > 0 && !!ws.group.home, go: () => go("profile", "edit"), hint: "Add segments and markets, and choose a home market" },
    { l: "Capabilities", ok: ctx.caps.length > 0 && hasGap, go: () => go("gaps", "manage"), hint: "Define capabilities with a desired level above today" },
    { l: "Objectives", opt: true, ok: ws.objs.length > 0, go: () => go("profile", "objectives"), hint: "Add at least one strategic objective" },
    {
      l: "First target",
      ok: ws.targets.length > 0,
      go: () => {
        go("targets");
        set({ quick: blankTarget() });
      },
      hint: "Quick-add your first acquisition target",
    },
  ];
  const first = steps.find((x) => !x.ok && !x.opt) || steps.find((x) => !x.ok);
  if (!first) return null;
  const ready = G.rev != null && G.ebitda != null && hasGap;
  const empty = G.rev == null && !ctx.caps.length;
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line bg-[#FAFBFC] px-6 py-2" role="region" aria-label="Setup progress">
      <span className="label mr-1">Setup</span>
      {steps.map((s) => {
        const nx = s === first;
        return (
          <button
            key={s.l}
            type="button"
            onClick={s.go}
            className={cx(
              "chip !rounded border !px-2.5 !py-1",
              s.ok ? "border-[#CFE8E2] bg-tint-3 text-teal-dk" : nx ? "border-navy bg-navy font-semibold text-white" : "border-line-2 bg-white text-muted",
            )}
          >
            <span aria-hidden>{s.ok ? "✓" : nx ? "→" : "○"}</span>
            {s.l}
            {s.opt && !s.ok ? " (optional)" : ""}
          </button>
        );
      })}
      <span className="text-[11.5px] text-muted">{(first.opt ? "Optional: " : "Next: ") + first.hint}</span>
      {ready && <span className="chip bg-tint-3 text-teal-dk">✓ Ready to simulate</span>}
      <span className="ml-auto flex items-center gap-2">
        {empty && (
          <button type="button" className="btn btn-sm btn-teal" onClick={() => set({ quickStart: true })}>
            Quick start · 3 minutes
          </button>
        )}
        <button type="button" className="btn btn-sm" onClick={() => set({ hideSetup: true })} aria-label="Dismiss setup strip">
          Hide
        </button>
      </span>
    </div>
  );
};

const Toast = () => {
  const toast = useWorkspace((s) => s.toast);
  const undo = useWorkspace((s) => s.undo);
  const restore = useWorkspace((s) => s.restore);
  const dismiss = useWorkspace((s) => s.dismiss);
  if (!toast) return null;
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-3 bg-[#0B4F4A] px-6 py-2 text-[12.5px] text-white">
      <span className="flex-1">{toast}</span>
      {undo && (
        <button type="button" className="rounded border border-[#3E8F86] px-2.5 py-0.5 font-medium hover:bg-[#0F766E]" onClick={restore}>
          Undo
        </button>
      )}
      <button type="button" className="text-[#BFE5DE] hover:text-white" onClick={dismiss} aria-label="Dismiss notification">
        ✕
      </button>
    </div>
  );
};

export const Shell = ({ children }: { children: ReactNode }) => {
  const hydrated = useWorkspace((s) => s.hydrated);
  useEffect(() => {
    startPersistence().then(() => useUI.persist.rehydrate());
  }, []);
  if (!hydrated)
    return (
      <div className="flex h-screen items-center justify-center text-muted" aria-busy="true">
        Loading workspace…
      </div>
    );
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <SetupStrip />
        <Toast />
        <main className="min-w-0 flex-1 px-6 py-5">{children}</main>
      </div>
      <GlobalDialogs />
      <Confirm />
    </div>
  );
};
