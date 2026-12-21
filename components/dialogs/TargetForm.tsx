"use client";
import { useState, type ReactNode } from "react";
import { closure, gapOf, targetCap, targetEvidenceSuggestion } from "@/lib/calc/capability";
import { fv, m1, numOrNull, pc0, uid, unit, xx } from "@/lib/calc/format";
import { simulate } from "@/lib/calc/simulate";
import { completeness, defaultAssumptions, displayName, estimateCount, missingFor } from "@/lib/calc/target";
import { COMPLEXITY, MODELS, OWNERSHIP, PAL, SECPAL, STATUSES, SUBSECTORS } from "@/lib/model/constants";
import type { Fig, Target, TargetDeal, TargetFin } from "@/lib/model/types";
import { useCtx, useGo } from "@/lib/hooks/useApp";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { Modal, Steps } from "@/components/ui/Dialog";
import { cx, Field, Note } from "@/components/ui/primitives";

const STEPS = ["Company overview", "Financial profile", "Strategic contribution", "Acquisition assumptions", "Review"];

/** Five-step target form. Can be saved at any step. */
export const TargetForm = () => {
  const wz = useUI((s) => s.wizard);
  if (!wz) return null;
  return <Form />;
};

const Head = ({ label, hint }: { label: string; hint?: string }) => (
  <div className="col-span-full mt-2">
    <div className="label">{label}</div>
    {hint && <p className="mt-0.5 text-[11.5px] text-muted">{hint}</p>}
  </div>
);
const Info = ({ label, children, full }: { label: string; children: ReactNode; full?: boolean }) => (
  <div className={cx("rounded border border-line bg-surface px-3 py-2", full && "col-span-full")}>
    <div className="text-[11px] text-muted">{label}</div>
    <div className="num mt-0.5 text-[12.5px]">{children}</div>
  </div>
);

const Form = () => {
  const wz = useUI((s) => s.wizard)!;
  const set = useUI((s) => s.set);
  const ask = useUI((s) => s.ask);
  const ctx = useCtx();
  const ws = ctx.ws;
  const update = useWorkspace((s) => s.update);
  const notify = useWorkspace((s) => s.notify);
  const go = useGo();
  const [newCat, setNewCat] = useState<Record<string, string>>({});
  const dr = wz.draft;
  const step = wz.step;
  const upd = (fn: (t: Target) => Target) => {
    const cur = useUI.getState().wizard!;
    set({ wizard: { ...cur, draft: fn(cur.draft) } });
  };
  const setStep = (i: number) => set({ wizard: { ...wz, step: i, err: "" } });
  const text = (label: string, key: "name" | "codename" | "hq" | "presence" | "dir", ph = "", full = false) => (
    <Field label={label} className={full ? "col-span-full" : ""}>
      <input className="input" placeholder={ph} value={dr[key] || ""} onChange={(e) => upd((x) => ({ ...x, [key]: e.target.value }))} />
    </Field>
  );
  const area = (label: string, key: "desc" | "customers" | "expansion" | "ip" | "thesis" | "risks" | "integList" | "dd", ph = "", list = false) => (
    <Field label={label} className="col-span-full">
      <textarea
        className="input"
        rows={3}
        placeholder={ph}
        value={list ? ((dr[key] as string[]) || []).join("\n") : (dr[key] as string) || ""}
        onChange={(e) => {
          const v = e.target.value;
          upd((x) => ({ ...x, [key]: list ? v.split("\n") : v }));
        }}
      />
    </Field>
  );
  const sel = (label: string, key: "sub" | "status" | "ownership" | "model" | "cx", opts: string[]) => (
    <Field label={label}>
      <select className="input" value={dr[key] || ""} onChange={(e) => upd((x) => ({ ...x, [key]: e.target.value }))}>
        {opts.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </Field>
  );
  const num = <G extends "fin" | "deal">(label: string, grp: G, key: G extends "fin" ? keyof TargetFin : keyof TargetDeal, unit: string, hint: string, chk?: (v: number | null) => string) => {
    const fo: Fig = (dr[grp] as unknown as Record<string, Fig>)[key as string] || { v: null, s: "c" };
    const v = fv(fo);
    const err = chk ? chk(v) : "";
    const est = v != null && fo.s === "e";
    const setFig = (f: Fig) => upd((x) => ({ ...x, [grp]: { ...x[grp], [key]: f } }));
    const id = `f-${grp}-${String(key)}`;
    return (
      <div key={id}>
        <label htmlFor={id} className="mb-1 block text-[11.5px] font-medium text-muted">
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <input
            id={id}
            type="number"
            inputMode="decimal"
            className={cx("input num", err && "border-amber!")}
            value={fo.v == null ? "" : String(fo.v)}
            aria-invalid={!!err}
            onChange={(e) => setFig({ v: numOrNull(e.target.value), s: fo.s || "c" })}
          />
          <span className="w-14 shrink-0 text-[11px] text-muted">{unit}</span>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <div className="inline-flex overflow-hidden rounded border border-line-2 text-[10.5px]" role="group" aria-label={`${label} status`}>
            <button type="button" aria-pressed={v != null && !est} disabled={v == null} className={cx("px-1.5 py-0.5", v != null && !est ? "bg-teal text-white" : "bg-white text-muted")} onClick={() => setFig({ ...fo, s: "c" })}>
              Confirmed
            </button>
            <button type="button" aria-pressed={est} disabled={v == null} className={cx("border-l border-line-2 px-1.5 py-0.5", est ? "bg-amber text-white" : "bg-white text-muted")} onClick={() => setFig({ ...fo, s: "e" })}>
              Estimate
            </button>
          </div>
          <span className={cx("text-[11px]", v == null ? "text-faint italic" : est ? "text-[#8A5A1E]" : "text-teal")}>{v == null ? "Unknown" : est ? "Estimate" : "Confirmed"}</span>
        </div>
        <div className={cx("mt-0.5 text-[11px]", err ? "text-red-dk" : "text-muted")}>{err || (v == null ? (hint ? hint + " · " : "") + "Leave blank if unknown. Never treated as zero." : hint)}</div>
      </div>
    );
  };
  const alloc = (label: string, field: "segs" | "geos" | "secs", pal: string[]) => {
    const defs = ws[field];
    const rv = fv(dr.fin.rev);
    const al = defs.reduce((s, d) => s + (+(dr[field]?.[d.id] || 0) || 0), 0);
    const addPh = field === "geos" ? "Add a new market, e.g. France" : field === "segs" ? "Add a new segment" : "Add a new customer sector";
    return (
      <div className="rounded border border-line p-3">
        <div className="mb-2 text-[12px] font-medium">{label}</div>
        {!defs.length && <p className="text-[11.5px] text-muted">None defined for the group yet.</p>}
        <ul className="space-y-1">
          {defs.map((d, i) => (
            <li key={d.id} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: pal[i % pal.length] }} />
              <span className="flex-1 text-[12px]">{d.name}</span>
              <input
                type="number"
                className="input num !h-7 w-20"
                aria-label={`${d.name} ${unit()}`}
                value={dr[field]?.[d.id] ?? ""}
                onChange={(e) => {
                  const n = parseFloat(e.target.value);
                  upd((x) => {
                    const o = { ...x[field] };
                    if (isNaN(n) || n <= 0) delete o[d.id];
                    else o[d.id] = n;
                    return { ...x, [field]: o };
                  });
                }}
              />
            </li>
          ))}
        </ul>
        <div className={cx("mt-2 text-[11px]", rv != null && al > rv + 0.05 ? "text-red-dk" : "text-muted")}>
          Allocated {m1(al)}
          {rv != null ? " of " + m1(rv) + (Math.abs(al - rv) < 0.05 ? "" : al < rv ? " · " + m1(rv - al) + " unallocated" : " · exceeds revenue") : " · revenue unknown"}
        </div>
        <div className="mt-2 flex gap-1.5">
          <input className="input !h-7" placeholder={addPh} aria-label={addPh} value={newCat[field] || ""} onChange={(e) => setNewCat({ ...newCat, [field]: e.target.value })} />
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              const nm = (newCat[field] || "").trim();
              if (!nm) return;
              update((w) => ({ ...w, [field]: w[field].concat([{ id: uid(), name: nm, v: 0 }]) }));
              setNewCat({ ...newCat, [field]: "" });
            }}
          >
            Add
          </button>
        </div>
      </div>
    );
  };

  const pos = (v: number | null) => (v != null && v < 0 ? "Must be zero or more" : "");
  const rev = fv(dr.fin.rev);
  const ebChk = (v: number | null) => (v != null && rev != null && v > rev ? "EBITDA can't exceed revenue" : "");
  const pct = (v: number | null) => (v != null && (v < 0 || v > 100) ? "Must be between 0 and 100" : "");
  const miss = missingFor(dr);
  const cp = completeness(dr, ctx.caps);
  const est = estimateCount(dr);

  let body: ReactNode = null;
  if (step === 0)
    body = (
      <>
        {text("Company name", "name", "e.g. Halden Software BV")}
        {text("Project codename (optional)", "codename", "e.g. Project Halden")}
        {area("Business description", "desc", "What the company does, for whom, and how it makes money")}
        {sel("Technology subsector", "sub", SUBSECTORS)}
        {sel("Opportunity status", "status", STATUSES)}
        {text("Headquarters", "hq", "City, country")}
        {text("Geographic presence", "presence", "Countries or regions where it operates")}
        {sel("Ownership structure", "ownership", OWNERSHIP)}
        {sel("Business model", "model", MODELS)}
      </>
    );
  if (step === 1) {
    const ne = fv(dr.fin.ebitdaN) ?? fv(dr.fin.ebitdaR);
    const e = dr.valBasis === "mult" ? (fv(dr.fin.mult) != null && ne != null && ne > 0 ? (fv(dr.fin.mult) as number) * ne : null) : fv(dr.fin.ev);
    const nd = fv(dr.fin.netDebt);
    body = (
      <>
        <Head label="Headline financials" hint="Mark each figure as confirmed (e.g. audited accounts) or an estimate (e.g. broker guidance). Leave blank when unknown." />
        {num("Revenue", "fin", "rev", unit(), "Last full year", (v) => (v != null && v <= 0 ? "Revenue must be above zero" : ""))}
        {num("Revenue growth", "fin", "growth", "%", "Year on year")}
        {num("Reported EBITDA", "fin", "ebitdaR", unit(), "As reported", ebChk)}
        {num("Normalised EBITDA", "fin", "ebitdaN", unit(), "After one-offs and adjustments. If blank, reported EBITDA is used", ebChk)}
        {num("Recurring revenue", "fin", "rec", "%", "Share of revenue under contract", pct)}
        {num("Net debt / (net cash)", "fin", "netDebt", unit(), "Negative for net cash. Needed for equity price")}
        <Head label="Valuation" hint="Enter either an enterprise value or an EV/EBITDA multiple." />
        <div className="col-span-full">
          <div className="inline-flex overflow-hidden rounded border border-line-2" role="group" aria-label="Valuation basis">
            {(
              [
                ["ev", "Enterprise value"],
                ["mult", "EV / EBITDA multiple"],
              ] as const
            ).map(([k, l], i) => {
              const on = (dr.valBasis === "mult") === (k === "mult");
              return (
                <button key={k} type="button" aria-pressed={on} className={cx("px-3 py-1.5 text-[12px] font-medium", i && "border-l border-line-2", on ? "bg-navy text-white" : "bg-white")} onClick={() => upd((x) => ({ ...x, valBasis: k }))}>
                  {l}
                </button>
              );
            })}
          </div>
        </div>
        {dr.valBasis === "mult"
          ? num("EV / EBITDA multiple", "fin", "mult", "x", "EV is derived from the multiple × normalised EBITDA", (v) => (v != null && v <= 0 ? "Must be above zero" : ""))
          : num("Indicative enterprise value", "fin", "ev", unit(), "", pos)}
        <Info label="Implied">
          EV {m1(e)} · EV/EBITDA {xx(e != null && ne != null && ne > 0 ? e / ne : null)} · equity price {e != null && nd != null ? m1(e - nd) : "needs EV and net debt"}
        </Info>
        <Head label="Revenue breakdown" hint={`Optional. Amounts in ${unit()}. Any revenue not allocated is shown as “Unallocated”, not dropped.`} />
        {alloc("By business segment", "segs", PAL)}
        {alloc("By geography", "geos", PAL)}
      </>
    );
  }
  if (step === 2) {
    const gapsA = ctx.caps.filter((c) => Math.max(0, Math.min(gapOf(c), Math.min(5, Math.max(c.cur, targetCap(dr, c) - ctx.disc)) - c.cur)) > 0).map((c) => c.name);
    const ovA = ctx.caps.filter((c) => targetCap(dr, c) >= 2.5 && c.cur >= 3).map((c) => c.name);
    body = (
      <>
        <Head
          label="Capabilities contributed"
          hint={
            "Score the target's own strength in each capability (0–5, management assessment). After a deal, each capability counts as the higher of the group's score and the target's score minus a " +
            ctx.disc.toFixed(1) +
            "-point integration discount. Scores are never added together, so overlapping capabilities aren't double-counted."
          }
        />
        <div className="col-span-full space-y-3">
          {!ctx.caps.length && <p className="text-muted">No capabilities defined for the group yet.</p>}
          {ctx.caps.map((c) => {
            const v = targetCap(dr, c);
            const { rev: tl, sug } = targetEvidenceSuggestion(c, dr);
            const af = Math.min(5, Math.max(c.cur, v - ctx.disc));
            const cl = Math.max(0, Math.min(gapOf(c), af - c.cur));
            const ov = v >= 2.5 && c.cur >= 3;
            return (
              <div key={c.id} className="grid items-center gap-3 md:grid-cols-[200px_1fr_200px]">
                <div>
                  <label htmlFor={`cap-${c.id}`} className="text-[12.5px] font-medium">
                    {c.name}
                  </label>
                  <div className="num text-[10.5px] text-muted">
                    Group today {c.cur.toFixed(1)} · desired {c.des.toFixed(1)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id={`cap-${c.id}`}
                    type="range"
                    min={0}
                    max={5}
                    step={0.5}
                    value={v}
                    onChange={(e) => {
                      const n = parseFloat(e.target.value);
                      upd((x) => {
                        const o = { ...x.caps };
                        if (!n) delete o[c.id];
                        else o[c.id] = n;
                        return { ...x, caps: o };
                      });
                    }}
                  />
                  <span className="num w-10 text-right">{v ? v.toFixed(1) : "None"}</span>
                </div>
                <div className="text-[11.5px]">
                  <div className={cl > 0 ? "text-teal" : ov ? "text-slate-2" : "text-muted"}>
                    {cl > 0 ? "Closes " + cl.toFixed(1) + " of " + gapOf(c).toFixed(1) + " gap" : ov ? "Overlap: counted once, not added" : v > 0 ? "No uplift: group already at or above" : "No contribution"}
                  </div>
                  {sug != null && (
                    <div className="text-muted">
                      Revenue evidence: {m1(tl)} suggests {sug.toFixed(1)}{" "}
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() =>
                          upd((x) => ({ ...x, caps: { ...x.caps, [c.id]: sug } }))
                        }
                      >
                        Use {sug.toFixed(1)}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <Info label="Strategic gaps addressed">{gapsA.length ? gapsA.join(", ") : "None yet"}</Info>
        <Info label="Capability overlap with the group">{ovA.length ? ovA.join(", ") : "None"}</Info>
        <Head label="Market and IP" />
        {alloc(`Customer segments served · ${unit()}`, "secs", SECPAL)}
        <div />
        {area("Customer segments (notes)", "customers", "Who the target sells to")}
        {area("Geographic expansion opportunities", "expansion", "New markets this would open for the group")}
        {area("Proprietary technology and intellectual property", "ip", "Owned platforms, patents, data assets, licences relied on")}
      </>
    );
  }
  if (step === 3)
    body = (
      <>
        <Head label="Synergy assumptions" hint="Unknown synergies are shown as “not assessed” in simulations rather than silently set to zero." />
        {num("Potential cost synergies", "deal", "cs", `${unit()} / yr`, "Run-rate", pos)}
        {num("Potential revenue synergies", "deal", "rs", `${unit()} / yr`, "Run-rate cross-sell", pos)}
        {num("Incremental margin on revenue synergies", "deal", "margin", "%", "EBITDA conversion", pct)}
        {num("Integration costs", "deal", "integ", unit(), "One-off", pos)}
        {num("Transaction fees", "deal", "fee", "% of EV", "Advisory, legal, diligence", (v) => (v != null && (v < 0 || v > 20) ? "Expected between 0 and 20%" : ""))}
        {sel("Integration complexity", "cx", COMPLEXITY)}
        <Head label="Thesis and risks" />
        {text("Strategic direction (short label)", "dir", "e.g. Platform pivot: software and Europe", true)}
        {area("Acquisition thesis", "thesis", "Why this acquisition, and how it changes the group")}
        {area("Key transaction risks (one per line)", "risks", "", true)}
        {area("Integration considerations (one per line)", "integList", "", true)}
        {area("Outstanding diligence questions (one per line)", "dd", "", true)}
      </>
    );
  if (step === 4) {
    const rr = simulate(ctx, [dr], { [dr.id]: { ...defaultAssumptions(dr), ...(ws.assump[dr.id] || {}) } });
    const cl = closure([dr], ctx.caps, ctx.disc);
    body = (
      <>
        <Head label="Review" hint={miss.length ? "You can save now and complete the rest later. Missing figures are excluded from calculations and flagged wherever they're needed." : "Core figures are complete."} />
        <Info label="Company" full>
          <span className="font-sans">
            {(dr.codename ? dr.codename + " · " : "") + (dr.name || "Unnamed") + " · " + (dr.sub || "—") + " · " + (dr.hq || "HQ unknown") + " · " + dr.status}
          </span>
        </Info>
        <Info label="Data completeness" full>
          {Math.round(cp * 100)}% · {est} estimate(s) · {miss.length ? "missing " + miss.join(", ") : "no core gaps"}
        </Info>
        <Info label="Weighted strategic gap closed">{cl == null ? "No capability gaps defined" : pc0(cl)}</Info>
        <Info label="Pro forma revenue">{m1(rr.revPF)}</Info>
        <Info label="Enterprise value · equity price">
          {m1(rr.evK)} · {rr.equity == null ? "equity unknown" : m1(rr.equity)}
        </Info>
        <Info label="Total investment · budget used">
          {m1(rr.inv)} · {pc0(rr.budUse)}
        </Info>
      </>
    );
  }

  const errs: string[] = [];
  if (!(dr.name || "").trim() && !(dr.codename || "").trim()) errs.push("Give the target a company name or codename");
  const chk: [("fin" | "deal"), string, string][] = [
    ["fin", "rev", "Revenue"],
    ["fin", "ebitdaR", "Reported EBITDA"],
    ["fin", "ebitdaN", "Normalised EBITDA"],
    ["fin", "rec", "Recurring revenue"],
    ["fin", "ev", "Enterprise value"],
    ["fin", "mult", "Multiple"],
    ["deal", "cs", "Cost synergies"],
    ["deal", "rs", "Revenue synergies"],
    ["deal", "integ", "Integration costs"],
    ["deal", "margin", "Incremental margin"],
    ["deal", "fee", "Transaction fees"],
  ];
  chk.forEach(([g, k, l]) => {
    const v = fv((dr[g] as unknown as Record<string, Fig>)[k]);
    if (v == null) return;
    if (v < 0) errs.push(l + " can't be negative");
    if ((k === "rec" || k === "margin") && v > 100) errs.push(l + " can't be over 100%");
    if (k === "rev" && v === 0) errs.push("Revenue can't be zero");
  });
  const ebN = fv(dr.fin.ebitdaN) ?? fv(dr.fin.ebitdaR);
  if (rev != null && ebN != null && ebN > rev) errs.push("EBITDA can't exceed revenue");

  const save = (sim: boolean) => {
    if (errs.length) {
      set({ wizard: { ...wz, err: errs[0] } });
      return;
    }
    const clean: Target = {
      ...dr,
      source: dr.source || "Manual entry",
      updated: wz.mode === "edit" ? Date.now() : null,
      risks: (dr.risks || []).map((x) => x.trim()).filter(Boolean),
      integList: (dr.integList || []).map((x) => x.trim()).filter(Boolean),
      dd: (dr.dd || []).map((x) => x.trim()).filter(Boolean),
    };
    update((w) => {
      const exists = w.targets.some((x) => x.id === clean.id);
      return { ...w, targets: exists ? w.targets.map((x) => (x.id === clean.id ? clean : x)) : w.targets.concat([clean]) };
    });
    set({ wizard: null, sel: clean.id, compare: false });
    notify(displayName(clean) + (wz.mode === "add" ? " added" : " saved") + (miss.length ? " · incomplete" : ""));
    if (sim) go("simulator");
  };
  const cancel = () =>
    ask({
      title: "Discard " + (wz.mode === "add" ? "this new target" : "your changes") + "?",
      body: "Anything you've entered in this form will be lost. Use “Save draft” to keep an incomplete target.",
      ok: "Discard",
      fn: () => set({ wizard: null }),
    });

  return (
    <Modal
      open
      onClose={cancel}
      width={860}
      title={wz.mode === "add" ? "Add acquisition target" : "Edit " + displayName(dr)}
      sub={"Step " + (step + 1) + " of 5 · " + STEPS[step]}
      steps={<Steps labels={STEPS} cur={step} onPick={setStep} />}
      footer={
        <>
          <span className="text-[11.5px] text-muted">
            {Math.round(cp * 100)}% complete · {est} estimate(s)
            {miss.length ? " · unknown: " + miss.join(", ") : ""}
          </span>
          <div className="flex flex-wrap gap-2">
            {step > 0 && (
              <button type="button" className="btn" onClick={() => setStep(step - 1)}>
                Back
              </button>
            )}
            <button type="button" className="btn" onClick={() => save(false)}>
              {step === 4 ? (wz.mode === "add" ? "Save target" : "Save changes") : wz.mode === "add" ? "Save draft" : "Save changes"}
            </button>
            {step < 4 ? (
              <button type="submit" form="target-form" className="btn btn-primary">
                Next
              </button>
            ) : (
              <button type="button" className="btn btn-teal" onClick={() => save(true)}>
                {wz.mode === "add" ? "Save target" : "Save changes"} and simulate
              </button>
            )}
          </div>
        </>
      }
    >
      <form
        id="target-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (step < 4) setStep(step + 1);
        }}
        className="grid gap-x-4 gap-y-3 md:grid-cols-2"
      >
        {body}
        <button type="submit" hidden />
      </form>
      {wz.err && (
        <Note className="mt-4" tone="amber">
          {wz.err}
        </Note>
      )}
    </Modal>
  );
};
