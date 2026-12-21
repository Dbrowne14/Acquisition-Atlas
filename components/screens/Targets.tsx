"use client";
import { afterOne, closedList, closure, gapOf, targetCap } from "@/lib/calc/capability";
import { div, fmtDate, m1, pc, pc0, uid, xx } from "@/lib/calc/format";
import { completeness, displayName, estimateCount, missingFor, normE, shortName, targetEV, targetMult, tv } from "@/lib/calc/target";
import { STATUSES, SUB_COLOURS, SUB_OTHER } from "@/lib/model/constants";
import { blankTarget } from "@/lib/model/factory";
import type { Target } from "@/lib/model/types";
import { useActions, useCtx, useGo, useSelection, useTab } from "@/lib/hooks/useApp";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { TabBar } from "@/components/ui/TabBar";
import { Bar, cx, cxColour, FigView, Note, Panel } from "@/components/ui/primitives";
import type { Ctx } from "@/lib/calc/simulate";

const SORTS = [
  { v: "gap", l: "Gap closed (high → low)" },
  { v: "ev", l: "Enterprise value (low → high)" },
  { v: "rev", l: "Revenue (high → low)" },
  { v: "name", l: "Name (A → Z)" },
  { v: "status", l: "Opportunity status" },
  { v: "data", l: "Data completeness" },
  { v: "recent", l: "Recently added" },
];

const srcOf = (x: Target) =>
  (x.source || "Manual entry") + (x.created > 1e12 ? " · added " + fmtDate(x.created) : "") + (x.updated ? " · updated " + fmtDate(x.updated) : "");

/** Filtering and sorting shared by the table and matrix. */
const useUniverse = (ctx: Ctx) => {
  const { filter, statusF, search, sort } = useUI();
  const caps = ctx.caps;
  const capFilters = caps.filter((c) => gapOf(c) > 0).slice(0, 6).map((c) => ({ id: c.id, label: c.name }));
  const FIL = [{ id: "all", label: "All" }, ...capFilters, { id: "rec", label: "Recurring ≥ 80%" }, { id: "inc", label: "Incomplete data" }];
  const match = (x: Target, f: string) => {
    if (f === "all") return true;
    if (f === "rec") return (tv(x, "rec") || 0) >= 80;
    if (f === "inc") return missingFor(x).length > 0;
    const c = caps.find((c) => c.id === f);
    return c ? closedList([x], c, ctx.disc) > 0 : true;
  };
  const q = (search || "").trim().toLowerCase();
  const passes = (x: Target) =>
    match(x, filter) &&
    (statusF === "all" || x.status === statusF) &&
    (!q || [x.codename, x.name, x.sub, x.hq, x.desc, x.presence].join(" ").toLowerCase().includes(q));
  const nl = (v: number | null, dir: number) => (v == null ? (dir > 0 ? 1e12 : -1e12) : v);
  const cl = (x: Target) => closure([x], caps, ctx.disc);
  const sorters: Record<string, (a: Target, b: Target) => number> = {
    gap: (a, b) => nl(cl(b), -1) - nl(cl(a), -1),
    ev: (a, b) => nl(targetEV(a), 1) - nl(targetEV(b), 1),
    rev: (a, b) => nl(tv(b, "rev"), -1) - nl(tv(a, "rev"), -1),
    name: (a, b) => displayName(a).localeCompare(displayName(b)),
    status: (a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status),
    data: (a, b) => completeness(b, caps) - completeness(a, caps),
    recent: (a, b) => (b.created || 0) - (a.created || 0),
  };
  const shown = ctx.ws.targets.filter(passes).sort(sorters[sort] || sorters.gap);
  const fLabel = FIL.find((x) => x.id === filter)?.label;
  const active = [filter !== "all" ? fLabel : null, statusF !== "all" ? statusF : null, q ? "“" + search.trim() + "”" : null].filter(Boolean) as string[];
  return { FIL, match, passes, shown, active };
};

export const TargetsScreen = () => {
  const [tab] = useTab("targets");
  const ctx = useCtx();
  const u = useUniverse(ctx);
  const ui = useUI();
  const ws = ctx.ws;
  const replace = useWorkspace((s) => s.replace);
  const set = ui.set;

  return (
    <>
      <TabBar screen="targets" label="Target views" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary" onClick={() => set({ quick: blankTarget() })}>
          + Add target
        </button>
        <input
          type="search"
          className="input !w-[240px]"
          placeholder="Search name, sector, location…"
          aria-label="Search targets"
          value={ui.search}
          onChange={(e) => set({ search: e.target.value })}
        />
        <button type="button" className="btn" aria-expanded={ui.moreOpen} onClick={() => set({ moreOpen: !ui.moreOpen })}>
          Filter, sort and import {ui.moreOpen ? "▴" : "▾"}
        </button>
        {u.active.length > 0 && (
          <span className="chip border-line-2 bg-white text-ink">
            Showing: {u.active.join(" · ")}
            <button type="button" className="ml-1 font-semibold text-teal" onClick={() => set({ filter: "all", statusF: "all", search: "" })}>
              Clear
            </button>
          </span>
        )}
        <span className="ml-auto text-[12px] text-muted">
          {u.shown.length} of {ws.targets.length} targets
        </span>
      </div>
      {ui.moreOpen && (
        <div className="panel mb-3 space-y-3 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <select className="input !w-auto" aria-label="Status filter" value={ui.statusF} onChange={(e) => set({ statusF: e.target.value })}>
              <option value="all">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select className="input !w-auto" aria-label="Sort" value={ui.sort} onChange={(e) => set({ sort: e.target.value })}>
              {SORTS.map((s) => (
                <option key={s.v} value={s.v}>
                  {s.l}
                </option>
              ))}
            </select>
            <button type="button" className="btn" onClick={() => set({ wizard: { mode: "add", step: 0, draft: blankTarget(), err: "" } })}>
              Full target form
            </button>
            <button type="button" className="btn" onClick={() => set({ csv: true })}>
              Import targets
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Gap filters">
            {u.FIL.map((f) => {
              const on = ui.filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set({ filter: f.id })}
                  className={cx("chip border", on ? "border-navy bg-navy text-white" : "border-line-2 bg-white text-ink")}
                >
                  {f.label} <span className="num opacity-70">{ws.targets.filter((x) => u.match(x, f.id)).length}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!ws.targets.length ? (
        <Panel>
          <div className="py-6 text-center">
            <p className="font-medium">No targets yet</p>
            <p className="mt-1 text-muted">Quick-add a target in under a minute, import a CSV, or load the demo dataset.</p>
            <div className="mt-3 flex justify-center gap-2">
              <button type="button" className="btn btn-primary" onClick={() => set({ quick: blankTarget() })}>
                + Add target
              </button>
              <button type="button" className="btn" onClick={() => set({ csv: true })}>
                Import targets
              </button>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  ui.ask({
                    title: "Load demo data?",
                    body: "This replaces your current workspace with the fictional Meridian demo dataset. It can't be undone.",
                    ok: "Replace with demo data",
                    fn: () => {
                      import("@/lib/data/demo").then((m) => {
                        replace(m.demoWorkspace(), "Demo dataset loaded");
                        set({ sel: "atlas" });
                      });
                    },
                  })
                }
              >
                Load demo data
              </button>
            </div>
          </div>
        </Panel>
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
          {tab === "table" ? <UniverseTable ctx={ctx} shown={u.shown} /> : <Matrix ctx={ctx} passes={u.passes} />}
          <ProfilePanel ctx={ctx} />
        </div>
      )}
    </>
  );
};

const UniverseTable = ({ ctx, shown }: { ctx: Ctx; shown: Target[] }) => {
  const set = useUI((s) => s.set);
  const { t } = useSelection();
  const a = useActions();
  if (!shown.length)
    return (
      <Panel>
        <p className="text-muted">
          No targets match these filters.{" "}
          <button type="button" className="btn-link" onClick={() => set({ filter: "all", statusF: "all", search: "" })}>
            Clear filters
          </button>
        </p>
      </Panel>
    );
  return (
    <div className="panel overflow-x-auto">
      <table className="tbl min-w-[860px]">
        <thead>
          <tr>
            <th>Target</th>
            <th>Status</th>
            <th className="text-right">Revenue</th>
            <th className="text-right">EBITDA · margin</th>
            <th className="text-right">Recurring</th>
            <th className="text-right">EV · multiple</th>
            <th className="w-[110px]">Gap closed</th>
            <th className="text-right">Data</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((x) => {
            const cl = closure([x], ctx.caps, ctx.disc);
            const ad = ctx.caps.filter((c) => closedList([x], c, ctx.disc) > 0).map((c) => c.name);
            const ne = normE(x),
              rv = tv(x, "rev"),
              ev = targetEV(x),
              m = targetMult(x);
            const cp = completeness(x, ctx.caps);
            const miss = missingFor(x);
            const on = t?.id === x.id;
            return (
              <tr key={x.id} className={cx("cursor-pointer", on ? "bg-tint-2" : "hover:bg-[#FAFBFC]")} onClick={() => set({ sel: x.id })} aria-selected={on}>
                <td className="max-w-[300px]">
                  <button type="button" className="text-left font-semibold hover:underline" onClick={() => set({ sel: x.id })}>
                    {displayName(x)}
                  </button>
                  {x.codename && <span className="ml-1.5 text-[11.5px] text-muted">{x.name}</span>}
                  <div className="text-[11.5px] text-muted">
                    {x.sub || "—"} · {x.hq || "Location unknown"} · {x.source || "Manual entry"}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-teal">{ad.length ? "Addresses: " + ad.join(", ") : ctx.caps.length ? "Adds scale only" : "No capabilities defined"}</div>
                </td>
                <td onClick={(e) => e.stopPropagation()}>
                  <select
                    className="input !h-7 !w-auto !text-[11.5px]"
                    aria-label={`Status of ${displayName(x)}`}
                    value={x.status}
                    onChange={(e) => a.target(x.id, (y) => ({ ...y, status: e.target.value }))}
                  >
                    {STATUSES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </td>
                <td className="text-right">
                  <FigView f={x.fin.rev} fmt={m1} />
                </td>
                <td className="text-right">
                  <FigView f={tv(x, "ebitdaN") != null ? x.fin.ebitdaN : x.fin.ebitdaR} fmt={m1} />
                  {tv(x, "ebitdaN") == null && tv(x, "ebitdaR") != null && <span className="text-[10.5px] text-muted"> · reported</span>}
                  <div className="num text-[11px] text-muted">{div(ne, rv) == null ? "" : pc0(div(ne, rv)) + " margin"}</div>
                </td>
                <td className="text-right">
                  <FigView f={x.fin.rec} fmt={(v) => Math.round(v) + "%"} />
                </td>
                <td className="text-right">
                  {x.valBasis === "mult" ? (
                    ev == null ? (
                      <span className="unknown">Unknown</span>
                    ) : (
                      <span className="num">
                        {m1(ev)}
                        <span className="ml-1 text-[9.5px] text-muted">derived</span>
                      </span>
                    )
                  ) : (
                    <FigView f={x.fin.ev} fmt={m1} />
                  )}
                  <div className="num text-[11px] text-muted">{m == null ? "" : xx(m) + " EBITDA"}</div>
                </td>
                <td>
                  <div className="num text-[12px]">{cl == null ? "—" : pc0(cl)}</div>
                  <Bar pct={cl == null ? 0 : cl * 100} />
                </td>
                <td className="text-right">
                  <span
                    className="num font-medium"
                    style={{ color: cp >= 0.8 ? "#0F766E" : cp >= 0.5 ? "#3E5C7C" : "#8A4B0F" }}
                    title={miss.length ? "Missing: " + miss.join(", ") : "Core figures complete"}
                  >
                    {Math.round(cp * 100)}%
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const Matrix = ({ ctx, passes }: { ctx: Ctx; passes: (x: Target) => boolean }) => {
  const set = useUI((s) => s.set);
  const { t } = useSelection();
  const T = ctx.ws.targets;
  const cl = (x: Target) => closure([x], ctx.caps, ctx.disc);
  const evs = T.map(targetEV).filter((v): v is number => v != null);
  const evMax = Math.max(10, Math.ceil(((evs.length ? Math.max(...evs) : 30) * 1.15) / 5) * 5);
  const cls = T.map(cl).filter((v): v is number => v != null);
  const clMax = Math.max(0.4, Math.ceil((cls.length ? Math.max(...cls) : 0.6) * 1.15 * 10) / 10);
  const plotted = T.filter((x) => targetEV(x) != null && cl(x) != null);
  const unplotted = T.filter((x) => targetEV(x) == null || cl(x) == null).map(displayName);
  const legend = [...Object.entries(SUB_COLOURS), ["Other", SUB_OTHER]];
  return (
    <Panel title="Opportunity matrix" note="Enterprise value against weighted strategic gap closed. Bubble size shows revenue.">
      <div className="flex gap-2">
        <div className="flex w-5 items-center">
          <span className="label -rotate-90 whitespace-nowrap">Weighted gap closed →</span>
        </div>
        <div className="flex-1">
          <div className="relative h-[420px] border-b border-l border-line-2" role="img" aria-label="Opportunity matrix">
            <div className="absolute top-0 left-0 h-1/2 w-1/2 bg-tint" />
            {[
              ["Priority · high contribution, accessible price", "top-2 left-2 text-teal-dk"],
              ["Strategic but costly", "top-2 right-2 text-right text-muted"],
              ["Opportunistic tuck-ins", "bottom-2 left-2 text-muted"],
              ["Low priority", "bottom-2 right-2 text-right text-muted"],
            ].map(([l, c]) => (
              <span key={l} className={cx("label absolute !text-[10px]", c)}>
                {l}
              </span>
            ))}
            <div className="absolute top-0 left-1/2 h-full border-l border-dashed border-line-2" />
            <div className="absolute top-1/2 left-0 w-full border-t border-dashed border-line-2" />
            {[
              { l: pc0(clMax), y: "0%" },
              { l: pc0(clMax / 2), y: "50%" },
            ].map((tk) => (
              <span key={tk.y} className="num absolute -left-1 -translate-x-full -translate-y-1/2 text-[10px] text-muted" style={{ top: tk.y }}>
                {tk.l}
              </span>
            ))}
            {[0.25, 0.5, 0.75].map((f) => (
              <span key={f} className="num absolute -bottom-5 -translate-x-1/2 text-[10px] text-muted" style={{ left: `${f * 100}%` }}>
                {m1(Math.round(evMax * f))}
              </span>
            ))}
            {plotted.map((x) => {
              const c = cl(x) as number;
              const ev = targetEV(x) as number;
              const rv = tv(x, "rev");
              const s = rv == null ? 14 : Math.min(40, 12 + rv * 1.1);
              const px = Math.min(97, Math.max(2, (ev / evMax) * 100));
              const py = Math.min(97, Math.max(2, (c / clMax) * 100));
              const on = t?.id === x.id;
              return (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => set({ sel: x.id })}
                  aria-label={`${displayName(x)}: EV ${m1(ev)}, gap closed ${pc0(c)}`}
                  className="absolute"
                  style={{ left: `${px}%`, bottom: `${py}%`, opacity: passes(x) ? 1 : 0.22, transform: "translate(-50%, 50%)" }}
                >
                  <span
                    className="block rounded-full"
                    style={{ width: s, height: s, background: SUB_COLOURS[x.sub] || SUB_OTHER, border: `2px solid ${on ? "#0B1A2C" : "#FFFFFF"}`, opacity: 0.9 }}
                  />
                  <span
                    className="absolute top-1/2 -translate-y-1/2 text-[11px] whitespace-nowrap"
                    style={{ left: px > 80 ? undefined : s / 2 + 6 + s / 2, right: px > 80 ? s + 6 : undefined, fontWeight: on ? 700 : 500 }}
                  >
                    {shortName(x)} <span className="num text-muted">{pc0(c)}</span>
                    {estimateCount(x) ? <span className="est">est.</span> : null}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="label mt-7 text-center">Enterprise value →</div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-muted">
        {legend.map(([n, c]) => (
          <span key={n} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
            {n}
          </span>
        ))}
      </div>
      {unplotted.length > 0 && <p className="mt-3 text-[12px] text-muted">Not plotted (valuation or capability data missing): {unplotted.join(", ")}</p>}
    </Panel>
  );
};

const ProfilePanel = ({ ctx }: { ctx: Ctx }) => {
  const { t, tc } = useSelection();
  const ws = ctx.ws;
  const set = useUI((s) => s.set);
  const remove = useWorkspace((s) => s.remove);
  const notify = useWorkspace((s) => s.notify);
  const a = useActions();
  const go = useGo();
  if (!t) return <Panel title="Target profile">{<p className="text-muted">Select a target.</p>}</Panel>;
  const cl = closure([t], ctx.caps, ctx.disc);
  const miss = missingFor(t);
  const ne = normE(t);
  const pinned = (ws.pins || []).includes(t.id);
  const est = estimateCount(t);
  const ev = targetEV(t);

  const dup = () => {
    const c: Target = JSON.parse(JSON.stringify(t));
    c.id = uid();
    c.demo = false;
    c.created = Date.now();
    c.source = "Copy of " + displayName(t);
    c.updated = null;
    if (c.codename) c.codename += " (copy)";
    else c.name = (c.name || "Untitled target") + " (copy)";
    a.update((w) => ({ ...w, targets: w.targets.concat([c]), assump: { ...w.assump, ...(w.assump[t.id] ? { [c.id]: { ...w.assump[t.id] } } : {}) } }));
    set({ sel: c.id });
    notify("Duplicated as " + displayName(c));
  };
  const del = () => {
    const id = t.id;
    remove(displayName(t) + " deleted", (w) => {
      const as = { ...w.assump },
        rc = { ...w.rec },
        nt = { ...w.notes };
      delete as[id];
      delete rc[id];
      delete nt[id];
      return { ...w, targets: w.targets.filter((y) => y.id !== id), scenarios: w.scenarios.filter((s) => s.tid !== id), assump: as, rec: rc, notes: nt, pins: (w.pins || []).filter((p) => p !== id) };
    });
    const u = useUI.getState();
    set({ sel: u.sel === id ? null : u.sel, cmp: u.cmp === id ? null : u.cmp });
  };
  const pin = () =>
    a.update((w) => {
      const p = (w.pins || []).slice();
      const k = p.indexOf(t.id);
      if (k >= 0) p.splice(k, 1);
      else {
        p.push(t.id);
        if (p.length > 4) p.shift();
      }
      return { ...w, pins: p };
    });
  const edit = (step = 0) => set({ wizard: { mode: "edit", step, draft: JSON.parse(JSON.stringify(t)), err: "" } });

  const figs: { l: string; v: React.ReactNode }[] = [
    { l: "Revenue", v: <FigView f={t.fin.rev} fmt={m1} /> },
    { l: tv(t, "ebitdaN") != null ? "Normalised EBITDA" : "EBITDA (reported)", v: <FigView f={tv(t, "ebitdaN") != null ? t.fin.ebitdaN : t.fin.ebitdaR} fmt={m1} /> },
    { l: "EBITDA margin", v: <span className="num">{pc(div(ne, tv(t, "rev")))}</span> },
    { l: "Revenue growth", v: <FigView f={t.fin.growth} fmt={(v) => v + "%"} /> },
    { l: "Recurring revenue", v: <FigView f={t.fin.rec} fmt={(v) => v + "%"} /> },
    {
      l: "Enterprise value",
      v:
        t.valBasis === "mult" ? (
          ev == null ? (
            <span className="unknown">Unknown</span>
          ) : (
            <span className="num">
              {m1(ev)} <span className="text-[9.5px] text-muted">derived</span>
            </span>
          )
        ) : (
          <FigView f={t.fin.ev} fmt={m1} />
        ),
    },
    { l: "EV / EBITDA", v: t.valBasis === "mult" ? <FigView f={t.fin.mult} fmt={xx} /> : <span className="num">{xx(targetMult(t))}</span> },
    { l: "Net debt", v: <FigView f={t.fin.netDebt} fmt={m1} /> },
  ];
  const capRows = ctx.caps.filter((c) => targetCap(t, c) >= 1);
  const gaps = ctx.caps.filter((c) => closedList([t], c, ctx.disc) > 0);

  return (
    <section className="panel xl:sticky xl:top-4" aria-label="Target profile">
      <div className="border-b border-line p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold">{displayName(t)}</h2>
            <div className="text-[11.5px] text-muted">
              {t.codename ? t.name + " · " : ""}
              {t.sub || "—"} · {t.hq || "Location unknown"}
            </div>
          </div>
          <select className="input !h-7 !w-auto !text-[11.5px]" aria-label="Status" value={t.status} onChange={(e) => a.target(t.id, (y) => ({ ...y, status: e.target.value }))}>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-sm" onClick={() => edit(0)}>
            Edit
          </button>
          <button type="button" className="btn btn-sm" onClick={dup}>
            Duplicate
          </button>
          <button type="button" className="btn btn-sm" aria-pressed={pinned} onClick={pin}>
            {pinned ? "Unpin from simulator" : "Pin to simulator"}
          </button>
          <button type="button" className="btn btn-sm text-amber-dk" onClick={del}>
            Delete
          </button>
        </div>
        <div className="mt-3 text-[11.5px] text-muted">
          <span className="font-medium text-ink">{Math.round(completeness(t, ctx.caps) * 100)}% complete</span>
          {est ? <span className="text-amber-dk"> · {est} estimated figure(s)</span> : null}
          <div>Source: {srcOf(t)}</div>
        </div>
        {miss.length > 0 && (
          <Note className="mt-3">
            Missing for full simulation: {miss.join(", ")}. Unknown figures are excluded, never treated as zero.{" "}
            <button type="button" className="font-semibold underline" onClick={() => edit(1)}>
              Complete profile
            </button>
          </Note>
        )}
      </div>
      <div className="space-y-4 p-4">
        <p className="text-[12.5px] leading-relaxed">{t.desc || "No description yet."}</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-teal"
            onClick={() => {
              set({ sel: t.id, compare: false, activeScen: null });
              go("simulator");
            }}
          >
            Simulate acquisition
          </button>
          <button
            type="button"
            className="btn"
            disabled={!tc}
            onClick={() => {
              set({ compare: true, cmp: tc ? tc.id : null });
              go("simulator");
            }}
          >
            Compare with {tc ? displayName(tc) + " side by side" : "another target"}
          </button>
        </div>
        <div>
          <div className="label mb-1">Acquisition thesis</div>
          <p className="text-[12.5px] leading-relaxed text-muted">{t.thesis || "No acquisition thesis recorded yet. Add one in the target profile."}</p>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
          {figs.map((f) => (
            <div key={f.l}>
              <dt className="text-[11px] text-muted">{f.l}</dt>
              <dd className="text-[13px]">{f.v}</dd>
            </div>
          ))}
        </dl>
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <span className="label">Capability contribution</span>
            <span className="num text-[12px] text-teal">{cl == null ? "—" : pc0(cl)} of weighted gap</span>
          </div>
          {!capRows.length ? (
            <p className="text-[12px] text-muted">No capability scores yet.</p>
          ) : (
            <ul className="space-y-1.5">
              {capRows.map((c) => {
                const af = afterOne(t, c, ctx.disc);
                return (
                  <li key={c.id}>
                    <button type="button" className="grid w-full grid-cols-[120px_1fr_52px] items-center gap-2 text-left" onClick={() => set({ capP: { id: c.id, tid: t.id } })}>
                      <span className="truncate text-[12px] hover:underline">{c.name}</span>
                      <span className="relative h-2 rounded-sm bg-[#EEF1F4]">
                        <span className="absolute h-full rounded-l-sm bg-slate" style={{ width: `${(c.cur / 5) * 100}%` }} />
                        <span className="absolute h-full bg-teal" style={{ left: `${(c.cur / 5) * 100}%`, width: `${((af - c.cur) / 5) * 100}%` }} />
                        <span className="absolute -top-0.5 h-3 w-0.5 bg-amber" style={{ left: `${(Math.min(c.des, 4.96) / 5) * 100}%` }} />
                      </span>
                      <span className={cx("num text-right text-[11px]", af > c.cur ? "text-teal" : "text-[#7A8797]")}>{af > c.cur ? "+" + (af - c.cur).toFixed(1) : "overlap"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div>
          <div className="label mb-1">Gaps addressed</div>
          <p className="text-[12px]">{gaps.length ? gaps.map((c) => c.name + " +" + closedList([t], c, ctx.disc).toFixed(1)).join(" · ") : "None"}</p>
        </div>
        {t.ip && (
          <div>
            <div className="label mb-1">Proprietary technology and IP</div>
            <p className="text-[12px] text-muted">{t.ip}</p>
          </div>
        )}
        <div>
          <div className="label mb-1">Integration complexity</div>
          <p className="text-[12.5px] font-medium" style={{ color: cxColour(t.cx) }}>
            {t.cx || "Not assessed"}
          </p>
        </div>
        <div>
          <div className="label mb-1">Key risks</div>
          {(t.risks || []).length ? (
            <ul className="list-disc space-y-0.5 pl-4 text-[12px]">
              {t.risks.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          ) : (
            <p className="text-[12px] text-muted">No risks recorded yet.</p>
          )}
        </div>
      </div>
    </section>
  );
};
