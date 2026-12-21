"use client";
import { afterOne, bandAmounts, bandText, closedList, gapOf, importanceLabel, targetCap, targetEvidenceSuggestion } from "@/lib/calc/capability";
import { f2, m1, numOrNull, r05 } from "@/lib/calc/format";
import { displayName } from "@/lib/calc/target";
import type { Capability } from "@/lib/model/types";
import { isLocked, useActions, useCtx, useGo } from "@/lib/hooks/useApp";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { Drawer } from "@/components/ui/Dialog";
import { cx, Note, Stepper } from "@/components/ui/primitives";
import { usePathname } from "next/navigation";

/** Right-hand drawer explaining (and, in edit mode, editing) how a capability score is built. */
export const ScorePanel = () => {
  const ctx = useCtx();
  const ws = ctx.ws;
  const capP = useUI((s) => s.capP);
  const set = useUI((s) => s.set);
  const remove = useWorkspace((s) => s.remove);
  const a = useActions();
  const go = useGo();
  const path = usePathname();
  const c = capP ? ctx.caps.find((x) => x.id === capP.id) : null;
  const raw = capP ? ws.caps.find((x) => x.id === capP.id) : null;
  const close = () => set({ capP: null });
  if (!capP || !c || !raw) return null;

  const locked = isLocked(ws);
  const rw = !!capP.edit && !locked;
  const e = c.ev;
  const isEv = e.basis === "evidence";
  const tg = capP.tid ? ws.targets.find((x) => x.id === capP.tid) || null : null;
  const upd = (fn: (x: Capability) => Partial<Capability>) => a.cap(c.id, fn);
  const evPart = isEv ? Math.min(e.anchor, e.raw) : 0;
  const jPart = isEv ? Math.max(0, e.ov) : e.score;
  const negPart = isEv && e.ov < 0 ? Math.min(-e.ov, e.anchor) : 0;
  const split = isEv
    ? e.ov > 0
      ? Math.round((evPart / Math.max(e.raw, 0.01)) * 100) + "% evidence · " + Math.round((e.ov / Math.max(e.raw, 0.01)) * 100) + "% judgement"
      : e.ov < 0
        ? "Evidence, reduced by judgement"
        : "100% evidence"
    : "100% judgement";
  const needWhy = (!isEv || e.ov !== 0) && !(raw.why || "").trim();
  const gp = gapOf(c);

  const chips = (k: "segs" | "geos") =>
    ws[k].map((l) => {
      const on = (raw[k] || []).includes(l.id);
      return (
        <button
          key={l.id}
          type="button"
          aria-pressed={on}
          disabled={!rw}
          onClick={() =>
            upd((x) => {
              const arr = (x[k] || []).slice();
              const i = arr.indexOf(l.id);
              if (i >= 0) arr.splice(i, 1);
              else arr.push(l.id);
              return { [k]: arr };
            })
          }
          className={cx("chip border disabled:cursor-default", on ? "border-teal bg-teal text-white" : "border-line-2 bg-white text-slate-2", !rw && !on && "hidden")}
        >
          {l.name} · {m1(+l.v || 0)}
        </button>
      );
    });

  const header = (
    <div className="flex gap-2">
      {!rw && !locked && (
        <button type="button" className="btn btn-sm btn-primary" onClick={() => set({ capP: { ...capP, edit: true } })}>
          Edit
        </button>
      )}
    </div>
  );

  return (
    <Drawer
      open
      onClose={close}
      width={500}
      title={rw ? <input className="input !h-8 !text-[15px] font-semibold" aria-label="Capability name" value={raw.name} onChange={(ev) => upd(() => ({ name: ev.target.value }))} /> : c.name}
      sub={
        <>
          Score <span className="num font-medium text-ink">{c.cur.toFixed(1)}</span> · desired <span className="num">{c.des.toFixed(1)}</span> · {isEv ? "Evidence-based" : "Judgement-led"}
        </>
      }
      actions={header}
      footer={
        rw ? (
          <>
            <button
              type="button"
              className="btn text-amber-dk"
              onClick={() => {
                close();
                remove("Removed capability “" + c.name + "”", (w) => ({
                  ...w,
                  caps: w.caps.filter((x) => x.id !== c.id),
                  objs: w.objs.map((o) => ({ ...o, caps: (o.caps || []).filter((x) => x !== c.id) })),
                  targets: w.targets.map((t) => {
                    const cc = { ...t.caps };
                    delete cc[c.id];
                    return { ...t, caps: cc };
                  }),
                }));
              }}
            >
              Remove
            </button>
            <button type="button" className="btn btn-primary" onClick={() => set({ capP: { ...capP, edit: false } })}>
              Done
            </button>
          </>
        ) : !path?.startsWith("/gaps") ? (
          <button
            type="button"
            className="btn-link text-[12px]"
            onClick={() => {
              set({ capP: null, gapSel: c.id });
              go("gaps", "gaps");
            }}
          >
            Open in Gap Analysis →
          </button>
        ) : undefined
      }
    >
      {locked && <Note tone="teal" className="mb-3">The strategy baseline is locked, so this score is read-only.</Note>}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded border border-line px-3 py-2">
          <div className="label">Desired level</div>
          {rw ? (
            <Stepper label="desired level" value={c.des.toFixed(1)} onDown={() => upd((x) => ({ des: r05((+x.des || 0) - 0.5) }))} onUp={() => upd((x) => ({ des: r05((+x.des || 0) + 0.5) }))} />
          ) : (
            <div className="num mt-0.5 text-[16px]">{c.des.toFixed(1)}</div>
          )}
          <div className={cx("text-[11px]", gp > 0 ? "text-amber-dk" : "text-muted")}>{gp > 0 ? "Gap " + gp.toFixed(1) + " pts" : "No gap"}</div>
        </div>
        <div className="rounded border border-line px-3 py-2">
          <div className="label">Importance</div>
          {rw ? (
            <Stepper
              label="importance"
              value={c.imp}
              onDown={() => upd(() => ({ impAuto: false, imp: Math.max(1, c.imp - 1) }))}
              onUp={() => upd(() => ({ impAuto: false, imp: Math.min(5, c.imp + 1) }))}
            />
          ) : (
            <div className="num mt-0.5 text-[16px]">
              {c.imp} <span className="font-sans text-[12px]">{importanceLabel(c.imp)}</span>
            </div>
          )}
          <div className="text-[11px] text-muted">
            {c.impAuto
              ? c.impSrc
                ? "Set by objective “" + c.impSrc.text + "” (" + c.impSrc.pr + " priority)"
                : "No linked objective, so it defaults to 1. Link it to an objective in Group Profile."
              : "Set manually, overriding objective priority"}
          </div>
          {rw && !c.impAuto && (
            <button type="button" className="btn-link mt-1 text-[11.5px]" onClick={() => upd(() => ({ impAuto: true }))}>
              Use objective priority
            </button>
          )}
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between">
          <span className="label">What the score is made of</span>
          <span className="text-[11.5px] text-muted">{split}</span>
        </div>
        <div className="relative mt-1.5 h-3 rounded-sm bg-[#F1F3F6]" role="img" aria-label={split}>
          <div className="absolute h-full rounded-l-sm bg-teal" style={{ width: `${(evPart / 5) * 100}%` }} />
          <div className="absolute h-full bg-amber" style={{ left: `${(evPart / 5) * 100}%`, width: `${(jPart / 5) * 100}%` }} />
          {negPart > 0 && <div className="absolute h-full border border-dashed border-amber" style={{ left: `${(Math.max(0, e.raw) / 5) * 100}%`, width: `${(negPart / 5) * 100}%` }} />}
        </div>
        <div className="mt-1 flex gap-4 text-[11px] text-muted">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2.5 rounded-sm bg-teal" />
            Evidence
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2.5 rounded-sm bg-amber" />
            Judgement
          </span>
        </div>
      </div>

      {rw && (
        <div className="mt-4 inline-flex overflow-hidden rounded border border-line-2" role="group" aria-label="Score basis">
          <button type="button" aria-pressed={isEv} className={cx("px-3 py-1.5 text-[12px] font-medium", isEv ? "bg-navy text-white" : "bg-white")} onClick={() => upd((x) => ({ basis: "evidence", overlay: x.overlay || 0, bench: x.bench || 35 }))}>
            Evidence-based
          </button>
          <button type="button" aria-pressed={!isEv} className={cx("border-l border-line-2 px-3 py-1.5 text-[12px] font-medium", !isEv ? "bg-navy text-white" : "bg-white")} onClick={() => upd(() => ({ basis: "judgement" }))}>
            Judgement-led
          </button>
        </div>
      )}

      {isEv ? (
        <ol className="mt-4 space-y-4">
          <li>
            <div className="label">1 · Revenue (70%)</div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {chips("segs")}
              {chips("geos")}
            </div>
            {!e.lines.length && <p className="mt-1 text-[11.5px] text-amber-dk">No revenue lines selected{rw ? "" : ". Edit to choose the lines that evidence this capability."}</p>}
            <div className="num mt-1.5 text-[12px]">
              {m1(e.rev)}
              {e.lines.length ? " from " + e.lines.map((l) => l.name).join(", ") : ""} → revenue score <strong>{f2(e.rs)}</strong>
            </div>
            <div className="text-[11px] text-muted">{bandText(ws.group.rev).pcts}</div>
            <div className="text-[11px] text-muted">{bandText(ws.group.rev).amts}</div>
          </li>
          <li>
            <div className="label">2 · Gross margin (30%)</div>
            {rw && (
              <div className="mt-1.5 flex gap-2">
                <label className="flex items-center gap-1.5 text-[12px]">
                  Margin
                  <input type="number" className="input num !h-7 w-16" value={raw.gm ?? ""} onChange={(ev) => upd(() => ({ gm: numOrNull(ev.target.value) }))} />%
                </label>
                <label className="flex items-center gap-1.5 text-[12px]">
                  Benchmark
                  <input type="number" className="input num !h-7 w-16" value={raw.bench ?? 35} onChange={(ev) => upd(() => ({ bench: numOrNull(ev.target.value) ?? 35 }))} />%
                </label>
              </div>
            )}
            <div className="num mt-1.5 text-[12px]">Margin score {e.mOn ? <strong>{f2(e.ms)}</strong> : "Not applied"}</div>
            <div className="text-[11px] text-muted">
              {e.mOn
                ? e.gm + "% vs " + e.bench + "% benchmark. At benchmark scores 3.3; 1.5× benchmark or more scores 5."
                : e.gm == null
                  ? "Add the gross margin to include it. Revenue only until then."
                  : "Revenue under " + m1(bandAmounts(e.base)[1][0]) + " (2% of group revenue), so margin is left out (too small to be meaningful)."}
            </div>
          </li>
          <li>
            <div className="label">3 · Evidence anchor</div>
            <div className="num mt-1 text-[12px]">{e.mOn ? "0.7 × " + f2(e.rs) + " + 0.3 × " + f2(e.ms) + " = " + f2(e.anchor) : "Revenue only = " + f2(e.anchor)}</div>
          </li>
          <li>
            <div className="label">4 · Management adjustment</div>
            {rw ? (
              <Stepper
                label="management adjustment"
                value={(e.ov > 0 ? "+" : e.ov < 0 ? "−" : "±") + Math.abs(e.ov).toFixed(1)}
                onDown={() => upd((x) => ({ overlay: Math.max(-1.5, (+(x.overlay || 0) || 0) - 0.5) }))}
                onUp={() => upd((x) => ({ overlay: Math.min(1.5, (+(x.overlay || 0) || 0) + 0.5) }))}
              />
            ) : (
              <div className="num mt-1 text-[12px]">{(e.ov > 0 ? "+" : e.ov < 0 ? "−" : "±") + Math.abs(e.ov).toFixed(1)}</div>
            )}
          </li>
          <li className="rounded border border-line bg-surface px-3 py-2">
            <div className="label">Final score</div>
            <div className="num mt-0.5 text-[13px]">
              {f2(e.anchor)}
              {e.ov < 0 ? " − " : " + "}
              {Math.abs(e.ov).toFixed(1)} = {f2(e.raw)} → <strong>{e.score.toFixed(1)}</strong> (nearest 0.5)
            </div>
          </li>
        </ol>
      ) : (
        <div className="mt-4">
          <div className="label">Management judgement</div>
          {rw ? (
            <Stepper label="current score" value={c.cur.toFixed(1)} onDown={() => upd((x) => ({ cur: r05((+x.cur || 0) - 0.5) }))} onUp={() => upd((x) => ({ cur: r05((+x.cur || 0) + 0.5) }))} />
          ) : (
            <div className="num mt-1 text-[16px]">{c.cur.toFixed(1)}</div>
          )}
        </div>
      )}

      <div className="mt-4">
        <label className="label block" htmlFor="cap-why">
          {isEv ? "Reason for the management adjustment" : "What the judgement is based on"}
        </label>
        {rw ? (
          <textarea
            id="cap-why"
            className={cx("input mt-1", needWhy && "border-amber!")}
            rows={3}
            placeholder={isEv ? "e.g. Premier partner status not reflected in revenue" : "e.g. Pilot projects only; no dedicated team"}
            value={raw.why || ""}
            onChange={(ev) => upd(() => ({ why: ev.target.value }))}
            aria-invalid={needWhy}
          />
        ) : (
          <p id="cap-why" className={cx("mt-1 text-[12.5px]", !raw.why && "text-muted italic")}>
            {raw.why || (isEv && e.ov === 0 ? "No adjustment, so no reason needed." : "No reason recorded.")}
          </p>
        )}
        {needWhy && <p className="mt-1 text-[11.5px] text-amber-dk">A reason is required when judgement is used.</p>}
      </div>

      {tg && <TargetSection c={c} tg={tg} />}
    </Drawer>
  );
};

const TargetSection = ({ c, tg }: { c: ReturnType<typeof useCtx>["caps"][number]; tg: NonNullable<ReturnType<typeof useCtx>["ws"]["targets"][number]> }) => {
  const ctx = useCtx();
  const a = useActions();
  const disc = ctx.disc;
  const ts = targetCap(tg, c);
  const { rev: tl, sug } = targetEvidenceSuggestion(c, tg);
  const af = afterOne(tg, c, disc);
  const cl = closedList([tg], c, disc);
  const setTS = (v: number) =>
    a.target(tg.id, (x) => {
      const o = { ...x.caps };
      if (v > 0) o[c.id] = v;
      else delete o[c.id];
      return { ...x, caps: o };
    });
  return (
    <section className="mt-5 border-t border-line pt-4" aria-label={`${displayName(tg)} contribution`}>
      <div className="label">{displayName(tg)} · target&apos;s own score</div>
      <div className="mt-1">
        <Stepper label="target score" value={ts.toFixed(1)} onDown={() => setTS(r05(ts - 0.5))} onUp={() => setTS(r05(ts + 0.5))} />
      </div>
      <p className="mt-1.5 text-[11.5px] text-muted">
        {sug != null
          ? "Revenue evidence: " + m1(tl) + " in " + c.ev.lines.map((l) => l.name).join(", ") + " suggests " + sug.toFixed(1) + " (revenue only, as targets have no capability margin data)"
          : c.ev.basis === "evidence"
            ? "No target revenue in the mapped lines, so this score is judgement-led."
            : "Judgement-led capability: no revenue evidence used."}
      </p>
      {sug != null && sug !== ts && (
        <button type="button" className="btn btn-sm mt-1.5" onClick={() => setTS(sug)}>
          Use evidence score {sug.toFixed(1)}
        </button>
      )}
      <div className="mt-3 rounded border border-[#CFE8E2] bg-tint px-3 py-2">
        <div className="label !text-teal">After the deal · {af.toFixed(1)}</div>
        <div className="num mt-0.5 text-[12px]">
          Higher of group {c.cur.toFixed(1)} and target {ts.toFixed(1)} − {disc.toFixed(1)} integration discount = {af.toFixed(1)} · counted once
        </div>
        <div className="mt-0.5 text-[11.5px] text-teal-dk">
          {cl > 0
            ? "Closes " + cl.toFixed(1) + " of the " + gapOf(c).toFixed(1) + "-point gap. Scores are never added, so an overlap is counted once."
            : "No uplift. Scores are never added, so an overlap is counted once."}
        </div>
      </div>
    </section>
  );
};
