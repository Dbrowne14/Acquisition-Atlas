// Formatting and small numeric helpers. Pure, framework-free.
import type { Fig, Status } from "@/lib/model/types";

const MINUS = "−";

/** True when a value should be treated as unknown. */
export const nz = (v: unknown): boolean =>
  v === null || v === undefined || v === "" || (typeof v === "number" && !isFinite(v));

export const F = (v: number | null | undefined | string, s: Status = "c"): Fig => ({
  v: nz(v) ? null : +(v as number),
  s,
});

/** Value of a figure, or null when unknown. */
export const fv = (f: Fig | undefined | null): number | null =>
  f && !nz(f.v) && !isNaN(+(f.v as number)) ? +(f.v as number) : null;

/** Safe division: null if either side is unknown or the divisor is 0. */
export const div = (a: number | null | undefined, b: number | null | undefined): number | null =>
  a == null || b == null || !b || !isFinite(a / b) ? null : a / b;

export const sub = (a: number | null | undefined, b: number | null | undefined): number | null =>
  a == null || b == null ? null : a - b;

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Round to the nearest 0.5, clamped to 0–5. */
export const r05 = (v: number) => Math.round(clamp(v, 0, 5) * 2) / 2;

const ok = (v: number | null | undefined): v is number => v != null && isFinite(v);

/** £ with 1 decimal and "m". */
export const m1 = (v: number | null | undefined) =>
  !ok(v) ? "—" : (v < 0 ? MINUS + "£" : "£") + Math.abs(v).toFixed(1) + "m";

/** Percentage (input is a ratio) with 1 decimal. */
export const pc = (v: number | null | undefined) => {
  if (!ok(v)) return "—";
  const s = (Math.abs(v) * 100).toFixed(1);
  return (v < 0 && s !== "0.0" ? MINUS : "") + s + "%";
};

/** Percentage (input is a ratio), no decimals. */
export const pc0 = (v: number | null | undefined) => {
  if (!ok(v)) return "—";
  const n = Math.round(v * 100);
  return (n < 0 ? MINUS : "") + Math.abs(n) + "%";
};

/** Multiple with 1 decimal and "x". */
export const xx = (v: number | null | undefined) => (!ok(v) ? "n/m" : v.toFixed(1) + "x");

/** Change in £m, always signed. */
export const dm = (v: number | null | undefined) =>
  !ok(v) ? "" : (v >= 0 ? "+" : MINUS) + "£" + Math.abs(v).toFixed(1) + "m";

/** Change in percentage points (input is a ratio difference). */
export const dpt = (v: number | null | undefined) =>
  !ok(v) ? "" : (Math.abs(v) < 0.0005 ? "±0.0" : (v > 0 ? "+" : MINUS) + Math.abs(v * 100).toFixed(1)) + " pts";

export const f2 = (v: number | null | undefined) => (!ok(v) ? "—" : v.toFixed(2));

/** Signed £m used for headroom. */
export const fmtHead = (v: number) => (v >= 0 ? "+" : MINUS) + "£" + Math.abs(v).toFixed(1) + "m";

export const fmtDate = (ts: number) =>
  new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const todayLong = () =>
  new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export const uid = () => Math.random().toString(36).slice(2, 9);

/** Parse a user-entered number: blank → unknown; £, $, €, commas, % and a trailing "m" are stripped. */
export const parseNum = (s: unknown): { v: number | null; bad?: boolean } => {
  const t = String(s == null ? "" : s).trim();
  if (t === "") return { v: null };
  const c = t.replace(/[£$€,%\s]/g, "").replace(/m$/i, "");
  const n = parseFloat(c);
  return isNaN(n) || !/^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(c) ? { v: null, bad: true } : { v: n };
};

/** Parse an <input type=number> value to number | null. */
export const numOrNull = (s: string): number | null => {
  if (s.trim() === "") return null;
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
};
