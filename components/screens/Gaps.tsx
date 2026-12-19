"use client";
import { closedList, gapOf, importanceLabel, targetCap, type DerivedCap } from "@/lib/calc/capability";
import { m1, uid } from "@/lib/calc/format";
import { displayName, shortName, targetEV } from "@/lib/calc/target";
import { isLocked, useActions, useCtx, useGo, useSelection, useTab } from "@/lib/hooks/useApp";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { BaselineChip, LockedNote } from "@/components/ui/Baseline";
import { TabBar } from "@/components/ui/TabBar";
import { Bar, cx, Panel, Stepper } from "@/components/ui/primitives";

export const GapsScreen = () => {
  const [tab] = useTab("gaps");
  return (
    <>
      <TabBar screen="gaps" label="Gap analysis views" right={<BaselineChip />} />
      {tab === "gaps" && <GapsView />}
      {tab === "heatmap" && <Heatmap />}
      {tab === "manage" && <Manage />}
    </>
  );
};

const objFor = (c: DerivedCap, objs: ReturnType<typeof useCtx>["ws"]["objs"]) => {
  const o = objs.find((o) => (o.kind || "caps") === "caps" && (o.caps || []).includes(c.id));
  return o ? o.text : "No linked objective";
};

const useGapSel = () => {
  const ctx = useCtx();
  const gapSel = useUI((s) => s.gapSel);
  return ctx.caps.find((c) => c.id === gapSel) || ctx.caps.find((c) => gapOf(c) > 0) || ctx.caps[0] || null;
};

const GapsView = () => {
  const ctx = useCtx();
  const ws = ctx.ws;
  const set = useUI((s) => s.set);
  const go = useGo();
  const sel = useGapSel();
  const gaps = ctx.caps.filter((c) => gapOf(c) > 0);
  const addr = ws.targets.filter((x) => ctx.caps.some((c) => c.imp >= 3 && closedList([x], c, ctx.disc) > 0)).length;
  const ggp = sel ? gapOf(sel) : 0;
  const closing = sel
    ? ws.targets
        .map((x) => ({ x, cl: closedList([x], sel, ctx.disc) }))
        .filter((o) => o.cl > 0)
        .sort((p, q) => q.cl - p.cl || (targetEV(p.x) ?? 1e9) - (targetEV(q.x) ?? 1e9))
        .slice(0, 5)
    : [];

  const flow = [
    { n: "1", l: "Corporate strategy", v: ws.objs.length + " objectives", s: ws.objs.filter((o) => o.pr === "High").length + " high priority", go: () => go("profile", "objectives") },
    { n: "2", l: "Capability gaps", v: gaps.length + " gaps", s: "Weighted gap " + ctx.totW.toFixed(1) },
    { n: "3", l: "Acquisition opportunities", v: addr + " of " + ws.targets.length + " targets", s: "Close a gap of importance 3+", go: () => go("targets") },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-2 md:grid-cols-3">
        {flow.map((f, i) => {
          const inner = (
            <>
              <div className="label">
                {f.n} · {f.l}
              </div>
              <div className="num mt-1 text-[17px] font-medium">{f.v}</div>
              <div className="text-[11.5px] text-muted">{f.s}</div>
            </>
          );
          return (
            <div key={f.n} className="relative">
              {f.go ? (
                <button type="button" onClick={f.go} className="panel block w-full px-4 py-3 text-left hover:border-slate-3">
                  {inner}
                </button>
              ) : (
                <div className="panel border-[#F0D9BF]! bg-amber-tint! px-4 py-3">{inner}</div>
              )}
              {i < 2 && (
                <span className="absolute top-1/2 -right-2 z-10 hidden -translate-y-1/2 text-muted md:block" aria-hidden>
                  →
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Capability gaps" note="Weighted gap = gap × importance" bodyClass="p-0 overflow-x-auto">
          {!ctx.caps.length ? (
            <p className="p-4 text-muted">No capabilities yet. Add them in Manage capabilities.</p>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Capability</th>
                  <th>Current</th>
                  <th>Desired</th>
                  <th className="w-[160px]">Gap</th>
                  <th>Importance</th>
                  <th className="text-right">Weighted</th>
                </tr>
              </thead>
              <tbody>
                {ctx.caps.map((c) => {
                  const gp = gapOf(c);
                  const on = sel?.id === c.id;
                  return (
                    <tr key={c.id} className={cx("cursor-pointer", on ? "bg-tint-2" : "hover:bg-[#FAFBFC]")} onClick={() => set({ gapSel: c.id })} aria-selected={on}>
                      <td>
                        <div className="font-medium">{c.name}</div>
                        <div className="text-[11.5px] text-muted">{objFor(c, ws.objs)}</div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm num"
                          onClick={(e) => {
                            e.stopPropagation();
                            set({ capP: { id: c.id, tid: null }, gapSel: c.id });
                          }}
                          aria-label={`${c.name} score ${c.cur.toFixed(1)}: see how it is built`}
                        >
                          {c.cur.toFixed(1)}
                        </button>
                        <div className={cx("mt-1 text-[10.5px]", c.ev.basis === "evidence" ? "text-teal" : "text-[#8A5A1E]")}>
                          {c.ev.basis === "evidence" ? "Evidence-based" : "Judgement-led"}
                        </div>
                      </td>
                      <td className="num">{c.des.toFixed(1)}</td>
                      <td>
                        <div className="relative h-2 w-full rounded-sm bg-[#EEF1F4]">
                          <div className="absolute h-full rounded-l-sm bg-slate" style={{ width: `${(Math.min(c.cur, c.des) / 5) * 100}%` }} />
                          <div
                            className="absolute h-full border border-dashed border-amber bg-amber-tint"
                            style={{ left: `${(Math.min(c.cur, c.des) / 5) * 100}%`, width: `${(gp / 5) * 100}%` }}
                          />
                        </div>
                        <div className={cx("mt-1 text-[11px]", gp > 0 ? "text-amber-dk" : "text-muted")}>{gp > 0 ? "Gap " + gp.toFixed(1) + " pts" : "No gap"}</div>
                      </td>
                      <td>
                        <div className="num">
                          {c.imp} <span className="font-sans text-[11.5px]">{importanceLabel(c.imp)}</span>
                        </div>
                        <div className="text-[10.5px] text-muted">{c.impAuto ? (c.impSrc ? "from objective priority" : "default: no linked objective") : "set manually"}</div>
                      </td>
                      <td className="num text-right font-medium">{(gp * c.imp).toFixed(1)}</td>
                    </tr>
                  );
                })}
                <tr>
                  <td colSpan={5} className="text-right text-muted">
                    Total weighted gap
                  </td>
                  <td className="num text-right font-semibold">{ctx.totW.toFixed(1)}</td>
                </tr>
              </tbody>
            </table>
          )}
        </Panel>

        <Panel title="Selected gap">
          {!sel ? (
            <p className="text-muted">Select a capability.</p>
          ) : (
            <div>
              <div className="text-[14px] font-semibold">{sel.name}</div>
              <div className="num mt-0.5 text-[11.5px] text-muted">
                Current {sel.cur.toFixed(1)} → desired {sel.des.toFixed(1)} · gap {ggp.toFixed(1)} · importance {sel.imp}
              </div>
              <div className="mt-1 text-[12px] text-muted">{objFor(sel, ws.objs)}</div>
              <div className="label mt-4 mb-2">Targets that close it</div>
              {ggp === 0 ? (
                <p className="text-muted">No gap: the group is already at the desired level.</p>
              ) : !closing.length ? (
                <p className="text-muted">No target in the universe closes this gap yet.</p>
              ) : (
                <ul className="space-y-2.5">
                  {closing.map(({ x, cl }) => (
                    <li key={x.id} className="rounded border border-line p-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-medium">{displayName(x)}</span>
                        <span className="num text-[11.5px] text-muted">{m1(targetEV(x))}</span>
                      </div>
                      <div className="text-[11px] text-muted">{x.sub}</div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <Bar pct={ggp ? (cl / ggp) * 100 : 0} />
                        <span className="num shrink-0 text-[11px] text-teal">
                          closes {cl.toFixed(1)} of {ggp.toFixed(1)}
                        </span>
                      </div>
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            set({ sel: x.id });
                            go("targets");
                          }}
                        >
                          Profile
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-teal"
                          onClick={() => {
                            set({ sel: x.id, compare: false, activeScen: null });
                            go("simulator");
                          }}
                        >
                          Simulate
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {ggp > 0 && (
                <button
                  type="button"
                  className="btn-link mt-3 text-[12px]"
                  onClick={() => {
                    set({ filter: sel.id, statusF: "all", search: "" });
                    go("targets", "table");
                  }}
                >
                  Open Target Universe filtered to this gap →
                </button>
              )}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
};

const Heatmap = () => {
  const ctx = useCtx();
  const ws = ctx.ws;
  const set = useUI((s) => s.set);
  const go = useGo();
  const sel = useGapSel();
  const { t } = useSelection();
  const T = ws.targets.slice(0, 40);
  const grid = `170px repeat(${Math.max(1, T.length)}, minmax(58px, 1fr))`;
  if (!T.length || !ctx.caps.length) return <Panel title="Heatmap">{<p className="text-muted">Needs capabilities and at least one target.</p>}</Panel>;
  return (
    <Panel title="Capability heatmap" note="Cells show the share of each gap a target closes on its own" bodyClass="p-4 overflow-x-auto">
      <div role="grid" aria-label="Capabilities by targets" className="min-w-fit">
        <div role="row" className="grid gap-0.5" style={{ gridTemplateColumns: grid }}>
          <div role="columnheader" className="label self-end pb-1">
            Capability
          </div>
          {T.map((x) => (
            <button
              role="columnheader"
              key={x.id}
              type="button"
              className={cx("rounded px-1 pb-1 text-center text-[11px] leading-tight", t?.id === x.id && "bg-[#E6EBF1]")}
              onClick={() => {
                set({ sel: x.id });
                go("targets");
              }}
            >
              <div className="font-medium">{shortName(x)}</div>
              <div className="text-[10px] text-muted">{(x.sub || "").split(" ")[0]}</div>
            </button>
          ))}
        </div>
        {ctx.caps.map((c) => {
          const gp = gapOf(c);
          return (
            <div role="row" key={c.id} className="mt-0.5 grid gap-0.5" style={{ gridTemplateColumns: grid }}>
              <button
                role="rowheader"
                type="button"
                onClick={() => set({ gapSel: c.id })}
                className={cx("rounded px-2 py-1.5 text-left", sel?.id === c.id && "bg-tint-2")}
              >
                <div className={cx("text-[12px] font-medium", gp > 0 ? "text-ink" : "text-[#7A8797]")}>{c.name}</div>
                <div className="num text-[10.5px] text-muted">{gp > 0 ? "gap " + gp.toFixed(1) + " · w" + c.imp : "no gap"}</div>
              </button>
              {T.map((x) => {
                const cl = closedList([x], c, ctx.disc);
                const f = gp ? cl / gp : 0;
                const ov = gp === 0 && targetCap(x, c) >= 2.5 && c.cur >= 3;
                const bg = gp === 0 ? (ov ? "#EEF1F4" : "#FAFBFC") : f >= 0.999 ? "#0F766E" : f >= 0.5 ? "#6EC1B2" : f > 0 ? "#CDEAE4" : "#F4F6F8";
                const outline = sel?.id === c.id && t?.id === x.id;
                return (
                  <button
                    role="gridcell"
                    key={x.id}
                    type="button"
                    onClick={() => set({ gapSel: c.id, sel: x.id })}
                    aria-label={`${displayName(x)}, ${c.name}: closes ${cl.toFixed(1)} points`}
                    className="num flex items-center justify-center rounded-sm text-[11px]"
                    style={{ background: bg, color: f >= 0.5 ? "#fff" : gp === 0 ? "#7A8797" : "#17212F", outline: outline ? "2px solid #0B1A2C" : undefined, outlineOffset: -2 }}
                  >
                    {gp === 0 ? (ov ? "overlap" : "") : cl > 0 ? "+" + cl.toFixed(1) : "·"}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-muted">
        {[
          ["#0F766E", "Closes the full gap"],
          ["#6EC1B2", "Closes half or more"],
          ["#CDEAE4", "Partly closes"],
          ["#F4F6F8", "No contribution"],
          ["#EEF1F4", "Overlap: no gap, both strong"],
        ].map(([c, l]) => (
          <span key={l} className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border border-line" style={{ background: c }} />
            {l}
          </span>
        ))}
      </div>
    </Panel>
  );
};

const Manage = () => {
  const ctx = useCtx();
  const ws = ctx.ws;
  const locked = isLocked(ws);
  const set = useUI((s) => s.set);
  const notify = useWorkspace((s) => s.notify);
  const a = useActions();
  const addCap = () => {
    if (locked) {
      notify("Strategy baseline is locked. Unlock it to add capabilities.");
      return;
    }
    const id = uid();
    a.update((w) => ({ ...w, caps: w.caps.concat([{ id, name: "New capability", cur: 2, des: 3, imp: 3, impAuto: true, basis: "judgement", why: "" }]) }));
    set({ gapSel: id, capP: { id, tid: null, edit: true } });
  };
  const disc = ctx.disc;
  return (
    <div className="space-y-4">
      {locked && <LockedNote what="capabilities, desired levels and importance" />}
      <Panel
        title="Capabilities"
        note={ctx.caps.length + " defined"}
        actions={
          <>
            <button type="button" className="btn-link text-[12px]" onClick={() => set({ about: true })}>
              Scoring methodology
            </button>
            <button type="button" className="btn btn-sm btn-primary" onClick={addCap} disabled={locked}>
              + Add capability
            </button>
          </>
        }
        bodyClass="p-0 overflow-x-auto"
      >
        {!ctx.caps.length ? (
          <p className="p-4 text-muted">No capabilities yet. Add one, or use Quick start to begin from a template.</p>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Capability</th>
                <th>Basis</th>
                <th>Score</th>
                <th>Desired</th>
                <th>Importance</th>
                <th>Gap</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {ctx.caps.map((c) => (
                <tr key={c.id}>
                  <td className="font-medium">{c.name}</td>
                  <td className={c.ev.basis === "evidence" ? "text-teal" : "text-[#8A5A1E]"}>{c.ev.basis === "evidence" ? "Evidence-based" : "Judgement-led"}</td>
                  <td className="num">{c.cur.toFixed(1)}</td>
                  <td className="num">{c.des.toFixed(1)}</td>
                  <td>
                    <span className="num">{c.imp}</span> <span className="text-[11.5px] text-muted">{c.impAuto ? "auto" : "manual"}</span>
                  </td>
                  <td className={cx("num", gapOf(c) > 0 ? "text-amber-dk" : "text-muted")}>{gapOf(c) > 0 ? gapOf(c).toFixed(1) : "—"}</td>
                  <td className="text-right whitespace-nowrap">
                    <button type="button" className="btn btn-sm" onClick={() => set({ capP: { id: c.id, tid: null, edit: false }, gapSel: c.id })}>
                      View
                    </button>{" "}
                    <button type="button" className="btn btn-sm" disabled={locked} onClick={() => set({ capP: { id: c.id, tid: null, edit: true }, gapSel: c.id })}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
      <Panel title="Capability integration discount">
        <div className="flex flex-wrap items-start gap-6">
          <Stepper
            label="integration discount"
            value={disc.toFixed(1)}
            disabled={locked}
            onDown={() => a.patch({ discount: Math.max(0, Math.round((disc - 0.5) * 2) / 2) })}
            onUp={() => a.patch({ discount: Math.min(2, Math.round((disc + 0.5) * 2) / 2) })}
          />
          <p className="max-w-[640px] text-[12.5px] leading-relaxed text-muted">
            After a deal, each capability counts as the higher of the group&apos;s score and the target&apos;s score minus this discount. It reflects that acquired capability is
            rarely worth its full standalone level once integrated. Scores are never added together, so an overlap is counted once.
          </p>
        </div>
      </Panel>
    </div>
  );
};
