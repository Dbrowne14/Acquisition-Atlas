"use client";
import { useState } from "react";
import { ladderOf, objectiveScorecard, stressTest, targetStress } from "@/lib/calc/assessment";
import { afterOne, closedList, gapOf, targetCap } from "@/lib/calc/capability";
import { div, dm, dpt, m1, pc, pc0, sub, uid, unit, xx } from "@/lib/calc/format";
import { mixFor, recurringMix, simulate, type Ctx, type SimResult } from "@/lib/calc/simulate";
import { assumptionsFor, dealV, defaultAssumptions, displayName, missingFor, normE, shortName, targetEV, targetMult, tv } from "@/lib/calc/target";
import { PAL, SECPAL } from "@/lib/model/constants";
import type { DealAssumptions, Target } from "@/lib/model/types";
import { useActions, useCtx, useGo, useSelection, useTab } from "@/lib/hooks/useApp";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { Drawer } from "@/components/ui/Dialog";
import { Ladder } from "@/components/ui/Ladder";
import { TabBar } from "@/components/ui/TabBar";
import { BeforeAfter, cx, Note, OBJ_TONE, Panel, SliderField, StackedBar, Val } from "@/components/ui/primitives";

/** Colour for a change: positive is good unless `good` is false. */
const dk = (v: number | null, good = true) =>
  v == null ? "text-[#7A8797]" : v > 0.0005 ? (good ? "text-teal" : "text-amber-dk") : v < -0.0005 ? (good ? "text-amber-dk" : "text-teal") : "text-[#7A8797]";
const names = (a: string[]) => (a.length ? a.join(", ") : "None");

export const SimulatorScreen = () => {
  const [tab] = useTab("simulator");
  const ctx = useCtx();
  const ws = ctx.ws;
  const { t, tc } = useSelection();
  const ui = useUI();
  const set = ui.set;
  const go = useGo();
  const modified = !!(t && ws.assump[t.id] && Object.keys(ws.assump[t.id]).length);
  const pins = (ws.pins || []).map((id) => ws.targets.find((x) => x.id === id)).filter((x): x is Target => !!x);
  const quick = pins.length ? pins : ws.targets.slice(0, 3);
  const compare = ui.compare && !!t && !!tc;

  if (!t)
    return (
      <Panel>
        <p className="font-medium">No target to simulate</p>
        <p className="mt-1 text-muted">Add a target in the Target Universe first.</p>
        <button type="button" className="btn btn-primary mt-3" onClick={() => go("targets")}>
          Go to Target Universe
        </button>
      </Panel>
    );

  return (
    <>
      <div className="panel mb-4 flex flex-wrap items-center gap-2 px-3 py-2.5">
        <span className="label mr-1">Target</span>
        {quick.map((x) => {
          const on = x.id === t.id;
          return (
            <button
              key={x.id}
              type="button"
              aria-pressed={on}
              className={cx("btn", on && "btn-teal")}
              onClick={() => set({ sel: x.id, activeScen: null })}
            >
              {shortName(x)} <span className={cx("text-[11px]", on ? "text-[#CFE8E2]" : "text-muted")}>{x.sub}</span>
            </button>
          );
        })}
        <select className="input !w-auto max-w-[300px]" aria-label="All targets" value={t.id} onChange={(e) => set({ sel: e.target.value, activeScen: null })}>
          {ws.targets.map((x) => (
            <option key={x.id} value={x.id}>
              {displayName(x)} · {x.sub || "—"} · {targetEV(x) == null ? "EV unknown" : m1(targetEV(x))}
            </option>
          ))}
        </select>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" className={cx("btn", ui.compare && "btn-primary")} disabled={!tc} onClick={() => set({ compare: !ui.compare })} aria-pressed={ui.compare}>
            {ui.compare ? "Exit comparison" : "Compare side by side"}
          </button>
          {ui.compare && tc && (
            <>
              <span className="text-muted">versus</span>
              <select className="input !w-auto max-w-[240px]" aria-label="Compare with" value={tc.id} onChange={(e) => set({ cmp: e.target.value })}>
                {ws.targets
                  .filter((x) => x.id !== t.id)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {displayName(x)} · {x.sub || "—"}
                    </option>
                  ))}
              </select>
            </>
          )}
        </span>
      </div>

      {compare && tc ? (
        <Compare ctx={ctx} t={t} tc={tc} />
      ) : (
        <>
          <TabBar
            screen="simulator"
            label="Simulator views"
            right={
              <>
                <button type="button" className="btn" onClick={() => set({ assumOpen: true })}>
                  Adjust assumptions
                  {modified && <span className="chip !py-0 bg-amber-tint text-amber-dk">modified</span>}
                </button>
                <button type="button" className="btn btn-primary" onClick={() => go("assessment")}>
                  Assess investment →
                </button>
              </>
            }
          />
          <Single ctx={ctx} t={t} tab={tab} />
        </>
      )}
      <AssumptionsDrawer ctx={ctx} t={t} />
    </>
  );
};

const MissingBanner = ({ ctx, t, R }: { ctx: Ctx; t: Target; R: SimResult }) => {
  const set = useUI((s) => s.set);
  const go = useGo();
  const miss = missingFor(t);
  const setup = ctx.g.rev == null || ctx.g.ebitda == null;
  return (
    <div className="mb-4 space-y-2">
      {(miss.length > 0 || setup) && (
        <Note>
          {setup && "Acquiring group revenue and EBITDA aren't set, so pro forma figures can't be calculated. "}
          {miss.length > 0 && displayName(t) + " is missing " + miss.join(", ") + ". Affected outputs show “—”; unknown values are never treated as zero."}
          <span className="ml-2 inline-flex gap-2">
            {miss.length > 0 && (
              <button type="button" className="font-semibold underline" onClick={() => set({ wizard: { mode: "edit", step: 1, draft: JSON.parse(JSON.stringify(t)), err: "" } })}>
                Complete target data
              </button>
            )}
            {setup && (
              <button type="button" className="font-semibold underline" onClick={() => go("profile", "edit")}>
                Set up group
              </button>
            )}
          </span>
        </Note>
      )}
      {R.na.length > 0 && <Note tone="grey">Not yet assessed (excluded, shown as zero synergy/cost): {R.na.join(", ")}.</Note>}
      {R.usedReported.length > 0 && <Note tone="grey">Using reported EBITDA because normalised EBITDA is unknown.</Note>}
    </div>
  );
};

const Single = ({ ctx, t, tab }: { ctx: Ctx; t: Target; tab: string }) => {
  const R = simulate(ctx, [t]);
  return (
    <>
      <MissingBanner ctx={ctx} t={t} R={R} />
      {tab === "overview" && <SimOverview ctx={ctx} t={t} R={R} />}
      {tab === "financials" && <Financials ctx={ctx} t={t} R={R} />}
      {tab === "mix" && <Mix ctx={ctx} t={t} R={R} />}
      {tab === "scenarios" && <Scenarios ctx={ctx} t={t} />}
    </>
  );
};

const SimOverview = ({ ctx, t, R }: { ctx: Ctx; t: Target; R: SimResult }) => {
  const { g, caps, disc } = ctx;
  const intl = "Revenue outside " + ctx.homeName;
  const before = [
    { l: "Revenue", v: m1(g.rev) },
    { l: "EBITDA margin", v: pc(R.m0) },
    { l: "Recurring revenue", v: pc(R.rec0P) },
    { l: intl, v: pc(R.intl0) },
  ];
  const after = [
    { l: "Revenue", v: m1(R.revPF), d: dm(sub(R.revPF, g.rev)), c: "text-teal" },
    { l: "EBITDA margin · standalone", v: pc(R.mPF), d: dpt(sub(R.mPF, R.m0)), c: dk(sub(R.mPF, R.m0)) },
    { l: "Recurring revenue", v: pc(R.recPct), d: dpt(sub(R.recPct, R.rec0P)), c: dk(sub(R.recPct, R.rec0P)) },
    { l: intl, v: pc(R.intl), d: dpt(sub(R.intl, R.intl0)), c: dk(sub(R.intl, R.intl0)) },
  ];
  const added = caps.filter((c) => closedList([t], c, disc) > 0).map((c) => c.name + " +" + closedList([t], c, disc).toFixed(1));
  const rem = caps.filter((c) => gapOf(c) > 0 && afterOne(t, c, disc) < c.des).map((c) => c.name);
  const newC = caps.filter((c) => c.cur < 2 && afterOne(t, c, disc) >= 3).map((c) => c.name);
  const ov = caps.filter((c) => targetCap(t, c) >= 2.5 && c.cur >= 3).map((c) => c.name);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Today vs pro forma" note={"Group today and with " + displayName(t)}>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <div className="label mb-2">Today</div>
              <dl className="space-y-2.5">
                {before.map((k) => (
                  <div key={k.l} className="flex items-baseline justify-between gap-2 border-b border-line pb-2">
                    <dt className="text-[12px] text-muted">{k.l}</dt>
                    <dd>
                      <Val v={k.v} className="text-[15px]" />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <div className="label mb-2 !text-teal">Pro forma</div>
              <dl className="space-y-2.5">
                {after.map((k) => (
                  <div key={k.l} className="flex items-baseline justify-between gap-2 border-b border-line pb-2">
                    <dt className="text-[12px] text-muted">{k.l}</dt>
                    <dd className="text-right">
                      <Val v={k.v} className="text-[15px] font-medium" />
                      <span className={cx("num ml-2 text-[11.5px]", k.c)}>{k.d}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Panel>
        <Panel title="Weighted strategic gap closed">
          <div className="num text-[44px] leading-none font-medium text-teal">{R.close == null ? "—" : pc0(R.close)}</div>
          <div className="mt-2 h-2 rounded-sm bg-[#EEF1F4]">
            <div className="h-full rounded-sm bg-teal" style={{ width: `${(R.close ?? 0) * 100}%` }} />
          </div>
          <div className="mt-3 text-[13px] font-medium">{t.dir || t.sub || ""}</div>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">{t.oneLine || t.thesis || ""}</p>
        </Panel>
      </div>
      <Panel title="Capability ladder" note="Click a capability to see how its score is built">
        {caps.length ? <Ladder rows={ladderOf(ctx, [t])} tid={t.id} /> : <p className="text-muted">No capabilities defined.</p>}
      </Panel>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {[
          ["Gaps addressed", names(added)],
          ["Remaining gaps", names(rem)],
          ["Newly acquired capabilities", names(newC)],
          ["Overlap", ov.length ? names(ov) + " (counted once)" : "None"],
        ].map(([l, v]) => (
          <div key={l} className="panel px-4 py-3">
            <div className="label">{l}</div>
            <div className="mt-1 text-[12.5px]">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const Financials = ({ ctx, t, R }: { ctx: Ctx; t: Target; R: SimResult }) => {
  const a = assumptionsFor(t, ctx.ws);
  const { g } = ctx;
  const tE = a.normE;
  const rows: [string, string, string, string, string, string, boolean?][] = [
    ["Revenue", m1(g.rev), tv(t, "rev") == null ? "Unknown" : m1(tv(t, "rev")), m1(R.revPF), dm(R.rs), m1(R.revPost)],
    ["EBITDA", m1(g.ebitda), tE == null ? "Unknown" : m1(tE), m1(R.eStand), dm(R.syn), m1(R.ePost), true],
    ["EBITDA margin", pc(R.m0), pc(div(tE, tv(t, "rev"))), pc(R.mPF), dpt(sub(R.mPost, R.mPF)), pc(R.mPost)],
    ["Recurring revenue (" + unit() + ")", m1(R.rec0), tv(t, "rec") != null && tv(t, "rev") != null ? m1(R.tRec) : "Unknown", m1(R.recPF), "", m1(R.recPF)],
    ["Recurring revenue (%)", pc(R.rec0P), tv(t, "rec") == null ? "Unknown" : (tv(t, "rec") as number).toFixed(1) + "%", pc(R.recPct), "", pc(R.recPct)],
    ["Year-1 EBITDA (phased synergies)", m1(g.ebitda), "", m1(R.eStand), dm(R.y1), m1(R.y1E)],
  ];
  const tiles = [
    { l: "Enterprise value (EV)", v: m1(R.evK), n: a.mult != null ? a.mult.toFixed(2) + "x × normalised EBITDA" : R.evK != null ? "Entered EV (EBITDA ≤ 0 or unknown)" : "Needs EV or multiple" },
    { l: "Equity purchase price", v: R.equity == null ? (R.evK == null ? "—" : "Unknown") : m1(R.equity), n: R.equity != null ? "EV − net debt " + m1(R.netDebt) : "Needs net debt / cash position" },
    { l: "Total acquisition investment", v: m1(R.inv), n: "EV + fees + integration costs" },
    { l: "Headline multiple", v: xx(R.head), n: "EV ÷ standalone EBITDA" },
    { l: "Synergy-adjusted multiple", v: xx(R.synAdj), n: "EV ÷ (EBITDA + run-rate synergies)", teal: true },
    { l: "Run-rate EBITDA yield", v: pc(R.yld), n: "(EBITDA + synergies) ÷ (investment + " + m1(R.ramp) + " synergy ramp-up)" },
    { l: "Transaction fees", v: R.evK == null ? "—" : m1(R.fees), n: a.fee.toFixed(2) + "% of EV" },
    { l: "Integration costs", v: a.integ == null ? "Not assessed" : m1(R.integ), n: "One-off, years 1–2", amber: a.integ == null },
    { l: "Net debt / (cash)", v: R.ndKnown ? m1(R.netDebt) : "Unknown", n: "Settled from EV at completion" },
  ];
  const bud = g.budget;
  const over = R.inv != null && bud != null && R.inv > bud;
  const bt = Math.max(bud || 0, R.inv || 0) || 1;
  return (
    <div className="space-y-4">
      <Panel title="Pro forma P&L" note={`${unit()} · target figures normalised`} bodyClass="p-0 overflow-x-auto">
        <table className="tbl min-w-[760px]">
          <thead>
            <tr>
              <th />
              <th className="text-right">Group today</th>
              <th className="text-right">Target (normalised)</th>
              <th className="text-right">Pro forma standalone</th>
              <th className="bg-tint! text-right text-teal!">Synergies (assumed)</th>
              <th className="text-right">Pro forma post-synergy</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]}>
                <td className={cx(r[6] && "font-medium")}>{r[0]}</td>
                {r.slice(1, 6).map((v, i) => (
                  <td key={i} className={cx("text-right", i === 3 && "bg-tint text-teal", i === 4 && "font-medium")}>
                    <Val v={v as string} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="px-4 py-2.5 text-[11.5px] text-muted">{t.synNote || "Synergy assumptions are set in the panel. Record the rationale in the target profile."}</p>
      </Panel>
      <div className="grid gap-3 md:grid-cols-3">
        {tiles.map((k) => (
          <div key={k.l} className={cx("rounded border px-4 py-3", k.teal ? "border-[#CFE8E2] bg-tint" : "border-line bg-white")}>
            <div className="label">{k.l}</div>
            <div className={cx("num mt-1 text-[19px] font-medium", k.teal ? "text-teal" : k.amber ? "text-amber-dk" : k.v === "Unknown" || k.v === "—" ? "text-faint" : "text-ink")}>{k.v}</div>
            <div className="mt-0.5 text-[11px] text-muted">{k.n}</div>
          </div>
        ))}
      </div>
      <Panel title="Budget utilisation">
        {R.inv == null || bud == null ? (
          <p className="text-muted">{bud == null ? "Set an acquisition budget in Group Profile" : "Needs a valuation (EV or multiple) for " + displayName(t)}</p>
        ) : (
          <div>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className={cx("num text-[22px] font-medium", over ? "text-amber-dk" : "text-ink")}>{pc0(R.budUse)}</span>
              <span className="text-muted">
                of {m1(bud)} budget · all-in {m1(R.inv)}
              </span>
            </div>
            <div className="relative mt-2 flex h-4 overflow-hidden rounded-sm bg-[#EEF1F4]">
              <div className="bg-slate" style={{ width: `${(R.ev / bt) * 100}%` }} title={"EV " + m1(R.evK)} />
              <div className="bg-slate-3" style={{ width: `${(R.fees / bt) * 100}%` }} title={"Fees " + m1(R.fees)} />
              <div className="bg-amber" style={{ width: `${(R.integ / bt) * 100}%` }} title={"Integration " + m1(R.integ)} />
              {over && <div className="absolute top-0 h-full w-0.5 bg-ink" style={{ left: `${(bud / bt) * 100}%` }} />}
            </div>
            <div className="mt-2 flex flex-wrap gap-4 text-[11.5px] text-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-3 rounded-sm bg-slate" />
                EV {m1(R.evK)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-3 rounded-sm bg-slate-3" />
                Fees {m1(R.fees)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-3 rounded-sm bg-amber" />
                Integration {m1(R.integ)}
              </span>
            </div>
            <p className={cx("mt-2 text-[12.5px] font-medium", over ? "text-amber-dk" : "text-teal")}>
              {over ? "Exceeds the budget by " + m1(-(R.left as number)) : m1(R.left) + " left for further acquisitions"}
            </p>
          </div>
        )}
      </Panel>
    </div>
  );
};

const Mix = ({ ctx, t, R }: { ctx: Ctx; t: Target; R: SimResult }) => {
  const ws = ctx.ws;
  const recObj = ws.objs.find((o) => o.kind === "rec");
  const segObj = ws.objs.find((o) => o.kind === "segMax");
  const segNm = segObj ? ws.segs.find((x) => x.id === segObj.seg)?.name : null;
  const newGeo = ws.geos.filter((x) => !+x.v && +(t.geos?.[x.id] || 0) > 0).map((x) => x.name);
  const newSec = ws.secs.filter((x) => !+x.v && +(t.secs?.[x.id] || 0) > 0).map((x) => x.name);
  const revOK = tv(t, "rev") != null && ctx.g.rev != null;
  const why = !ctx.g.rev ? "Set group revenue in Group Profile" : tv(t, "rev") == null ? "Needs " + displayName(t) + " revenue" : "Needs recurring % for group and target";
  const mixes = [
    { title: "Revenue mix by segment", note: segNm && segObj && R.segShare0(segObj.seg) != null ? segNm + " " + pc0(R.segShare0(segObj.seg)) + " → " + pc0(R.segShare(segObj.seg)) : "", rows: mixFor(ctx, "segs", [t], PAL) },
    { title: "Geographic footprint", note: newGeo.length ? "New markets: " + newGeo.join(", ") : "No new markets", rows: mixFor(ctx, "geos", [t], PAL) },
    { title: "Recurring vs non-recurring", note: recObj ? "Target " + recObj.target + "% · after " + pc(R.recPct) : "After " + pc(R.recPct), rows: recurringMix(ctx, [t]) },
    { title: "Customer sector exposure", note: newSec.length ? "New sector: " + newSec.join(", ") : "No new sectors", rows: mixFor(ctx, "secs", [t], SECPAL) },
  ];
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {mixes.map((m) => (
        <Panel key={m.title} title={m.title} note={m.note}>
          {revOK && m.rows.length ? <BeforeAfter rows={m.rows} /> : <p className="text-muted">{why}</p>}
        </Panel>
      ))}
    </div>
  );
};

const scenarioLabel = (s: string) => (s === "custom" ? "custom stress" : s === "down" ? "downside stress" : s === "up" ? "upside stress" : "base stress");

const Scenarios = ({ ctx, t }: { ctx: Ctx; t: Target }) => {
  const ws = ctx.ws;
  const [name, setName] = useState("");
  const { activeScen, set } = useUI();
  const a = useActions();
  const remove = useWorkspace((s) => s.remove);
  const notify = useWorkspace((s) => s.notify);
  const cur = assumptionsFor(t, ws);
  const scs = ws.scenarios.filter((x) => x.tid === t.id);

  const save = () => {
    const nm = name.trim() || "Scenario " + (scs.length + 1);
    const id = uid();
    const keep: Partial<DealAssumptions> = {};
    (["mult", "normE", "cs", "rs", "margin", "integ", "fee", "years"] as const).forEach((k) => ((keep as Record<string, unknown>)[k] = cur[k]));
    a.update((w) => ({
      ...w,
      scenarios: w.scenarios.concat([
        (() => {
          const ts = targetStress(w, t.id);
          return { id, tid: t.id, name: nm, assump: keep, stress: { ...ts.stress }, scen: ts.scen, hurdle: w.hurdle, stressLabel: scenarioLabel(ts.scen), at: Date.now() };
        })(),
      ]),
    }));
    setName("");
    set({ activeScen: id });
    notify("Scenario “" + nm + "” saved");
  };

  const cols = [
    { id: "cur", name: "Current (unsaved)", assump: cur, stress: targetStress(ws, t.id).stress, hurdle: ws.hurdle },
    ...scs.map((sc) => ({ id: sc.id, name: sc.name, assump: { ...defaultAssumptions(t), ...sc.assump } as DealAssumptions, stress: sc.stress, hurdle: sc.hurdle })),
  ].map((c) => ({ c, r: simulate(ctx, [t], { [t.id]: c.assump }), st: stressTest(c.assump, tv(t, "rev"), c.stress, c.hurdle, ws.rules.attrMargin) }));
  const rows: [string, (x: (typeof cols)[number]) => string][] = [
    ["Valuation multiple", (x) => (x.c.assump.mult != null ? x.c.assump.mult.toFixed(2) + "x" : "—")],
    ["Normalised EBITDA", (x) => m1(x.c.assump.normE)],
    ["Enterprise value", (x) => m1(x.r.evK)],
    ["Equity purchase price", (x) => (x.r.equity == null ? "Unknown" : m1(x.r.equity))],
    ["Total investment", (x) => m1(x.r.inv)],
    ["Run-rate synergies (EBITDA)", (x) => m1(x.r.syn)],
    ["Post-synergy EBITDA", (x) => m1(x.r.ePost)],
    ["Synergy-adjusted multiple", (x) => xx(x.r.synAdj)],
    ["Budget used", (x) => pc0(x.r.budUse)],
    ["Stress case yield", (x) => (x.st ? pc(x.st.yld) + " vs " + x.c.hurdle + "%" : "—")],
    ["Max acceptable EV (stress case)", (x) => (x.st ? m1(x.st.maxEV) : "—")],
  ];

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[340px_1fr]">
      <Panel title="Saved scenarios" note={displayName(t)}>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input className="input" placeholder={"Scenario " + (scs.length + 1)} aria-label="Scenario name" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="btn btn-primary">
            Save current
          </button>
        </form>
        <p className="mt-1.5 text-[11px] text-muted">Saves this target&apos;s assumptions and stress case, and records the hurdle in use.</p>
        {!scs.length ? (
          <p className="mt-3 text-muted">No saved scenarios for this target yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {scs.map((sc) => {
              const on = activeScen === sc.id;
              return (
                <li key={sc.id} className={cx("rounded border p-2.5", on ? "border-teal bg-tint-2" : "border-line")}>
                  <div className="font-medium">{sc.name}</div>
                  <div className="text-[11px] text-muted">
                    {new Date(sc.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {sc.stressLabel}
                  </div>
                  <div className="mt-2 flex gap-1.5">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        // Restores this target's assumptions and stress case. The hurdle is group policy, so it is left alone.
                        a.update((w) => ({ ...w, assump: { ...w.assump, [t.id]: { ...sc.assump } }, stressBy: { ...w.stressBy, [t.id]: { stress: { ...sc.stress }, scen: sc.scen || "custom" } } }));
                        set({ activeScen: sc.id });
                        notify("Opened “" + sc.name + "”" + (sc.hurdle !== ws.hurdle ? ". It was saved at a " + sc.hurdle + "% hurdle; the group hurdle is " + ws.hurdle + "%." : ""));
                      }}
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => a.update((w) => ({ ...w, scenarios: w.scenarios.concat([{ ...JSON.parse(JSON.stringify(sc)), id: uid(), name: sc.name + " (copy)", at: Date.now() }]) }))}
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm text-amber-dk"
                      onClick={() => {
                        remove("Deleted scenario “" + sc.name + "”", (w) => ({ ...w, scenarios: w.scenarios.filter((y) => y.id !== sc.id) }));
                        if (on) set({ activeScen: null });
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <Panel title="Scenario comparison" bodyClass="p-0 overflow-x-auto">
        <table className="tbl">
          <thead>
            <tr>
              <th />
              {cols.map((x) => (
                <th key={x.c.id} className={cx("text-right", activeScen === x.c.id && "bg-[#E8F5F2]!")}>
                  {x.c.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([l, fn]) => (
              <tr key={l}>
                <td>{l}</td>
                {cols.map((x) => (
                  <td key={x.c.id} className="text-right">
                    <Val v={fn(x)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
};

const AssumptionsDrawer = ({ ctx, t }: { ctx: Ctx; t: Target }) => {
  const { assumOpen, set } = useUI();
  const a = useActions();
  const A = assumptionsFor(t, ctx.ws);
  /** Set an override for this target. An empty box (null) removes it, going back to the profile figure. */
  const setA = (k: keyof DealAssumptions, v: number | null) => {
    a.update((w) => {
      const cur = { ...(w.assump[t.id] || {}) } as Record<string, unknown>;
      if (v == null) delete cur[k];
      else cur[k] = v;
      return { ...w, assump: { ...w.assump, [t.id]: cur as Partial<DealAssumptions> } };
    });
    set({ activeScen: null });
  };
  const rptE = tv(t, "ebitdaR") ?? (normE(t) || 1);
  const rev = tv(t, "rev") || 0;
  const d = (k: "cs" | "rs" | "integ") => dealV(t, k);
  const notAssessed = (v: number | null) => (v == null ? "Not assessed" : m1(v));
  const valOK = A.normE != null && A.normE > 0 && A.mult != null;
  const fixedEV = A.mult == null && A.evFixed != null;
  const profEV = targetEV(t) ?? A.evFixed ?? 0;
  const BLANK = " Clear the box to use the target profile figure.";
  type SL = {
    h?: string;
    teal?: boolean;
    k: keyof DealAssumptions;
    label: string;
    range: [number, number];
    limits: [number, number];
    step: number;
    fmt: (v: number | null) => string;
    note: string;
    show: boolean;
    blankable?: boolean;
  };
  // Slider ranges scale with the target's size; the typed box takes anything within the limits.
  const SL: SL[] = [
    { h: "Valuation", k: "mult", label: "Acquisition valuation multiple", range: [1, 40], limits: [0.1, 200], step: 0.25, fmt: (v) => (v ?? 0).toFixed(2) + "x", note: targetMult(t) != null ? "From target profile: " + xx(targetMult(t)) + " → EV " + m1(targetEV(t)) : "", show: valOK },
    {
      h: "Valuation",
      k: "evFixed",
      label: "Enterprise value",
      range: [+(profEV * 0.5).toFixed(2), +Math.max(profEV * 1.5, profEV + 1).toFixed(2)],
      limits: [0.01, Infinity],
      step: 0.1,
      fmt: m1,
      note: "Entered EV, because EBITDA is zero, negative or unknown so no multiple applies." + BLANK,
      show: fixedEV,
      blankable: true,
    },
    {
      k: "normE",
      label: "Target normalised EBITDA",
      range: [+(rptE * 0.5).toFixed(2), +Math.max(rptE * 1.2, rptE + 0.5).toFixed(2)],
      limits: [0.01, Infinity],
      step: 0.05,
      fmt: m1,
      note: "Reported " + m1(tv(t, "ebitdaR")) + (tv(t, "ebitdaN") != null ? " · normalised " + m1(tv(t, "ebitdaN")) : " · normalised unknown") + "." + BLANK,
      show: A.normE != null && rptE > 0,
      blankable: true,
    },
    { k: "fee", label: "Transaction fees", range: [0.5, 8], limits: [0, 25], step: 0.25, fmt: (v) => (v ?? 0).toFixed(2) + "% of EV", note: "Advisory, legal, diligence and financing", show: true },
    {
      h: "Synergies · management assumptions",
      teal: true,
      k: "cs",
      label: "Annual cost synergies",
      range: [0, Math.max(2.5, Math.ceil((d("cs") || 0) * 2.5 * 2) / 2, Math.ceil(rev * 0.15))],
      limits: [0, Infinity],
      step: 0.05,
      fmt: notAssessed,
      note: (d("cs") != null ? "Target profile: " + m1(d("cs")) + (t.deal.cs.s === "e" ? " (estimate)" : "") : "Not yet assessed: move the slider or type a figure") + ".",
      show: true,
      blankable: true,
    },
    {
      k: "rs",
      label: "Annual revenue synergies",
      range: [0, Math.max(4, Math.ceil((d("rs") || 0) * 2.5), Math.ceil(rev * 0.3))],
      limits: [0, Infinity],
      step: 0.1,
      fmt: notAssessed,
      note: d("rs") != null ? "Run-rate cross-sell revenue" : "Not yet assessed: move the slider or type a figure",
      show: true,
      blankable: true,
    },
    { k: "margin", label: "Incremental margin on revenue synergies", range: [0, 90], limits: [0, 100], step: 5, fmt: (v) => v + "%", note: "Adds " + m1(((A.rs || 0) * A.margin) / 100) + " EBITDA at run-rate", show: true },
    { k: "years", label: "Synergy realisation timing", range: [1, 4], limits: [1, 10], step: 1, fmt: (v) => v + (v === 1 ? " year" : " years") + " to run-rate", note: "Year-1 realisation " + pc0(1 / A.years) + " of run-rate", show: true },
    {
      h: "One-off costs",
      k: "integ",
      label: "Integration costs",
      range: [0, Math.max(4, Math.ceil((d("integ") || 0) * 2.5), Math.ceil(rev * 0.2))],
      limits: [0, Infinity],
      step: 0.1,
      fmt: notAssessed,
      note: d("integ") != null ? "Systems, restructuring, rebranding" : "Not yet assessed: move the slider or type a figure",
      show: true,
      blankable: true,
    },
  ];
  return (
    <Drawer
      open={assumOpen}
      onClose={() => set({ assumOpen: false })}
      title="Adjust assumptions"
      sub={displayName(t) + " · changes apply to the simulator and assessment"}
      footer={
        <>
          <button
            type="button"
            className="btn"
            onClick={() => {
              a.update((w) => {
                const as = { ...w.assump };
                delete as[t.id];
                return { ...w, assump: as };
              });
              set({ activeScen: null });
            }}
          >
            Reset to profile
          </button>
          <button type="button" className="btn btn-primary" onClick={() => set({ assumOpen: false })}>
            Done
          </button>
        </>
      }
    >
      {!valOK && !fixedEV && (
        <div className="mb-4">
          <div className="label mb-1 !text-amber-dk">Valuation</div>
          <Note>Valuation inputs incomplete. Enter EV or a multiple and EBITDA in the target profile to unlock valuation sliders.</Note>
        </div>
      )}
      <p className="mb-3 text-[11.5px] text-muted">Drag for a quick sense check, or type an exact figure in the box. Amounts in {unit()}.</p>
      <div className="space-y-4">
        {SL.filter((x) => x.show).map((x) => (
          <div key={x.k}>
            {x.h && <div className={cx("label mt-2 mb-2", x.teal && "!text-teal")}>{x.h}</div>}
            <SliderField
              id={`as-${x.k}`}
              label={x.label}
              value={A[x.k] as number | null}
              range={x.range}
              limits={x.limits}
              step={x.step}
              fmt={x.fmt}
              note={x.note}
              blankable={x.blankable}
              onChange={(v) => setA(x.k, v)}
            />
          </div>
        ))}
      </div>
    </Drawer>
  );
};

const Compare = ({ ctx, t, tc }: { ctx: Ctx; t: Target; tc: Target }) => {
  const ws = ctx.ws;
  const set = useUI((s) => s.set);
  const go = useGo();
  const intl = "Revenue outside " + ctx.homeName;
  const recObj = ws.objs.find((o) => o.kind === "rec");
  const g = ctx.g;
  const col = (x: Target, accent: string, other: Target) => {
    const r = simulate(ctx, [x]);
    const miss = missingFor(x);
    const kpis = [
      { l: "Pro forma revenue", v: m1(r.revPF), d: dm(sub(r.revPF, g.rev)), c: "text-teal" },
      { l: "Recurring revenue", v: pc(r.recPct), d: dpt(sub(r.recPct, r.rec0P)), c: dk(sub(r.recPct, r.rec0P)) },
      { l: "Post-synergy margin", v: pc(r.mPost), d: dpt(sub(r.mPost, r.m0)), c: dk(sub(r.mPost, r.m0)) },
      { l: intl, v: pc(r.intl), d: dpt(sub(r.intl, r.intl0)), c: dk(sub(r.intl, r.intl0)) },
      { l: "Enterprise value", v: m1(r.evK), d: r.equity != null ? "equity " + m1(r.equity) : "", c: "text-muted" },
      { l: "All-in investment", v: m1(r.inv), d: r.budUse != null ? pc0(r.budUse) + " of budget" : "", c: r.budUse != null && r.budUse > 1 ? "text-amber-dk" : "text-muted" },
      { l: "Synergy-adj. multiple", v: xx(r.synAdj), d: "headline " + xx(r.head), c: "text-muted" },
      { l: "Run-rate EBITDA yield", v: pc(r.yld), d: "hurdle " + ws.hurdle + "%", c: r.yld == null ? "text-[#7A8797]" : r.yld * 100 >= ws.hurdle ? "text-teal" : "text-amber-dk" },
    ];
    const seg = mixFor(ctx, "segs", [x], PAL);
    const geo = mixFor(ctx, "geos", [x], PAL);
    const objs = objectiveScorecard(ctx, [x], r);
    return (
      <section key={x.id} className="panel overflow-hidden" aria-label={displayName(x)}>
        <div className="h-1" style={{ background: accent }} />
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold">{displayName(x)}</h2>
              <div className="text-[11.5px] text-muted">
                {x.codename ? x.name + " · " : ""}
                {x.sub || "—"} · {x.hq || "—"}
              </div>
            </div>
            <div className="text-right">
              <div className="num text-[28px] leading-none font-medium" style={{ color: accent }}>
                {r.close == null ? "—" : pc0(r.close)}
              </div>
              <div className="text-[10.5px] text-muted">gap closed</div>
            </div>
          </div>
          <div className="mt-2 text-[12.5px] font-medium">{x.dir || x.sub || ""}</div>
          <p className="text-[12px] text-muted">{x.oneLine || x.thesis || "No thesis recorded yet."}</p>
          {miss.length > 0 && <Note className="mt-2">Missing: {miss.join(", ")}</Note>}
          <div className="mt-4">
            <Ladder rows={ladderOf(ctx, [x])} tid={x.id} compact />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
            {kpis.map((k) => (
              <div key={k.l}>
                <dt className="text-[11px] text-muted">{k.l}</dt>
                <dd>
                  <Val v={k.v} className="text-[15px] font-medium" />
                  <div className={cx("num text-[11px]", k.c)}>{k.d}</div>
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 space-y-2">
            <div className="label">Segment mix after</div>
            <StackedBar rows={seg} which="a" />
            <div className="label">Geography after</div>
            <StackedBar rows={geo} which="a" />
          </div>
          <div className="mt-4">
            <div className="label mb-1.5">Objective scorecard</div>
            {!objs.length ? (
              <p className="text-[12px] text-muted">No objectives set.</p>
            ) : (
              <ul className="space-y-1">
                {objs.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-2 text-[12px]">
                    <span>{o.text}</span>
                    <span className={cx("chip shrink-0", OBJ_TONE[o.tone])}>{o.st}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn btn-sm" onClick={() => set({ sel: x.id, compare: false, cmp: other.id })}>
              Focus on this target
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                set({ sel: x.id, cmp: other.id });
                go("assessment");
              }}
            >
              Assess →
            </button>
          </div>
        </div>
      </section>
    );
  };
  const RB = simulate(ctx, [t, tc]);
  const note =
    RB.inv == null
      ? "Combined valuation can't be calculated until both targets have a valuation."
      : g.budget == null
        ? "Set a budget to test whether both fit."
        : RB.inv > g.budget
          ? "The combined all-in cost of " + m1(RB.inv) + " is more than the " + m1(g.budget) + " budget. Sequencing or extra financing would be needed."
          : "Together they fit within the budget, with " + m1(RB.left) + " headroom. A sequenced buy-and-build is an option.";
  const bk = [
    { l: "Revenue", v: m1(RB.revPF), c: "#fff" },
    { l: "Recurring", v: pc(RB.recPct), c: recObj && RB.recPct != null && RB.recPct * 100 >= (recObj.target ?? 0) ? "#7FD1C3" : "#fff" },
    { l: "Post-synergy margin", v: pc(RB.mPost), c: "#fff" },
    { l: "Budget used", v: pc0(RB.budUse), c: RB.budUse != null && RB.budUse > 1 ? "#F4C79A" : "#7FD1C3" },
  ];
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        {col(t, "#0F766E", tc)}
        {col(tc, "#1E3A5F", t)}
      </div>
      <section className="rounded bg-navy p-5 text-white" aria-label="If you acquired both">
        <div className="label !text-[#7E8FA3]">If you acquired both</div>
        <div className="mt-1 text-[16px] font-semibold">
          {shortName(t)} + {shortName(tc)}: {RB.close == null ? "—" : pc0(RB.close)} of the weighted gap closed
        </div>
        <p className="mt-1 text-[12.5px] text-[#A9B6C6]">{note}</p>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
          {bk.map((k) => (
            <div key={k.l}>
              <div className="text-[11px] text-[#7E8FA3]">{k.l}</div>
              <div className="num text-[19px] font-medium" style={{ color: k.c }}>
                {k.v}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
