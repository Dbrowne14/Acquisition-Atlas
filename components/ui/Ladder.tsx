"use client";
import type { LadderRow } from "@/lib/calc/assessment";
import { useUI } from "@/lib/store/ui";
import { cx } from "./primitives";

const TONE: Record<LadderRow["tone"], string> = {
  closed: "text-teal",
  partly: "text-slate",
  remains: "text-amber-dk",
  overlap: "text-slate-2",
  none: "text-muted",
};

/** Capability ladder: existing (navy), acquired (teal), remaining gap (amber dashed), desired-level tick. */
export const Ladder = ({ rows, tid, compact }: { rows: LadderRow[]; tid: string | null; compact?: boolean }) => {
  const set = useUI((s) => s.set);
  return (
    <div>
      <ul className={compact ? "space-y-1.5" : "space-y-2.5"}>
        {rows.map((r) => {
          const pct = (v: number) => `${(v / 5) * 100}%`;
          return (
            <li key={r.id} className={cx("grid items-center gap-3", compact ? "grid-cols-[120px_1fr]" : "grid-cols-[170px_1fr_170px]")}>
              <button type="button" className="truncate text-left text-[12.5px] font-medium hover:underline" onClick={() => set({ capP: { id: r.id, tid } })}>
                {r.name}
              </button>
              <div>
                <div className="relative h-3 rounded-sm bg-[#F1F3F6]" role="img" aria-label={`${r.name}: ${r.nums}. ${r.status}`}>
                  <div className="absolute h-full rounded-l-sm bg-slate" style={{ width: pct(r.cur) }} />
                  <div className="absolute h-full bg-teal" style={{ left: pct(r.cur), width: pct(r.after - r.cur) }} />
                  {r.rem > 0 && <div className="absolute h-full border border-dashed border-amber bg-amber-tint" style={{ left: pct(r.after), width: pct(r.rem) }} />}
                  <div className="absolute -top-1 h-5 w-0.5 bg-ink" style={{ left: pct(Math.min(r.des, 4.96)) }} />
                </div>
                {!compact && <div className="num mt-0.5 text-[10.5px] text-muted">{r.nums}</div>}
              </div>
              {!compact && <span className={cx("text-[11.5px] font-medium", TONE[r.tone])}>{r.status}</span>}
            </li>
          );
        })}
      </ul>
      {!compact && (
        <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-3 rounded-sm bg-slate" /> Existing
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-3 rounded-sm bg-teal" /> Acquired
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-3 rounded-sm border border-dashed border-amber bg-amber-tint" /> Remaining gap
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-0.5 bg-ink" /> Desired level
          </span>
        </div>
      )}
    </div>
  );
};
