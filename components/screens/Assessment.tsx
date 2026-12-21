"use client";
import { indicativeSignal, objectiveScorecard, stressTest, targetStress, type Signal } from "@/lib/calc/assessment";
import { fmtDate, fmtHead, m1, pc, pc0, todayLong, xx } from "@/lib/calc/format";
import { committeeHeadline, conditionList, whyList } from "@/lib/calc/committee";
import { simulate, type Ctx } from "@/lib/calc/simulate";
import { assumptionsFor, displayName, estimateCount, missingFor, shortName, tv } from "@/lib/calc/target";
import { PRESETS, REC_CHOICES } from "@/lib/model/constants";
import type { DecisionRules, RecChoice, Stress, Target } from "@/lib/model/types";
import { useActions, useCtx, useGo, useSelection, useTab } from "@/lib/hooks/useApp";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { Modal } from "@/components/ui/Dialog";
import { TabBar } from "@/components/ui/TabBar";
import { cx, cxColour, Note, NumberBox, OBJ_TONE, Panel, SliderField, Val } from "@/components/ui/primitives";

const REC_COL: Record<string, [string, string]> = {
  Proceed: ["#0F766E", "#FFFFFF"],
  "Proceed subject to conditions": ["#DDF1EC", "#0B5A54"],
  Defer: ["#FBEBDA", "#8A4B0F"],
  Reject: ["#F6E0DA", "#8F2F14"],
};
const recCol = (c: string): [string, string] => REC_COL[c] || ["#EEF1F4", "#3E5C7C"];
const signalFg = (s: Signal) => (s === "Proceed" ? "#0F766E" : recCol(s)[1]);
const CASES = [
  ["down", "Downside"],
  ["base", "Base"],
  ["up", "Upside"],
] as const;

/** Everything the assessment views and committee summary need for one target. */
export const assess = (ctx: Ctx, t: Target) => {
  const ws = ctx.ws;
  const a = assumptionsFor(t, ws);
  const R = simulate(ctx, [t]);
  const rev = tv(t, "rev");
  const TS = targetStress(ws, t.id);
  const ST = stressTest(a, rev, TS.stress, ws.hurdle, ws.rules.attrMargin);
  const est = estimateCount(t);
  const miss = missingFor(t);
  const { signal, why } = indicativeSignal(ST, R.close, ws.hurdle, est, miss, ws.rules);
  const saved = ws.rec[t.id];
  const choice: string = saved || (signal === "Insufficient data" ? "Not yet decided" : signal);
  const override = !!saved && saved !== signal && signal !== "Insufficient data";
  const notes = ws.notes[t.id] !== undefined ? ws.notes[t.id] : t.notes || "";
  const cases = CASES.map(([k, l]) => ({ k, l, r: stressTest(a, rev, PRESETS[k], ws.hurdle, ws.rules.attrMargin) }));
  const integ = t.integList?.length
    ? t.integList
    : [
        "Integration complexity assessed as " + (t.cx || "not assessed").toLowerCase(),
        "Integration costs " + (a.integ == null ? "not yet assessed" : "estimated at " + m1(a.integ) + ", mostly in years 1–2"),
        "Detailed integration plan to be developed in confirmatory diligence",
      ];
  const risks = t.risks?.length ? t.risks : ["No transaction risks recorded yet. Edit the target to add them."];
  const dd = t.dd?.length
    ? t.dd
    : [
        "Quality of earnings: confirm normalised EBITDA and the recurring revenue definition",
        "Customer contracts: churn by cohort, concentration and change-of-control clauses",
        "Management retention and incentive alignment after completion",
        ...miss.map((m) => "Obtain " + m + " (currently unknown)"),
      ];
  return { a, R, ST, stress: TS.stress, scen: TS.scen, est, miss, signal, why, choice, override, notes, cases, integ, risks, dd, objs: objectiveScorecard(ctx, [t], R) };
};

const RecChip = ({ choice }: { choice: string }) => {
  const [bg, fg] = recCol(choice);
  return (
    <span className="chip !rounded px-2.5 py-1 font-semibold" style={{ background: bg, color: fg }}>
      {choice}
    </span>
  );
};

export const AssessmentScreen = () => {
  const [tab] = useTab("assessment");
  const ctx = useCtx();
  const ws = ctx.ws;
  const { t } = useSelection();
  const { set, committee } = useUI();
  const go = useGo();
  if (!t)
    return (
      <Panel>
        <p className="font-medium">No target to assess</p>
        <button type="button" className="btn btn-primary mt-3" onClick={() => go("targets")}>
          Go to Target Universe
        </button>
      </Panel>
    );
  const A = assess(ctx, t);
  const pins = (ws.pins || []).map((id) => ws.targets.find((x) => x.id === id)).filter((x): x is Target => !!x);
  const quick = pins.length ? pins : ws.targets.slice(0, 3);
  return (
    <>
      <div className="panel mb-4 flex flex-wrap items-center gap-2 px-3 py-2.5">
        <span className="label mr-1">Target</span>
        {quick.map((x) => (
          <button key={x.id} type="button" aria-pressed={x.id === t.id} className={cx("btn", x.id === t.id && "btn-teal")} onClick={() => set({ sel: x.id, activeScen: null })}>
            {shortName(x)}
          </button>
        ))}
        <select className="input !w-auto max-w-[280px]" aria-label="All targets" value={t.id} onChange={(e) => set({ sel: e.target.value, activeScen: null })}>
          {ws.targets.map((x) => (
            <option key={x.id} value={x.id}>
              {displayName(x)} · {x.sub || "—"}
            </option>
          ))}
        </select>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          <span className="text-[11.5px] text-muted">Management recommendation</span>
          <RecChip choice={A.choice} />
          <button type="button" className="btn btn-primary" onClick={() => set({ committee: true })}>
            Committee summary
          </button>
        </span>
      </div>
      <TabBar screen="assessment" label="Assessment views" />
      {tab === "summary" && <Summary ctx={ctx} t={t} A={A} />}
      {tab === "stress" && <StressView ctx={ctx} t={t} A={A} />}
      {tab === "risks" && <Risks t={t} A={A} />}
      <Committee open={committee} onClose={() => set({ committee: false })} ctx={ctx} t={t} A={A} />
    </>
  );
};

type A = ReturnType<typeof assess>;

const Summary = ({ ctx, t, A }: { ctx: Ctx; t: Target; A: A }) => {
  const ws = ctx.ws;
  const { R, a, ST } = A;
  const act = useActions();
  const intl = "Revenue outside " + ctx.homeName;
  const fin = [
    ["Group revenue", m1(ctx.g.rev), m1(R.revPF)],
    ["Post-synergy EBITDA", m1(ctx.g.ebitda), m1(R.ePost)],
    ["EBITDA margin (post-synergy)", pc(R.m0), pc(R.mPost)],
    ["Recurring revenue", pc(R.rec0P), pc(R.recPct)],
    [intl, pc(R.intl0), pc(R.intl)],
    ["Enterprise value → equity price", m1(R.evK), R.equity == null ? "equity unknown" : m1(R.equity)],
    ["Total investment · budget used", m1(R.inv), pc0(R.budUse)],
  ];
  const syn = [
    ["Cost synergies (run-rate)", a.cs == null ? "Not assessed" : m1(a.cs)],
    ["Revenue synergies × " + a.margin + "% margin", a.rs == null ? "Not assessed" : m1(a.rs) + " → " + m1((a.rs * a.margin) / 100)],
    ["Total EBITDA synergies", m1(R.syn)],
    ["Time to run-rate", a.years + (a.years === 1 ? " year" : " years")],
  ];
  const vscale = ST ? Math.max(ST.maxEV, ST.ev) * 1.15 || 1 : 1;
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1.3fr_1fr]">
      <div className="space-y-4">
        <Panel title="Acquisition thesis" note={t.dir || t.sub}>
          <p className="text-[13px] leading-relaxed">{t.thesis || "No acquisition thesis recorded yet. Edit the target to add one."}</p>
        </Panel>
        <Panel title="Objective scorecard" note={"Weighted gap closed " + (R.close == null ? "—" : pc0(R.close))}>
          {!A.objs.length ? (
            <p className="text-muted">No objectives set. Add them in Group Profile.</p>
          ) : (
            <ul className="divide-y divide-line">
              {A.objs.map((o) => (
                <li key={o.id} className="flex items-start justify-between gap-3 py-2">
                  <div>
                    <div className="font-medium">{o.text}</div>
                    <div className="num text-[11px] text-muted">{o.det}</div>
                  </div>
                  <span className={cx("chip shrink-0", OBJ_TONE[o.tone])}>{o.st}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Financial implications" bodyClass="p-0">
          <table className="tbl">
            <thead>
              <tr>
                <th />
                <th className="text-right">Before</th>
                <th className="text-right">After</th>
              </tr>
            </thead>
            <tbody>
              {fin.map((r) => (
                <tr key={r[0]}>
                  <td>{r[0]}</td>
                  <td className="text-right">
                    <Val v={r[1]} />
                  </td>
                  <td className="text-right font-medium">
                    <Val v={r[2]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <div className="grid gap-4 md:grid-cols-2">
          <Panel title="Valuation assessment" note={ST ? "Current stress case" : ""}>
            {!ST ? (
              <p className="text-muted">Needs a valuation and EBITDA.</p>
            ) : (
              <div className="space-y-2">
                {[
                  ["EV", ST.ev, "#1E3A5F"],
                  ["Max EV", ST.maxEV, "#0F766E"],
                ].map(([l, v, c]) => (
                  <div key={l as string} className="grid grid-cols-[52px_1fr_60px] items-center gap-2">
                    <span className="text-[11.5px] text-muted">{l}</span>
                    <div className="h-3 rounded-sm bg-[#EEF1F4]">
                      <div className="h-full rounded-sm" style={{ width: `${((v as number) / vscale) * 100}%`, background: c as string }} />
                    </div>
                    <span className="num text-right text-[12px]">{m1(v as number)}</span>
                  </div>
                ))}
                <p className={cx("text-[12.5px] font-medium", ST.head >= 0 ? "text-teal" : "text-red-dk")}>
                  {ST.head >= 0 ? "Price sits " + m1(ST.head) + " below the illustrative maximum" : "Price exceeds the illustrative maximum by " + m1(-ST.head)}
                </p>
                <dl className="grid grid-cols-2 gap-1 text-[12px]">
                  <dt className="text-muted">Headline multiple</dt>
                  <dd className="num text-right">{xx(R.head)}</dd>
                  <dt className="text-muted">Synergy-adjusted</dt>
                  <dd className="num text-right">{xx(R.synAdj)}</dd>
                  <dt className="text-muted">Effective (stressed)</dt>
                  <dd className="num text-right">{xx(ST.eff)}</dd>
                  <dt className="text-muted">Equity price</dt>
                  <dd className="num text-right">{R.equity == null ? "Unknown" : m1(R.equity + (ST.ev - R.ev))}</dd>
                </dl>
              </div>
            )}
          </Panel>
          <Panel title="Expected synergies">
            <dl className="space-y-1.5 text-[12.5px]">
              {syn.map(([l, v]) => (
                <div key={l} className="flex justify-between gap-2">
                  <dt className="text-muted">{l}</dt>
                  <dd className={cx("num", v === "Not assessed" && "text-amber-dk")}>{v}</dd>
                </div>
              ))}
            </dl>
            {t.synNote && <p className="mt-2 text-[11.5px] text-muted">{t.synNote}</p>}
          </Panel>
        </div>
      </div>
      <Panel title="Management recommendation" className="xl:sticky xl:top-4">
        <div className="rounded border border-line bg-surface p-3">
          <div className="label">Indicative signal · {scenLabel(A.scen)}</div>
          <div className="mt-1 text-[16px] font-semibold" style={{ color: signalFg(A.signal) }}>
            {A.signal}
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">{A.why}</p>
        </div>
        <div className="label mt-4 mb-2">Your recommendation</div>
        <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Management recommendation">
          {REC_CHOICES.map((r) => {
            const on = A.choice === r;
            const [bg, fg] = recCol(r);
            return (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={on}
                className="rounded border px-2 py-2 text-[12px] font-medium"
                style={{ background: on ? bg : "#fff", color: on ? fg : "#17212F", borderColor: on ? bg : "#D5DBE3" }}
                onClick={() => act.update((w) => ({ ...w, rec: { ...w.rec, [t.id]: r as RecChoice } }))}
              >
                {r}
              </button>
            );
          })}
        </div>
        {A.override && <Note className="mt-3">This recommendation overrides the indicative signal ({A.signal}). Record the rationale below.</Note>}
        <label className="mt-4 block">
          <span className="label mb-1 block">Conditions and rationale</span>
          <textarea
            className="input"
            rows={5}
            value={A.notes}
            placeholder="Conditions to proceed, price limits, diligence gates…"
            onChange={(e) => {
              const v = e.target.value;
              act.update((w) => ({ ...w, notes: { ...w.notes, [t.id]: v } }));
            }}
          />
        </label>
      </Panel>
    </div>
  );
};

const scenLabel = (s: string) => (s === "custom" ? "Custom case" : s === "down" ? "Downside case" : s === "up" ? "Upside case" : "Base case");

const StressView = ({ ctx, t, A }: { ctx: Ctx; t: Target; A: A }) => {
  const ws = ctx.ws;
  const act = useActions();
  const set = useUI((s) => s.set);
  const { ST } = A;
  const h = ws.hurdle / 100;
  const sx = A.stress;
  // Stress belongs to this target only, so changing it never moves another target's signal.
  const setStress = (k: keyof Stress, v: number) => {
    act.update((w) => ({ ...w, stressBy: { ...w.stressBy, [t.id]: { stress: { ...targetStress(w, t.id).stress, [k]: v }, scen: "custom" } } }));
    set({ activeScen: null });
  };
  const SS: { k: keyof Stress; label: string; range: [number, number]; limits: [number, number]; step: number; fmt: (v: number) => string; note: string }[] = ST
    ? [
        { k: "syn", label: "Synergy realisation", range: [0, 150], limits: [0, 300], step: 5, fmt: (v) => v + "% of plan", note: "Applies to cost and revenue synergies" },
        { k: "attr", label: "Customer attrition (target revenue)", range: [0, 30], limits: [0, 100], step: 1, fmt: (v) => v + "%", note: tv(t, "rev") == null ? "Needs target revenue to apply" : "Lost EBITDA at a " + ws.rules.attrMargin + "% contribution margin (set in investment policy): " + m1(ST.lostE) },
        { k: "norm", label: "EBITDA normalisation adjustment", range: [-30, 0], limits: [-90, 50], step: 1, fmt: (v) => v + "%", note: "Diligence finds lower EBITDA, but price stays on vendor figure" },
        { k: "integ", label: "Integration cost overrun", range: [0, 100], limits: [-50, 400], step: 5, fmt: (v) => (v >= 0 ? "+" : "") + v + "%", note: "Integration costs " + m1(ST.integ) },
        { k: "val", label: "Acquisition valuation change", range: [-10, 30], limits: [-60, 150], step: 1, fmt: (v) => (v > 0 ? "+" : "") + v + "%", note: "Competitive auction or price chip · EV " + m1(ST.ev) },
      ]
    : [];
  const scale = ST ? Math.max(h, ST.yld || 0) * 1.35 || 1 : 1;
  const yc = ST && ST.yld != null ? (ST.yld >= h ? "#0F766E" : ST.yld >= h * 0.85 ? "#C2793A" : "#A3480F") : "#7A8797";
  return (
    <div className="space-y-4">
      {!ST && <Note>A valuation and EBITDA are needed to run the stress test. Missing: {A.miss.join(", ")}.</Note>}
      <div className="grid items-start gap-4 xl:grid-cols-[1fr_1fr]">
        <Panel
          title="Stress assumptions"
          note={scenLabel(A.scen) + " · " + shortName(t) + " only"}
          actions={
            <div className="inline-flex overflow-hidden rounded border border-line-2" role="group" aria-label="Preset cases">
              {CASES.map(([k, l], i) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={A.scen === k}
                  className={cx("px-3 py-1 text-[12px] font-medium", i && "border-l border-line-2", A.scen === k ? "bg-navy text-white" : "bg-white")}
                  onClick={() => {
                    act.update((w) => ({ ...w, stressBy: { ...w.stressBy, [t.id]: { stress: { ...PRESETS[k] }, scen: k } } }));
                    set({ activeScen: null });
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
          }
        >
          <div className="space-y-4">
            <p className="text-[11.5px] text-muted">
              Stress settings apply to {displayName(t)} only. The hurdle rate and decision rules below are group policy and apply to every target.
            </p>
            {SS.map((x) => (
              <SliderField
                key={x.k}
                id={`st-${x.k}`}
                label={x.label}
                value={sx[x.k]}
                range={x.range}
                limits={x.limits}
                step={x.step}
                fmt={(v) => x.fmt(v ?? 0)}
                note={x.note}
                onChange={(v) => v != null && setStress(x.k, v)}
              />
            ))}
          </div>
        </Panel>
        <Panel title="Outputs">
          {!ST ? (
            <p className="text-muted">—</p>
          ) : (
            <div className="space-y-4">
              <dl className="grid grid-cols-2 gap-3">
                {[
                  ["EBITDA contribution", m1(ST.contrib)],
                  ["Total investment", m1(ST.inv)],
                ].map(([l, v]) => (
                  <div key={l} className="rounded border border-line px-3 py-2">
                    <dt className="label">{l}</dt>
                    <dd className="num mt-1 text-[18px]">{v}</dd>
                  </div>
                ))}
              </dl>
              <div>
                <div className="flex items-baseline justify-between">
                  <span className="label">Run-rate EBITDA yield</span>
                  <span className="num text-[20px] font-medium" style={{ color: yc }}>
                    {pc(ST.yld)}
                  </span>
                </div>
                <div className="relative mt-1.5 h-3 rounded-sm bg-[#EEF1F4]">
                  <div className="h-full rounded-sm" style={{ width: `${Math.max(0, Math.min(100, ((ST.yld || 0) / scale) * 100))}%`, background: yc }} />
                  <div className="absolute -top-1 h-5 w-0.5 bg-ink" style={{ left: `${Math.min(99, (h / scale) * 100)}%` }} title={"Hurdle " + ws.hurdle + "%"} />
                </div>
                <div className="mt-1 text-[11px] text-muted">
                  Hurdle {ws.hurdle}% · contribution ÷ (investment {m1(ST.inv)} + synergy ramp-up {m1(ST.ramp)})
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-3">
                <div className="rounded border border-[#CFE8E2] bg-tint px-3 py-2">
                  <dt className="label !text-teal">Illustrative maximum EV</dt>
                  <dd className="num mt-1 text-[18px] text-teal-dk">{m1(ST.maxEV)}</dd>
                </div>
                <div className="rounded border border-line px-3 py-2">
                  <dt className="label">Headroom vs price</dt>
                  <dd className={cx("num mt-1 text-[18px]", ST.head >= 0 ? "text-teal" : "text-red-dk")}>{fmtHead(ST.head)}</dd>
                </div>
              </dl>
            </div>
          )}
        </Panel>
      </div>
      {ST && (
        <Panel title="Scenario table" bodyClass="p-0">
          <table className="tbl">
            <thead>
              <tr>
                <th>Case</th>
                <th className="text-right">Yield vs {ws.hurdle}% hurdle</th>
                <th className="text-right">Maximum EV</th>
                <th className="text-right">Headroom</th>
              </tr>
            </thead>
            <tbody>
              {A.cases.map(({ k, l, r }) => (
                <tr key={k} className={A.scen === k ? "bg-tint-2" : ""}>
                  <td className="font-medium">{l}</td>
                  <td className={cx("num text-right", r && r.yld != null && r.yld >= h ? "text-teal" : "text-red-dk")}>{r ? pc(r.yld) : "—"}</td>
                  <td className="num text-right">{r ? m1(r.maxEV) : "—"}</td>
                  <td className={cx("num text-right", r && r.head >= 0 ? "text-teal" : "text-red-dk")}>{r ? fmtHead(r.head) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
      <Policy ctx={ctx} A={A} />
      <p className="text-[11.5px] text-muted">
        A pre-tax screening heuristic, not a DCF or IRR. Yield is run-rate EBITDA contribution (after stress) divided by total investment plus the synergy ramp-up: the
        synergy EBITDA not yet earned while synergies build to run-rate, charged once. Maximum EV is the price at which that yield equals the hurdle. Price stays on the
        vendor&apos;s EBITDA; only the contribution is stressed.
      </p>
    </div>
  );
};

/** Group investment policy: hurdle and the thresholds behind the indicative signal, editable and shown as rules. */
const Policy = ({ ctx, A }: { ctx: Ctx; A: A }) => {
  const ws = ctx.ws;
  const act = useActions();
  const R = ws.rules;
  const setRule = (k: keyof DecisionRules, v: number | null) => {
    if (v == null) return;
    act.update((w) => {
      const r = { ...w.rules, [k]: v };
      // Keep the two gap thresholds in order: conditional can't exceed proceed.
      if (k === "proceedGap" && r.conditionalGap > v) r.conditionalGap = v;
      if (k === "conditionalGap" && r.proceedGap < v) r.proceedGap = v;
      return { ...w, rules: r };
    });
  };
  const fields: { k: keyof DecisionRules | "hurdle"; label: string; note: string; lim: [number, number] }[] = [
    { k: "hurdle", label: "Hurdle rate (run-rate EBITDA yield)", note: "Set by finance relative to the cost of capital", lim: [1, 60] },
    { k: "proceedGap", label: "Gap closed to Proceed", note: "Share of the weighted strategic gap", lim: [0, 100] },
    { k: "conditionalGap", label: "Gap closed to Proceed with conditions", note: "Must not exceed the Proceed threshold", lim: [0, 100] },
    { k: "nearMiss", label: "Near miss on price", note: "Yield at least this share of the hurdle is Defer, not Reject", lim: [0, 100] },
    { k: "attrMargin", label: "Margin lost on churned revenue", note: "Used by the customer attrition stress", lim: [0, 100] },
  ];
  const rules: [Signal, string][] = [
    ["Proceed", "Yield ≥ " + ws.hurdle + "% and closes ≥ " + R.proceedGap + "% of the gap"],
    ["Proceed subject to conditions", "Yield ≥ " + ws.hurdle + "% and closes ≥ " + R.conditionalGap + "% of the gap"],
    ["Defer", "Yield ≥ " + ws.hurdle + "% but closes < " + R.conditionalGap + "%; or yield ≥ " + R.nearMiss + "% of the hurdle; or closes ≥ " + R.proceedGap + "% but over-priced"],
    ["Reject", "Below the hurdle with limited strategic contribution"],
  ];
  return (
    <Panel title="Investment policy · all targets" note="Agree these once so every deal faces the same test">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-2.5">
          {fields.map((f) => (
            <div key={f.k} className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[12.5px] font-medium">{f.label}</div>
                <div className="text-[11px] text-muted">{f.note}</div>
              </div>
              <span className="flex items-center gap-1.5">
                <NumberBox
                  label={f.label}
                  value={f.k === "hurdle" ? ws.hurdle : R[f.k]}
                  min={f.lim[0]}
                  max={f.lim[1]}
                  onChange={(v) => (f.k === "hurdle" ? v != null && act.patch({ hurdle: v }) : setRule(f.k, v))}
                />
                <span className="text-muted">%</span>
              </span>
            </div>
          ))}
        </div>
        <div>
          <div className="label mb-2">How the indicative signal is decided</div>
          <table className="tbl">
            <tbody>
              {rules.map(([sig, rule]) => (
                <tr key={sig} className={A.signal === sig ? "bg-tint-2" : ""}>
                  <td className="font-medium whitespace-nowrap" style={{ color: signalFg(sig) }}>
                    {sig}
                  </td>
                  <td className="text-[12px]">{rule}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-muted">The highlighted row is this target in its current stress case. The signal informs the recommendation; management makes the call.</p>
        </div>
      </div>
    </Panel>
  );
};

const Risks = ({ t, A }: { t: Target; A: A }) => (
  <div className="grid gap-4 lg:grid-cols-3">
    <Panel title="Integration considerations" note={<span style={{ color: cxColour(t.cx) }}>Complexity: {t.cx || "Not assessed"}</span>}>
      <ul className="list-disc space-y-1.5 pl-4 text-[12.5px]">
        {A.integ.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </Panel>
    <Panel title="Principal risks">
      <ul className="list-disc space-y-1.5 pl-4 text-[12.5px]">
        {A.risks.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </Panel>
    <Panel title="Outstanding diligence questions">
      <ul className="list-decimal space-y-1.5 pl-4 text-[12.5px]">
        {A.dd.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </Panel>
  </div>
);

const srcOf = (x: Target) =>
  (x.source || "Manual entry") + (x.created > 1e12 ? " · added " + fmtDate(x.created) : "") + (x.updated ? " · updated " + fmtDate(x.updated) : "");

/** Small heading used on the committee sheet. */
const CH = ({ children }: { children: React.ReactNode }) => <div className="label mb-1.5">{children}</div>;

const Committee = ({ open, onClose, ctx, t, A }: { open: boolean; onClose: () => void; ctx: Ctx; t: Target; A: A }) => {
  const ws = ctx.ws;
  const notify = useWorkspace((s) => s.notify);
  const { R } = A;
  const down = A.cases.find((c) => c.k === "down")?.r ?? null;
  const base = A.cases.find((c) => c.k === "base")?.r ?? null;
  const evCaps = ctx.caps.filter((c) => c.ev.basis === "evidence").length;
  const [bg, fg] = recCol(A.choice);
  const headline = committeeHeadline({ name: displayName(t), base, down, hurdlePct: ws.hurdle, close: R.close, missing: A.miss });
  const why = whyList(A.objs);
  const mustBeTrue = conditionList(A.notes, A.dd);
  const h = ws.hurdle / 100;
  const tone = (ok: boolean | null) => (ok == null ? "text-ink" : ok ? "text-teal-dk" : "text-red-dk");
  const kpis = [
    { l: "Price (EV)", v: m1(R.evK), sub: base ? "Walk-away " + m1(base.maxEV) : "Walk-away price unknown", ok: base ? base.head >= 0 : null },
    { l: "Run-rate yield", v: pc(base?.yld ?? R.yld), sub: "Hurdle " + ws.hurdle + "%" + (down ? " · downside " + pc(down.yld) : ""), ok: base?.yld != null ? base.yld >= h : null },
    { l: "Strategic gap closed", v: R.close == null ? "—" : pc0(R.close), sub: t.dir || t.sub || "", ok: null },
  ];
  const fin = [
    ["Pro forma revenue", m1(R.revPF)],
    ["Post-synergy EBITDA", m1(R.ePost) + " · " + pc(R.mPost) + " margin"],
    ["Recurring revenue", pc(R.rec0P) + " → " + pc(R.recPct)],
    ["Enterprise value", m1(R.evK)],
    ["Equity purchase price", R.equity == null ? "Unknown (net debt)" : m1(R.equity)],
    ["Total investment", m1(R.inv) + (R.budUse != null ? " · " + pc0(R.budUse) + " of budget" : "")],
    ["Headline / synergy-adjusted multiple", xx(R.head) + " / " + xx(R.synAdj)],
    ["Synergy ramp-up charged", m1(R.ramp)],
  ];
  const quality =
    "Source: " +
    srcOf(t) +
    ". " +
    (A.est ? A.est + " estimated figure(s). " : "All core figures confirmed. ") +
    (A.miss.length ? "Unknown: " + A.miss.join(", ") + ". " : "") +
    evCaps +
    " of " +
    ctx.caps.length +
    " capability scores evidence-based; the rest are management judgement.";
  const print = () => {
    try {
      window.print();
    } catch {
      notify("Printing isn't available in this browser.");
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Committee summary"
      sub="Page 1 is the decision; page 2 is the supporting detail. A4."
      width={860}
      footer={
        <>
          <span className="text-[11.5px] text-muted">Only the sheet is printed.</span>
          <button type="button" className="btn btn-primary" onClick={print}>
            Print / save as PDF
          </button>
        </>
      }
    >
      <article id="committee-sheet" className="mx-auto max-w-[760px] bg-white text-[12px] leading-snug">
        {/* ---------- Page 1: the decision ---------- */}
        <section className="committee-page">
          <div className="flex items-center justify-between gap-3 text-[10.5px] text-muted">
            <span>
              {ws.group.name || "Your acquiring group"} · Investment committee · {todayLong()}
            </span>
            {t.demo && <span className="font-semibold text-amber-dk">FICTIONAL DEMO DATA</span>}
          </div>
          <header className="mt-3 border-b-2 border-navy pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded px-3 py-1.5 text-[13px] font-semibold tracking-wide uppercase" style={{ background: bg, color: fg }}>
                {A.choice}
              </span>
              <h1 className="text-[22px] font-semibold">{displayName(t)}</h1>
            </div>
            <p className="mt-3 text-[15px] leading-relaxed font-medium">{headline}</p>
          </header>

          <div className="mt-4 grid grid-cols-3 gap-3">
            {kpis.map((k) => (
              <div key={k.l} className="rounded border border-line px-3 py-2.5">
                <div className="label">{k.l}</div>
                <div className={cx("num mt-1 text-[24px] leading-none font-medium", tone(k.ok))}>{k.v}</div>
                <div className="mt-1.5 text-[11px] text-muted">{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-6">
            <section>
              <CH>Why</CH>
              <ul className="list-disc space-y-1 pl-4 text-[12.5px]">
                {why.map((x) => (
                  <li key={x}>{x}</li>
                ))}
                {!why.length && <li className="text-muted">No objective is clearly delivered by this deal.</li>}
              </ul>
            </section>
            <section>
              <CH>What must be true</CH>
              <ul className="list-disc space-y-1 pl-4 text-[12.5px]">
                {mustBeTrue.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </section>
          </div>

          {down && (
            <p className={cx("mt-5 rounded border px-3 py-2 text-[12.5px]", (down.yld ?? -1) >= h ? "border-[#CFE8E2] bg-tint text-teal-dk" : "border-[#F0D9BF] bg-amber-tint text-amber-dk")}>
              <strong>Downside case:</strong> {pc(down.yld)} yield against the {ws.hurdle}% hurdle; worth {m1(down.maxEV)}. Assumes {PRESETS.down.syn}% of synergies, {PRESETS.down.attr}% customer attrition, EBITDA {Math.abs(PRESETS.down.norm)}% lower, integration{" "}
              {PRESETS.down.integ}% over budget and a {PRESETS.down.val}% higher price.
            </p>
          )}
          <p className="mt-3 text-[10.5px] text-muted">
            Model signal: {A.signal} ({scenLabel(A.scen).toLowerCase()}). Pre-tax screening view, not a DCF. Supporting detail on page 2.
          </p>
        </section>

        {/* ---------- Page 2: appendix ---------- */}
        <section className="committee-appendix mt-8 border-t-2 border-dashed border-line-2 pt-5">
          <div className="label mb-3 !text-ink">Appendix · supporting detail</div>
          <section>
            <CH>Thesis{t.dir ? " · " + t.dir : ""}</CH>
            <p>{t.thesis || "No acquisition thesis recorded yet."}</p>
          </section>
          <div className="mt-4 grid grid-cols-2 gap-5">
            <section>
              <CH>Objective scorecard · {R.close == null ? "—" : pc0(R.close)} of weighted gap closed</CH>
              <ul className="space-y-0.5">
                {A.objs.map((o) => (
                  <li key={o.id} className="flex justify-between gap-2">
                    <span>{o.text}</span>
                    <span className={cx("chip !px-1.5 !py-0 !text-[10px]", OBJ_TONE[o.tone])}>{o.st}</span>
                  </li>
                ))}
                {!A.objs.length && <li className="text-muted">No objectives set.</li>}
              </ul>
            </section>
            <section>
              <CH>Base-case financials</CH>
              <dl className="space-y-0.5">
                {fin.map(([l, v]) => (
                  <div key={l} className="flex justify-between gap-2">
                    <dt className="text-muted">{l}</dt>
                    <dd className="num text-right">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
          {A.ST && (
            <section className="mt-4">
              <CH>Stress test · hurdle {ws.hurdle}%</CH>
              <table className="w-full">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="font-medium">Case</th>
                    <th className="text-right font-medium">Yield</th>
                    <th className="text-right font-medium">Walk-away EV</th>
                    <th className="text-right font-medium">Headroom</th>
                  </tr>
                </thead>
                <tbody>
                  {A.cases.map(({ k, l, r }) => (
                    <tr key={k} className="border-t border-line">
                      <td>{l}</td>
                      <td className="num text-right">{r ? pc(r.yld) : "—"}</td>
                      <td className="num text-right">{r ? m1(r.maxEV) : "—"}</td>
                      <td className="num text-right">{r ? fmtHead(r.head) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          <div className="mt-4 grid grid-cols-2 gap-5">
            <section>
              <CH>Principal risks</CH>
              <ul className="list-disc pl-4">
                {A.risks.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </section>
            <section>
              <CH>Diligence priorities</CH>
              <ol className="list-decimal pl-4">
                {A.dd.slice(0, 6).map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ol>
            </section>
          </div>
          <section className="mt-4">
            <CH>Conditions and rationale (as recorded)</CH>
            <p className="whitespace-pre-wrap">{A.notes || "No conditions recorded."}</p>
            <p className="mt-1 text-muted">{A.why}</p>
          </section>
          <footer className="mt-4 border-t border-line pt-2 text-[10px] text-muted">
            Data quality: {quality} Method: pre-tax run-rate EBITDA yield, charging the synergy ramp-up; not a DCF or IRR. Signal rules: Proceed at ≥ {ws.rules.proceedGap}% of
            the gap closed, conditions at ≥ {ws.rules.conditionalGap}%, against a {ws.hurdle}% hurdle.
          </footer>
        </section>
      </article>
    </Modal>
  );
};
