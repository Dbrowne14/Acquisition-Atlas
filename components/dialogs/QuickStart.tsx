"use client";
import { useState } from "react";
import { CURRENCY_SYMBOL, numOrNull, todayLong, uid } from "@/lib/calc/format";
import { CURRENCIES, DEFAULT_RULES, PRIORITY_CYCLE, TEMPLATES, type TemplateKey } from "@/lib/model/constants";
import type { Currency, ObjKind, Priority, Workspace } from "@/lib/model/types";
import { useGo } from "@/lib/hooks/useApp";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { Modal, Steps } from "@/components/ui/Dialog";
import { cx, Field, Note, PRIORITY_STYLE } from "@/components/ui/primitives";

interface QCap {
  k: string;
  name: string;
  bench: number;
  cur: number | null;
  des: number | null;
}
interface QObj {
  k: string;
  capK?: string;
  kind: ObjKind;
  text: string;
  pr: Priority;
  on: boolean;
  target?: number;
}
interface Q {
  step: number;
  name: string;
  currency: Currency;
  rev: number | null;
  ebitda: number | null;
  rec: number | null;
  budget: number | null;
  home: string;
  tpl: TemplateKey;
  caps: QCap[];
  objs: QObj[];
  err: string;
}

const tplCaps = (k: TemplateKey): QCap[] => TEMPLATES[k].caps.map(([name, bench]) => ({ k: uid(), name, bench, cur: null, des: null }));

export const QuickStart = () => {
  const open = useUI((s) => s.quickStart);
  if (!open) return null;
  return <Inner />;
};

const Inner = () => {
  const set = useUI((s) => s.set);
  const ws = useWorkspace((s) => s.ws);
  const replace = useWorkspace((s) => s.replace);
  const go = useGo();
  const [Q, setQ] = useState<Q>({ step: 0, name: "", currency: "GBP", rev: null, ebitda: null, rec: null, budget: null, home: "United Kingdom", tpl: "tech", caps: tplCaps("tech"), objs: [], err: "" });
  const upd = (p: Partial<Q> | ((q: Q) => Partial<Q>)) => setQ((q) => ({ ...q, err: "", ...(typeof p === "function" ? p(q) : p) }));
  const close = () => set({ quickStart: false });

  const genObjs = (cs: QCap[]): QObj[] => {
    const prev = Q.objs;
    const out: QObj[] = cs
      .filter((c) => c.name.trim() && c.cur != null && c.des != null && c.des > c.cur)
      .sort((a, b) => (b.des! - b.cur!) - (a.des! - a.cur!))
      .map((c) => prev.find((o) => o.capK === c.k) || { k: uid(), capK: c.k, kind: "caps", text: "Close the gap in " + c.name.trim(), pr: c.des! - c.cur! >= 2 ? "High" : "Medium", on: true });
    if (Q.rec != null) {
      const tg = Math.min(95, Math.round((Q.rec + 15) / 5) * 5);
      out.push(prev.find((o) => o.kind === "rec") || { k: uid(), kind: "rec", target: tg, text: "Increase recurring revenue to " + tg + "%", pr: "Medium", on: true });
    }
    if (Q.rev && Q.ebitda != null) {
      const tg = Math.round((Q.ebitda / Q.rev) * 100) + 2;
      out.push(prev.find((o) => o.kind === "margin") || { k: uid(), kind: "margin", target: tg, text: "Improve EBITDA margin to " + tg + "%", pr: "Medium", on: false });
    }
    return out;
  };

  const s1err = !Q.name.trim() ? "Enter the group name" : Q.rev == null || Q.rev <= 0 ? "Enter revenue above zero" : Q.ebitda == null ? "Enter EBITDA" : Q.ebitda > Q.rev ? "EBITDA can't exceed revenue" : "";
  const next = () => {
    if (Q.step === 0) return s1err ? upd({ err: s1err }) : upd({ step: 1 });
    if (Q.step === 1) return !Q.caps.some((c) => c.name.trim()) ? upd({ err: "Add at least one capability" }) : upd({ step: 2, objs: genObjs(Q.caps) });
  };
  const finish = () => {
    const cs = Q.caps.filter((c) => c.name.trim() && c.cur != null);
    if (!cs.length) return upd({ step: 1, err: "Score at least one capability for today" });
    const ids: Record<string, string> = {};
    cs.forEach((c) => (ids[c.k] = uid()));
    const homeId = uid();
    const t0 = TEMPLATES[Q.tpl] || TEMPLATES.blank;
    const hasHome = !!Q.home.trim();
    const w: Workspace = {
      v: 2,
      mode: "custom",
      group: { name: Q.name.trim(), currency: Q.currency, rev: Q.rev, ebitda: Q.ebitda, rec: Q.rec, budget: Q.budget, home: hasHome ? homeId : null },
      caps: cs.map((c) => {
        const cur = c.cur ?? 0;
        return { id: ids[c.k], name: c.name.trim(), cur, des: c.des == null ? Math.min(5, cur + 1) : c.des, imp: 3, impAuto: true, basis: "judgement", why: "Initial management view (Quick start)", bench: c.bench || 35, segs: [], geos: [], gm: null, overlay: 0 };
      }),
      segs: t0.segs.map((n) => ({ id: uid(), name: n, v: 0 })),
      geos: hasHome ? [{ id: homeId, name: Q.home.trim(), v: Q.rev || 0 }] : [],
      secs: t0.secs.map((n) => ({ id: uid(), name: n, v: 0 })),
      objs: Q.objs
        .filter((o) => o.on && o.text.trim())
        .map((o) => (o.kind === "caps" ? { id: uid(), text: o.text, pr: o.pr, kind: "caps", caps: o.capK && ids[o.capK] ? [ids[o.capK]] : [] } : { id: uid(), text: o.text, pr: o.pr, kind: o.kind, target: o.target })),
      targets: [],
      scenarios: [],
      assump: {},
      rec: {},
      notes: {},
      hurdle: 14,
      rules: { ...DEFAULT_RULES },
      discount: 0.5,
      pins: [],
      stressBy: {},
      baseline: { locked: false, at: null, draft: todayLong() },
    };
    replace(w, "“" + w.group.name + "” set up. Next: add your first target.", true);
    set({ quickStart: false, sel: null, cmp: null, compare: false, capP: null, hideSetup: false });
    go("gaps", "gaps");
  };

  const setScore = (k: string, key: "cur" | "des", n: number) =>
    upd((q) => ({
      caps: q.caps.map((x) => {
        if (x.k !== k) return x;
        const o = { ...x, [key]: n };
        if (key === "cur" && (x.des == null || x.des < n)) o.des = Math.min(5, n + 1);
        return o;
      }),
    }));
  const scored = Q.caps.filter((c) => c.name.trim() && c.cur != null);
  const unscored = Q.caps.filter((c) => c.name.trim() && c.cur == null).length;
  const replaces = ws.targets.length || ws.caps.length ? "Finishing replaces the current workspace (" + ws.targets.length + " targets). You can undo straight after." : "";

  const qu = CURRENCY_SYMBOL[Q.currency] + "m";
  const num = (l: string, k: "rev" | "ebitda" | "rec" | "budget", req = false) => (
    <Field label={l + (req ? " *" : "")}>
      <input type="number" inputMode="decimal" className="input num" value={Q[k] ?? ""} onChange={(e) => upd({ [k]: numOrNull(e.target.value) })} aria-required={req} />
    </Field>
  );

  return (
    <Modal
      open
      onClose={close}
      width={820}
      title="Quick start · about 3 minutes"
      sub="Set up a new acquiring group. You can refine everything later."
      steps={<Steps labels={["Group basics", "Capabilities", "Objectives"]} cur={Q.step} />}
      footer={
        <>
          <span className="text-[11.5px] text-muted">{replaces}</span>
          <div className="flex gap-2">
            {Q.step > 0 && (
              <button type="button" className="btn" onClick={() => upd({ step: Q.step - 1 })}>
                Back
              </button>
            )}
            {Q.step < 2 ? (
              <button type="submit" form="qs-form" className="btn btn-primary">
                Next
              </button>
            ) : (
              <button type="button" className="btn btn-teal" onClick={finish}>
                Create group
              </button>
            )}
          </div>
        </>
      }
    >
      <form
        id="qs-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (Q.step < 2) next();
          else finish();
        }}
      >
        {Q.step === 0 && (
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Group name *" className="md:col-span-3">
              <input className="input" autoFocus value={Q.name} onChange={(e) => upd({ name: e.target.value })} aria-required />
            </Field>
            <Field label="Reporting currency">
              <select className="input" value={Q.currency} onChange={(e) => upd({ currency: e.target.value as Currency })}>
                {CURRENCIES.map((c) => (
                  <option key={c.v} value={c.v}>
                    {c.l}
                  </option>
                ))}
              </select>
            </Field>
            {num(`Revenue (${qu})`, "rev", true)}
            {num(`EBITDA (${qu})`, "ebitda", true)}
            {num("Recurring revenue (%)", "rec")}
            {num(`Acquisition budget (${qu})`, "budget")}
            <Field label="Home market">
              <input className="input" value={Q.home} onChange={(e) => upd({ home: e.target.value })} />
            </Field>
          </div>
        )}
        {Q.step === 1 && (
          <div>
            <div className="label mb-2">Template</div>
            <div className="grid gap-2 md:grid-cols-4" role="radiogroup" aria-label="Template">
              {(Object.keys(TEMPLATES) as TemplateKey[]).map((k) => {
                const on = Q.tpl === k;
                const tp = TEMPLATES[k];
                return (
                  <button key={k} type="button" role="radio" aria-checked={on} onClick={() => upd({ tpl: k, caps: tplCaps(k) })} className={cx("rounded border p-3 text-left", on ? "border-teal bg-tint" : "border-line-2 bg-white")}>
                    <div className="text-[12.5px] font-semibold">{tp.l}</div>
                    <div className="mt-0.5 text-[11px] text-muted">{tp.d}</div>
                    <div className="mt-1 text-[10.5px] text-muted">{tp.caps.length ? tp.caps.length + " capabilities" : "Start empty"}</div>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 mb-1 grid grid-cols-[1fr_auto_auto_60px_28px] items-center gap-3 text-[10.5px] text-muted uppercase">
              <span>Capability</span>
              <span className="w-[168px]">Today</span>
              <span className="w-[168px]">Target</span>
              <span />
              <span />
            </div>
            <ul className="space-y-1.5">
              {Q.caps.map((c) => (
                <li key={c.k} className="grid grid-cols-[1fr_auto_auto_60px_28px] items-center gap-3">
                  <input className="input !h-7" aria-label="Capability name" value={c.name} placeholder="Capability name" onChange={(e) => upd((q) => ({ caps: q.caps.map((x) => (x.k === c.k ? { ...x, name: e.target.value } : x)) }))} />
                  {(["cur", "des"] as const).map((key) => (
                    <div key={key} className="inline-flex overflow-hidden rounded border border-line-2" role="radiogroup" aria-label={`${c.name || "Capability"} ${key === "cur" ? "today" : "target"}`}>
                      {[0, 1, 2, 3, 4, 5].map((n) => {
                        const on = c[key] === n;
                        return (
                          <button
                            key={n}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            aria-label={`${c.name} ${key === "cur" ? "today" : "target"} ${n}`}
                            className={cx("num w-7 py-1 text-[12px]", n && "border-l border-line-2", on ? (key === "cur" ? "bg-slate text-white" : "bg-teal text-white") : "bg-white")}
                            onClick={() => setScore(c.k, key, n)}
                          >
                            {n}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                  <span className={cx("text-[11px]", c.des != null && c.cur != null && c.des > c.cur ? "text-amber-dk" : "text-muted")}>
                    {c.cur != null && c.des != null ? (c.des > c.cur ? "gap " + (c.des - c.cur) : "no gap") : ""}
                  </span>
                  <button type="button" className="btn btn-sm w-7 justify-center !px-0" aria-label={`Remove ${c.name || "row"}`} onClick={() => upd((q) => ({ caps: q.caps.filter((x) => x.k !== c.k) }))}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className="btn btn-sm mt-2" onClick={() => upd((q) => ({ caps: q.caps.concat([{ k: uid(), name: "", bench: 35, cur: null, des: null }]) }))}>
              + Add capability
            </button>
            <p className="mt-2 text-[11px] text-muted">Picking today sets the target one level higher if it was lower. Unscored rows are left out.</p>
          </div>
        )}
        {Q.step === 2 && (
          <div>
            <div className="label mb-2">Suggested objectives</div>
            {!Q.objs.length && <p className="text-muted">No gaps scored, so there are no suggestions. You can add objectives later in Group Profile.</p>}
            <ul className="space-y-1.5">
              {Q.objs.map((o) => (
                <li key={o.k} className="flex items-center gap-2" style={{ opacity: o.on ? 1 : 0.55 }}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={o.on}
                    aria-label={`Include ${o.text}`}
                    className={cx("flex h-5 w-5 items-center justify-center rounded border text-[11px]", o.on ? "border-teal bg-teal text-white" : "border-line-2 bg-white")}
                    onClick={() => upd((q) => ({ objs: q.objs.map((x) => (x.k === o.k ? { ...x, on: !x.on } : x)) }))}
                  >
                    {o.on ? "✓" : ""}
                  </button>
                  <input className="input !h-7 flex-1" aria-label="Objective text" value={o.text} onChange={(e) => upd((q) => ({ objs: q.objs.map((x) => (x.k === o.k ? { ...x, text: e.target.value } : x)) }))} />
                  <button type="button" className={cx("chip border", PRIORITY_STYLE[o.pr])} onClick={() => upd((q) => ({ objs: q.objs.map((x) => (x.k === o.k ? { ...x, pr: PRIORITY_CYCLE[x.pr] } : x)) }))} aria-label={`Priority ${o.pr}. Click to change`}>
                    {o.pr}
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[12px] text-muted">
              {scored.length} capabilities · {scored.filter((c) => c.des != null && c.des > (c.cur ?? 0)).length} gaps · {Q.objs.filter((o) => o.on).length} objectives
              {unscored ? " · " + unscored + " unscored row(s) left out" : ""}. You can refine everything later.
            </p>
          </div>
        )}
        {Q.err && <Note className="mt-3">{Q.err}</Note>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
};
