"use client";
import { useState } from "react";
import { gapOf } from "@/lib/calc/capability";
import { div, m1, numOrNull, parseNum, pc, pc0, uid, unit } from "@/lib/calc/format";
import { mix, recurringMix } from "@/lib/calc/simulate";
import { CURRENCIES, OBJ_KINDS, PAL, PRIORITY_CYCLE, SECPAL } from "@/lib/model/constants";
import type { Category, Currency, Objective, ObjKind, Workspace } from "@/lib/model/types";
import { isLocked, useActions, useCtx, useTab } from "@/lib/hooks/useApp";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { BaselineChip, LockedNote } from "@/components/ui/Baseline";
import { TabBar } from "@/components/ui/TabBar";
import { cx, Field, Kpi, Legend, Meter, Note, Panel, PRIORITY_STYLE, StackedBar } from "@/components/ui/primitives";

type CatKey = "segs" | "geos" | "secs";
const PANELS: { key: CatKey; title: string; pal: string[] }[] = [
  { key: "segs", title: "Revenue by segment", pal: PAL },
  { key: "geos", title: "Revenue by geography", pal: PAL },
  { key: "secs", title: "Customer sector exposure", pal: SECPAL },
];

export const ProfileScreen = () => {
  const [tab] = useTab("profile");
  return (
    <>
      <TabBar screen="profile" label="Group profile views" right={<BaselineChip />} />
      {tab === "overview" && <Overview />}
      {tab === "edit" && <EditGroup />}
      {tab === "objectives" && <Objectives />}
    </>
  );
};

const objDetail = (o: Objective, ws: Workspace, capName: (id: string) => string | undefined) => {
  const kind = o.kind || "caps";
  if (kind === "caps") {
    const nm = (o.caps || []).map(capName).filter(Boolean);
    return nm.length ? "Capability gap: " + nm.join(", ") : "No capability linked yet";
  }
  const t = o.target == null ? "—" : o.target;
  if (kind === "segMax") {
    const sg = ws.segs.find((x) => x.id === o.seg);
    return (sg ? sg.name : "Segment") + " share at most " + t + "%";
  }
  return OBJ_KINDS.find((k) => k.v === kind)!.l + " " + t + "%";
};

const Overview = () => {
  const ctx = useCtx();
  const ws = ctx.ws;
  const set = useUI((s) => s.set);
  const { rev, ebitda, rec, budget } = ctx.g;
  const home = ws.geos.find((x) => x.id === ws.group.home);
  const recObj = ws.objs.find((o) => o.kind === "rec");
  const recRows = recurringMix(ctx, []);
  return (
    <div className="space-y-4">
      {(rev == null || ebitda == null) && (
        <Note>Group revenue and EBITDA aren&apos;t set yet. Add them in the Edit group tab so pro forma figures can be calculated.</Note>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Kpi label="Revenue" value={m1(rev)} note="Last full year" />
        <Kpi label="EBITDA" value={m1(ebitda)} note={pc(div(ebitda, rev)) + " margin"} />
        <Kpi label="Recurring revenue" value={rec == null ? "—" : pc(rec / 100)} note={recObj ? "Target " + recObj.target + "%" : "No target set"} />
        <Kpi label="Home market" value={<span className="font-sans">{home ? home.name : "—"}</span>} note={home && rev ? pc0((+home.v || 0) / rev) + " of revenue" : ""} />
        <Kpi label="Acquisition budget" value={m1(budget)} note="Total investment envelope" tone="teal" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Capability map" note="Click a capability to see how its score is built">
          {!ctx.caps.length ? (
            <p className="text-muted">No capabilities defined yet. Add them in Strategic Gap Analysis › Manage capabilities.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
              {ctx.caps.map((c) => {
                const v = c.cur,
                  gp = gapOf(c),
                  dark = v >= 3;
                const bg = v >= 4 ? "#0B1A2C" : v >= 3 ? "#1E3A5F" : v >= 2 ? "#E6EBF1" : "#F6F7F9";
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => set({ capP: { id: c.id, tid: null } })}
                    className="rounded border p-3 text-left transition hover:brightness-110"
                    style={{ background: bg, borderColor: dark ? bg : "#E3E7ED", color: dark ? "#fff" : "#17212F" }}
                    aria-label={`${c.name}: score ${v.toFixed(1)}, desired ${c.des.toFixed(1)}`}
                  >
                    <div className="text-[12.5px] font-medium leading-tight">{c.name}</div>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="num text-[18px]">{v.toFixed(1)}</span>
                      <span className={cx("num text-[11px]", dark ? "text-[#A9B6C6]" : "text-muted")}>/ desired {c.des.toFixed(1)}</span>
                    </div>
                    <div className="mt-1.5">
                      <Meter v={v} dark={dark} />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[10.5px]">
                      <span style={{ color: gp > 0 ? (dark ? "#F4C79A" : "#8A4B0F") : dark ? "#7FD1C3" : "#0F766E" }} className="font-semibold">
                        {gp > 0 ? "Gap " + gp.toFixed(1) : v >= 4 ? "Core strength" : "At desired level"}
                      </span>
                      <span className={dark ? "text-[#A9B6C6]" : "text-muted"}>{c.ev.basis === "evidence" ? "Evidence-based" : "Judgement-led"}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Panel>
        <Panel title="Strategic objectives" note={ws.objs.length + " objectives"}>
          {!ws.objs.length ? (
            <p className="text-muted">No objectives yet. Add them in the Objectives tab.</p>
          ) : (
            <ol className="space-y-2.5">
              {ws.objs.map((o, i) => (
                <li key={o.id} className="flex items-start gap-3">
                  <span className="num w-4 pt-0.5 text-[11px] text-muted">{i + 1}</span>
                  <div className="flex-1">
                    <div className="font-medium">{o.text || "Untitled objective"}</div>
                    <div className="text-[11.5px] text-muted">{objDetail(o, ws, (id) => ctx.caps.find((c) => c.id === id)?.name)}</div>
                  </div>
                  <span className={cx("chip", PRIORITY_STYLE[o.pr])}>{o.pr}</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PANELS.map((p) => {
          const rows = mix(ws[p.key], rev, [], p.pal);
          return (
            <Panel key={p.key} title={p.title} note={m1(ws[p.key].reduce((x, y) => x + (+y.v || 0), 0))}>
              {!ws[p.key].length ? (
                <p className="text-muted">Nothing entered yet.</p>
              ) : (
                <>
                  <StackedBar rows={rows} />
                  <Legend rows={rows} />
                </>
              )}
            </Panel>
          );
        })}
        <Panel title="Recurring vs non-recurring" note={recObj ? "Target " + recObj.target + "%" : ""}>
          {!recRows.length ? (
            <p className="text-muted">Needs revenue and recurring %.</p>
          ) : (
            <>
              <StackedBar rows={recRows} />
              <Legend rows={recRows} />
            </>
          )}
        </Panel>
      </div>
    </div>
  );
};

const NumInput = ({ value, onChange, label, suffix }: { value: number | null; onChange: (v: number | null) => void; label: string; suffix?: string }) => (
  <Field label={label}>
    <div className="flex items-center gap-1.5">
      <input type="number" inputMode="decimal" className="input num" value={value ?? ""} onChange={(e) => onChange(numOrNull(e.target.value))} />
      {suffix && <span className="text-[11.5px] text-muted">{suffix}</span>}
    </div>
  </Field>
);

const EditGroup = () => {
  const ctx = useCtx();
  const ws = ctx.ws;
  const G = ws.group;
  const a = useActions();
  const { rev, ebitda } = ctx.g;
  const home = ws.geos.find((x) => x.id === G.home);
  return (
    <div className="space-y-4">
      <Panel title="Acquiring group">
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Group name">
            <input className="input" value={G.name} onChange={(e) => a.group({ name: e.target.value })} />
          </Field>
          <NumInput label={`Revenue (${unit()})`} value={G.rev} onChange={(v) => a.group({ rev: v })} suffix={unit()} />
          <NumInput label={`EBITDA (${unit()})`} value={G.ebitda} onChange={(v) => a.group({ ebitda: v })} suffix={pc(div(ebitda, rev)) + " margin"} />
          <NumInput label="Recurring revenue (%)" value={G.rec} onChange={(v) => a.group({ rec: v == null ? null : Math.max(0, Math.min(100, v)) })} suffix="%" />
          <Field label="Home market" hint={home && rev ? pc0((+home.v || 0) / rev) + " of revenue" : "Choose from your geographies"}>
            <select className="input" value={G.home || ""} onChange={(e) => a.group({ home: e.target.value || null })}>
              <option value="">Select home market</option>
              {ws.geos.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </Field>
          <NumInput label={`Acquisition budget (${unit()})`} value={G.budget} onChange={(v) => a.group({ budget: v })} suffix={unit()} />
          <Field label="Reporting currency" hint="Every figure in this workspace uses it. Convert target figures before entering them.">
            <select className="input" value={G.currency || "GBP"} onChange={(e) => a.group({ currency: e.target.value as Currency })}>
              {CURRENCIES.map((c) => (
                <option key={c.v} value={c.v}>
                  {c.l}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {ebitda != null && rev != null && ebitda > rev && <Note className="mt-3">EBITDA is higher than revenue. Check the figures.</Note>}
      </Panel>
      <div className="grid gap-4 lg:grid-cols-3">
        {PANELS.map((p) => (
          <CategoryEditor key={p.key} k={p.key} title={p.title} pal={p.pal} />
        ))}
      </div>
    </div>
  );
};

const CategoryEditor = ({ k, title, pal }: { k: CatKey; title: string; pal: string[] }) => {
  const ws = useWorkspace((s) => s.ws);
  const remove = useWorkspace((s) => s.remove);
  const notify = useWorkspace((s) => s.notify);
  const { update } = useActions();
  const [paste, setPaste] = useState<string | null>(null);
  const defs = ws[k];
  const rev = ws.group.rev;
  const alloc = defs.reduce((s, d) => s + (+d.v || 0), 0);
  const warn =
    k === "secs" || rev == null || Math.abs(alloc - rev) < 0.05
      ? ""
      : alloc < rev
        ? m1(rev - alloc) + " of revenue unallocated"
        : "Allocated " + m1(alloc) + " exceeds revenue of " + m1(rev);
  const setRow = (id: string, p: Partial<Category>) => update((w) => ({ ...w, [k]: w[k].map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  const noun = k === "segs" ? "segment" : k === "geos" ? "market" : "sector";

  const applyPaste = () => {
    const parsed = (paste || "")
      .split(/\r?\n/)
      .map((l) => l.split(/\t|,(?=[^,]*$)/))
      .filter((x) => x.length >= 2 && x[0].trim())
      .map((x) => ({ name: x[0].trim(), v: parseNum(x[x.length - 1]).v }))
      .filter((x): x is { name: string; v: number } => x.v != null && x.v >= 0);
    if (!parsed.length) {
      notify(`Nothing to paste: expected rows of name and ${unit()} value`);
      return;
    }
    update((w) => {
      const list = w[k].slice();
      parsed.forEach((pr) => {
        const i = list.findIndex((z) => z.name.toLowerCase() === pr.name.toLowerCase());
        if (i >= 0) list[i] = { ...list[i], v: pr.v };
        else list.push({ id: uid(), name: pr.name, v: pr.v });
      });
      return { ...w, [k]: list };
    });
    setPaste(null);
    notify("Pasted " + parsed.length + " row(s) into " + title.toLowerCase());
  };

  return (
    <Panel
      title={title}
      note={`Editing · ${unit()} · total ` + m1(alloc)}
      actions={
        <button type="button" className="btn btn-sm" onClick={() => setPaste(paste == null ? "" : null)} aria-expanded={paste != null}>
          Paste from Excel
        </button>
      }
    >
      {paste != null && (
        <div className="mb-3 rounded border border-line bg-surface p-3">
          <label className="block text-[11.5px] text-muted" htmlFor={`paste-${k}`}>
            Paste two columns: name and {unit()}. Matching names are updated; new ones are added.
          </label>
          <textarea id={`paste-${k}`} className="input num mt-1.5" rows={4} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={"Managed IT services\t30\nCloud infrastructure\t14"} />
          <div className="mt-2 flex gap-2">
            <button type="button" className="btn btn-sm btn-primary" onClick={applyPaste}>
              Apply
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setPaste(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
      <ul className="space-y-1.5">
        {defs.map((d, i) => (
          <li key={d.id} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: pal[i % pal.length] }} />
            <input className="input flex-1" aria-label={`${noun} name`} value={d.name} onChange={(e) => setRow(d.id, { name: e.target.value })} />
            <input
              type="number"
              min={0}
              className="input num w-20"
              aria-label={`${d.name} ${unit()}`}
              value={d.v ?? ""}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setRow(d.id, { v: isNaN(v) ? 0 : Math.max(0, v) });
              }}
            />
            <button
              type="button"
              className="btn btn-sm"
              aria-label={`Remove ${d.name}`}
              onClick={() => {
                const used = ws.targets.filter((t) => +(t[k]?.[d.id] || 0) > 0).length;
                remove("Removed “" + d.name + "”" + (used ? " · " + used + " target amount(s) now unallocated" : ""), (w) => ({
                  ...w,
                  [k]: w[k].filter((x) => x.id !== d.id),
                  group: k === "geos" && w.group.home === d.id ? { ...w.group, home: null } : w.group,
                }));
              }}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      {!defs.length && <p className="text-muted">Nothing entered yet.</p>}
      <button type="button" className="btn btn-sm mt-3" onClick={() => update((w) => ({ ...w, [k]: w[k].concat([{ id: uid(), name: "New " + noun, v: 0 }]) }))}>
        + Add {noun}
      </button>
      {warn && <Note className="mt-3">{warn}</Note>}
    </Panel>
  );
};

const Objectives = () => {
  const ctx = useCtx();
  const ws = ctx.ws;
  const locked = isLocked(ws);
  const remove = useWorkspace((s) => s.remove);
  const { update } = useActions();
  const updO = (id: string, p: Partial<Objective> | ((o: Objective) => Partial<Objective>)) =>
    update((w) => ({ ...w, objs: w.objs.map((x) => (x.id === id ? { ...x, ...(typeof p === "function" ? p(x) : p) } : x)) }));
  return (
    <div>
      {locked && <LockedNote what="objectives" />}
      <Panel
        title="Strategic objectives"
        note="Capability objectives set importance automatically: High = 5, Medium = 3, Low = 1"
        actions={
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={locked}
            onClick={() => update((w) => ({ ...w, objs: w.objs.concat([{ id: uid(), text: "", pr: "Medium", kind: "caps", caps: [] }]) }))}
          >
            + Add objective
          </button>
        }
      >
        {!ws.objs.length && <p className="text-muted">No objectives yet.</p>}
        <ol className="space-y-3">
          {ws.objs.map((o, i) => {
            const kind = o.kind || "caps";
            return (
              <li key={o.id} className="rounded border border-line p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="num w-5 text-[11px] text-muted">{i + 1}</span>
                  <input
                    className="input min-w-[240px] flex-1"
                    aria-label="Objective text"
                    placeholder="Describe the objective"
                    value={o.text}
                    disabled={locked}
                    onChange={(e) => updO(o.id, { text: e.target.value })}
                  />
                  <select className="input !w-auto" aria-label="Objective type" value={kind} disabled={locked} onChange={(e) => updO(o.id, { kind: e.target.value as ObjKind })}>
                    {OBJ_KINDS.map((k) => (
                      <option key={k.v} value={k.v}>
                        {k.l}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={cx("chip border", PRIORITY_STYLE[o.pr])}
                    disabled={locked}
                    onClick={() => updO(o.id, (x) => ({ pr: PRIORITY_CYCLE[x.pr] || "High" }))}
                    aria-label={`Priority ${o.pr}. Click to change`}
                  >
                    {o.pr}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={locked}
                    aria-label="Delete objective"
                    onClick={() => remove("Deleted objective", (w) => ({ ...w, objs: w.objs.filter((x) => x.id !== o.id) }))}
                  >
                    Delete
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 pl-7">
                  {kind === "caps" ? (
                    <>
                      {ctx.caps
                        .filter((c) => (o.caps || []).includes(c.id))
                        .map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            disabled={locked}
                            className="chip border-slate bg-slate text-white"
                            onClick={() => updO(o.id, (x) => ({ caps: (x.caps || []).filter((y) => y !== c.id) }))}
                            aria-label={`Unlink ${c.name}`}
                          >
                            {c.name} ×
                          </button>
                        ))}
                      {ctx.caps.length ? (
                        <select
                          className="input !h-6 !w-auto !text-[11.5px]"
                          aria-label="Link capability"
                          value=""
                          disabled={locked}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (v) updO(o.id, (x) => ({ caps: (x.caps || []).concat([v]) }));
                          }}
                        >
                          <option value="">{(o.caps || []).length ? "+ Link another" : "+ Link capability"}</option>
                          {ctx.caps
                            .filter((c) => !(o.caps || []).includes(c.id))
                            .map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                        </select>
                      ) : (
                        <span className="text-[11.5px] text-muted">Define capabilities first</span>
                      )}
                    </>
                  ) : (
                    <>
                      {kind === "segMax" && (
                        <select className="input !h-7 !w-auto" aria-label="Segment" value={o.seg || ""} disabled={locked} onChange={(e) => updO(o.id, { seg: e.target.value })}>
                          <option value="">Choose segment</option>
                          {ws.segs.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      )}
                      <label className="flex items-center gap-1.5 text-[12px] text-muted">
                        Target
                        <input
                          type="number"
                          className="input num !h-7 w-20"
                          value={o.target ?? ""}
                          disabled={locked}
                          onChange={(e) => updO(o.id, { target: numOrNull(e.target.value) })}
                        />
                        %
                      </label>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </Panel>
    </div>
  );
};
