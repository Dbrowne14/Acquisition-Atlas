"use client";
import { useEffect, useState, type ReactNode } from "react";
import type { Fig } from "@/lib/model/types";
import { fv, m1, parseNum } from "@/lib/calc/format";
import type { MixRow } from "@/lib/calc/simulate";

export const cx = (...c: (string | number | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export const SectionLabel = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cx("label", className)}>{children}</div>
);

export const Panel = ({
  title,
  note,
  actions,
  children,
  className,
  bodyClass,
}: {
  title?: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClass?: string;
}) => (
  <section className={cx("panel", className)}>
    {(title || actions) && (
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <div className="flex flex-wrap items-baseline gap-2">
          {title && <h2 className="label">{title}</h2>}
          {note && <span className="text-[11.5px] text-muted">{note}</span>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
    )}
    <div className={cx("p-4", bodyClass)}>{children}</div>
  </section>
);

/** A figure: value, "est." tag for estimates, grey italic "Unknown" when missing. */
export const FigView = ({ f, fmt, unknown = "Unknown" }: { f: Fig | undefined; fmt: (v: number) => string; unknown?: string }) => {
  const v = fv(f);
  if (v == null) return <span className="unknown">{unknown}</span>;
  return (
    <span className="num">
      {fmt(v)}
      {f?.s === "e" && <span className="est">est.</span>}
    </span>
  );
};

/** A plain value, rendering "—"/"Unknown" in grey. */
export const Val = ({ v, className }: { v: string; className?: string }) => (
  <span className={cx("num", (v === "—" || v === "Unknown" || v === "n/m") && "text-faint", className)}>{v}</span>
);

export const Kpi = ({
  label,
  value,
  note,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  tone?: "default" | "teal";
}) => (
  <div className={cx("rounded border px-4 py-3", tone === "teal" ? "border-[#CFE8E2] bg-tint" : "border-line bg-white")}>
    <div className={cx("label", tone === "teal" && "!text-teal")}>{label}</div>
    <div className={cx("num mt-1 text-[19px] font-medium", tone === "teal" ? "text-teal-dk" : "text-ink")}>{value}</div>
    {note && <div className="mt-0.5 text-[11.5px] text-muted">{note}</div>}
  </div>
);

/** 100% stacked bar with a legend. */
export const StackedBar = ({ rows, which = "b", height = 14 }: { rows: MixRow[]; which?: "b" | "a"; height?: number }) => (
  <div className="flex w-full overflow-hidden rounded-sm bg-surface" style={{ height }} role="img" aria-label={rows.map((r) => `${r.name} ${Math.round((which === "b" ? r.bP : r.aP) * 100)}%`).join(", ")}>
    {rows.map((r) => {
      const w = (which === "b" ? r.bP : r.aP) * 100;
      return w > 0 ? <div key={r.name} style={{ width: `${w}%`, background: r.c }} title={`${r.name} ${w.toFixed(1)}%`} /> : null;
    })}
  </div>
);

export const Legend = ({ rows, mode = "single" }: { rows: MixRow[]; mode?: "single" | "change" }) => (
  <ul className="mt-2 space-y-1">
    {rows.map((r) => (
      <li key={r.name} className="flex items-center gap-2 text-[12px]">
        <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: r.c, border: r.un ? "1px solid #C3CEDB" : undefined }} />
        <span className={cx("flex-1 truncate", r.un && "text-muted")}>{r.name}</span>
        {mode === "single" ? (
          <>
            <span className="num text-muted">{m1(r.bv)}</span>
            <span className="num w-10 text-right">{Math.round(r.bP * 100)}%</span>
          </>
        ) : (
          <>
            <span className="num w-10 text-right text-muted">{Math.round(r.bP * 100)}%</span>
            <span className="text-muted">→</span>
            <span className="num w-10 text-right">{Math.round(r.aP * 100)}%</span>
            <span
              className={cx(
                "num w-[72px] text-right text-[11.5px]",
                r.tone === "pos" || r.tone === "new" ? "text-teal" : r.tone === "neg" ? "text-amber-dk" : "text-muted",
              )}
            >
              {r.d}
            </span>
          </>
        )}
      </li>
    ))}
  </ul>
);

export const BeforeAfter = ({ rows }: { rows: MixRow[] }) => (
  <div className="space-y-1.5">
    <div className="flex items-center gap-2">
      <span className="w-12 text-[11px] text-muted">Before</span>
      <div className="flex-1">
        <StackedBar rows={rows} which="b" />
      </div>
    </div>
    <div className="flex items-center gap-2">
      <span className="w-12 text-[11px] text-muted">After</span>
      <div className="flex-1">
        <StackedBar rows={rows} which="a" />
      </div>
    </div>
    <Legend rows={rows} mode="change" />
  </div>
);

/** 5-segment strength meter. */
export const Meter = ({ v, dark }: { v: number; dark?: boolean }) => (
  <div className="flex gap-0.5" aria-hidden>
    {[1, 2, 3, 4, 5].map((i) => (
      <span
        key={i}
        className="h-1.5 flex-1 rounded-[1px]"
        style={{
          background: v >= i ? (dark ? "#2FA394" : "#1E3A5F") : v >= i - 0.5 ? (dark ? "#5C8E88" : "#7A93AD") : dark ? "#2A3F58" : "#DCE3EB",
        }}
      />
    ))}
  </div>
);

/** −/+ stepper. */
export const Stepper = ({
  value,
  onDown,
  onUp,
  label,
  disabled,
}: {
  value: ReactNode;
  onDown: () => void;
  onUp: () => void;
  label: string;
  disabled?: boolean;
}) => (
  <div className="inline-flex items-center gap-1">
    <button type="button" className="btn btn-sm w-6 justify-center !px-0" onClick={onDown} disabled={disabled} aria-label={`Decrease ${label}`}>
      −
    </button>
    <span className="num min-w-9 text-center">{value}</span>
    <button type="button" className="btn btn-sm w-6 justify-center !px-0" onClick={onUp} disabled={disabled} aria-label={`Increase ${label}`}>
      +
    </button>
  </div>
);

export const Note = ({ tone = "amber", children, className }: { tone?: "amber" | "teal" | "grey"; children: ReactNode; className?: string }) => (
  <div
    className={cx(
      "rounded border px-3 py-2 text-[12px]",
      tone === "amber" && "border-[#F0D9BF] bg-amber-tint text-amber-dk",
      tone === "teal" && "border-[#CFE8E2] bg-tint text-teal-dk",
      tone === "grey" && "border-line bg-surface text-muted",
      className,
    )}
  >
    {children}
  </div>
);

export const Field = ({ label, children, hint, className }: { label: string; children: ReactNode; hint?: ReactNode; className?: string }) => (
  <label className={cx("block", className)}>
    <span className="mb-1 block text-[11.5px] font-medium text-muted">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
  </label>
);

export const Bar = ({ pct, color = "#0F766E", bg = "#EEF1F4", height = 6 }: { pct: number; color?: string; bg?: string; height?: number }) => (
  <div className="w-full overflow-hidden rounded-sm" style={{ background: bg, height }}>
    <div style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: color, height: "100%" }} />
  </div>
);

export const PRIORITY_STYLE: Record<string, string> = {
  High: "bg-slate text-white border-slate",
  Medium: "bg-[#E6EDF5] text-slate border-[#7A93AD]",
  Low: "bg-[#F1F3F6] text-muted border-line-2",
};

export const OBJ_TONE: Record<string, string> = {
  good: "bg-[#DDF1EC] text-teal-dk",
  mid: "bg-[#E6EDF5] text-slate",
  na: "bg-[#F1F3F6] text-muted",
  bad: "bg-[#FBEBDA] text-amber-dk",
};

export const cxColour = (c: string | undefined) => (/High/.test(c || "") ? "#8A4B0F" : c === "Medium" ? "#3E5C7C" : "#0F766E");

const shown = (v: number | null) => (v == null ? "" : String(+v.toFixed(2)));

/**
 * Typed number entry that accepts "2.5", "£2.5m" or "12%". It updates as you type, clamps to
 * min/max, and tidies itself when you leave the box. An empty box means "no value" only when
 * `blankable`; otherwise the last valid value is kept.
 */
export const NumberBox = ({
  value,
  onChange,
  label,
  min = -Infinity,
  max = Infinity,
  blankable,
  integer,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  label: string;
  min?: number;
  max?: number;
  blankable?: boolean;
  integer?: boolean;
}) => {
  const [text, setText] = useState(shown(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(shown(value));
  }, [value, focused]);
  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={label}
      className="input num !h-7 !w-[78px] shrink-0 !px-2 text-right"
      value={text}
      placeholder={blankable ? "—" : ""}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      onChange={(e) => {
        setText(e.target.value);
        const p = parseNum(e.target.value);
        if (p.bad) return;
        if (p.v == null) return blankable ? onChange(null) : undefined;
        const v = Math.min(max, Math.max(min, integer ? Math.round(p.v) : p.v));
        onChange(v);
      }}
    />
  );
};

/**
 * A slider with a typed box beside it. The slider covers the usual range; the box takes any value
 * within min/max, and the slider stretches to include it, so nothing is capped by the slider.
 */
export const SliderField = ({
  id,
  label,
  value,
  range,
  limits = [-Infinity, Infinity],
  step,
  fmt,
  note,
  onChange,
  blankable,
}: {
  id: string;
  label: string;
  value: number | null;
  /** Usual slider range */
  range: [number, number];
  /** Hard limits for typed values */
  limits?: [number, number];
  step: number;
  fmt: (v: number | null) => string;
  note?: ReactNode;
  onChange: (v: number | null) => void;
  blankable?: boolean;
}) => {
  const lo = value != null ? Math.min(range[0], value) : range[0];
  const hi = value != null ? Math.max(range[1], value) : range[1];
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[12.5px] font-medium">
          {label}
        </label>
        <span className={cx("num text-[12.5px]", value == null ? "text-amber-dk" : "text-ink")}>{fmt(value)}</span>
      </div>
      <div className="mt-0.5 flex items-center gap-2.5">
        <input id={id} type="range" className="min-w-0 flex-1" min={lo} max={hi} step={step} value={value ?? lo} onChange={(e) => onChange(parseFloat(e.target.value))} />
        <NumberBox value={value} onChange={onChange} label={label + ": type a value"} min={limits[0]} max={limits[1]} blankable={blankable} integer={step >= 1 && Number.isInteger(step)} />
      </div>
      {note && <div className="text-[11px] text-muted">{note}</div>}
    </div>
  );
};
