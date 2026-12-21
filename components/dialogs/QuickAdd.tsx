"use client";
import { useState } from "react";
import { closedList, closure, gapOf, targetCap } from "@/lib/calc/capability";
import { div, fv, numOrNull, pc, pc0, unit, xx } from "@/lib/calc/format";
import { displayName } from "@/lib/calc/target";
import { STATUSES, SUBSECTORS } from "@/lib/model/constants";
import type { Target, TargetFin } from "@/lib/model/types";
import { useCtx, useGo } from "@/lib/hooks/useApp";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { Modal } from "@/components/ui/Dialog";
import { cx, Field, Note } from "@/components/ui/primitives";

/** One-screen quick add. Figures are saved as estimates. */
export const QuickAdd = () => {
  const dr = useUI((s) => s.quick);
  const set = useUI((s) => s.set);
  const ctx = useCtx();
  const update = useWorkspace((s) => s.update);
  const notify = useWorkspace((s) => s.notify);
  const go = useGo();
  const [err, setErr] = useState("");
  if (!dr) return null;
  const upd = (fn: (t: Target) => Target) => {
    setErr("");
    set({ quick: fn(useUI.getState().quick as Target) });
  };
  const num = (key: keyof TargetFin) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = numOrNull(e.target.value);
    upd((x) => ({ ...x, fin: { ...x.fin, [key]: { v, s: "e" } } }));
  };
  const gcs = ctx.caps.filter((c) => gapOf(c) > 0).sort((p, q) => q.imp * gapOf(q) - p.imp * gapOf(p));
  const rv = fv(dr.fin.rev),
    eb = fv(dr.fin.ebitdaR),
    ev = fv(dr.fin.ev);
  const cl = closure([dr], ctx.caps, ctx.disc);
  const vErr = rv != null && rv <= 0 ? "Revenue must be above zero" : ev != null && ev < 0 ? "Enterprise value can't be negative" : eb != null && rv != null && eb > rv ? "EBITDA can't exceed revenue" : "";
  const close = () => {
    setErr("");
    set({ quick: null });
  };
  const save = (sim: boolean) => {
    if (!(dr.name || "").trim()) return setErr("Enter a company name to save");
    if (vErr) return setErr(vErr);
    const nt: Target = { ...dr, created: Date.now(), source: "Quick add" };
    update((w) => ({ ...w, targets: w.targets.concat([nt]) }));
    set({ quick: null, sel: nt.id, compare: false });
    setErr("");
    notify(displayName(nt) + " added · figures saved as estimates");
    go(sim ? "simulator" : "targets");
  };
  const nums: { l: string; k: keyof TargetFin; h: string }[] = [
    { l: `Revenue (${unit()})`, k: "rev", h: "Last full year" },
    { l: `EBITDA (${unit()})`, k: "ebitdaR", h: "As reported" },
    { l: `Enterprise value (${unit()})`, k: "ev", h: "Indicative price" },
  ];
  const shown = err || vErr;
  return (
    <Modal
      open
      onClose={close}
      title="Quick add target"
      sub="Only the name is required. Numbers are saved as estimates; blanks stay unknown."
      width={640}
      footer={
        <>
          <button
            type="button"
            className="btn-link text-[12px]"
            onClick={() => {
              set({ quick: null, wizard: { mode: "add", step: 0, draft: dr, err: "" } });
            }}
          >
            Add full detail instead
          </button>
          <div className="flex gap-2">
            <button type="button" className="btn" onClick={() => save(false)}>
              Save
            </button>
            <button type="button" className="btn btn-teal" onClick={() => save(true)}>
              Save and simulate
            </button>
          </div>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(false);
        }}
      >
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Company name *" className="md:col-span-3">
            <input className="input" autoFocus value={dr.name} onChange={(e) => upd((x) => ({ ...x, name: e.target.value }))} aria-required />
          </Field>
          <Field label="Subsector">
            <select className="input" value={dr.sub} onChange={(e) => upd((x) => ({ ...x, sub: e.target.value }))}>
              {SUBSECTORS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select className="input" value={dr.status} onChange={(e) => upd((x) => ({ ...x, status: e.target.value }))}>
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <div />
          {nums.map((n) => (
            <Field key={n.k} label={n.l} hint={n.h}>
              <input type="number" inputMode="decimal" className="input num" value={dr.fin[n.k].v ?? ""} onChange={num(n.k)} />
            </Field>
          ))}
        </div>
        <div className="mt-5">
          <div className="label mb-2">Strength in each capability gap (0–5)</div>
          {!gcs.length ? (
            <p className="text-[12px] text-muted">No capability gaps defined yet.</p>
          ) : (
            <ul className="space-y-1.5">
              {gcs.map((c) => {
                const v = targetCap(dr, c);
                const clc = closedList([dr], c, ctx.disc);
                return (
                  <li key={c.id} className="grid grid-cols-[1fr_auto_80px] items-center gap-2">
                    <div>
                      <div className="text-[12.5px] font-medium">{c.name}</div>
                      <div className="num text-[10.5px] text-muted">
                        Group {c.cur.toFixed(1)} · desired {c.des.toFixed(1)}
                      </div>
                    </div>
                    <div className="inline-flex overflow-hidden rounded border border-line-2" role="radiogroup" aria-label={`${c.name} strength`}>
                      {[0, 1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={v === n}
                          aria-label={`${c.name} score ${n}`}
                          className={cx("num w-7 py-1 text-[12px]", n && "border-l border-line-2", v === n ? "bg-navy text-white" : "bg-white")}
                          onClick={() =>
                            upd((x) => {
                              const o = { ...x.caps };
                              if (n) o[c.id] = n;
                              else delete o[c.id];
                              return { ...x, caps: o };
                            })
                          }
                        >
                          {n ? n : "–"}
                        </button>
                      ))}
                    </div>
                    <span className="num text-right text-[11px] text-teal">{clc > 0 ? "closes " + clc.toFixed(1) : ""}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="num mt-4 rounded border border-line bg-surface px-3 py-2 text-[12px]">
          Gap closed {cl == null ? "—" : pc0(cl)} · EV/EBITDA {xx(ev != null && eb != null && eb > 0 ? ev / eb : null)} · EBITDA margin {pc(div(eb, rv))}
        </div>
        {shown && (
          <Note className="mt-3" tone="amber">
            {shown}
          </Note>
        )}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
};
