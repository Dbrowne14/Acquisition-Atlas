// Committee summary: the one-sentence answer and the short lists on page 1. Pure.
import type { ObjCard, StressResult } from "./assessment";
import { m1, pc, pc0 } from "./format";

export interface HeadlineInput {
  name: string;
  /** Base case and downside case stress results (null when valuation or EBITDA is unknown). */
  base: StressResult | null;
  down: StressResult | null;
  hurdlePct: number;
  /** Share of the weighted strategic gap closed, 0–1. */
  close: number | null;
  missing: string[];
}

/** Headroom under 10% of the price counts as thin. */
const THIN = 0.1;

/**
 * The answer in one or two sentences: price, strategic value, return against the hurdle,
 * headroom to the walk-away price, and what happens in the downside case.
 */
export const committeeHeadline = ({ name, base, down, hurdlePct, close, missing }: HeadlineInput): string => {
  if (!base) return name + ": no price view yet. Needs " + (missing.length ? missing.join(", ") : "a valuation and EBITDA") + ".";
  const h = hurdlePct / 100;
  const gap = close == null ? "" : " closes " + pc0(close) + " of our strategic gap and";
  const clears = (base.yld ?? -Infinity) >= h;
  const ret = (clears ? " clears" : " misses") + " the " + hurdlePct + "% hurdle (" + pc(base.yld) + " yield)";
  const thin = base.head >= 0 && base.head < base.ev * THIN;
  const price =
    base.head >= 0
      ? (thin ? "only " : "") + m1(base.head) + " of headroom below the " + m1(base.maxEV) + " walk-away price"
      : "a price " + m1(-base.head) + " above the " + m1(base.maxEV) + " walk-away price";
  const downFails = !!down && (down.yld ?? -Infinity) < h;
  const caution = thin || base.head < 0 || downFails || !clears;
  let s = name + " at " + m1(base.ev) + gap + ret + ", " + (caution ? "but with " : "with ") + price + ".";
  if (down) s += downFails ? " It misses the hurdle in the downside case (" + pc(down.yld) + ", worth " + m1(down.maxEV) + ")." : " It still clears the hurdle in the downside case (" + pc(down.yld) + ").";
  return s;
};

/** Up to three objectives the deal delivers, strongest first. */
export const whyList = (objs: ObjCard[], n = 3): string[] =>
  [...objs.filter((o) => o.tone === "good"), ...objs.filter((o) => o.tone === "mid")].slice(0, n).map((o) => o.text);

/**
 * Split recorded conditions into short items: "(1) a; (2) b", "1. a" lists, semicolons or lines.
 * A leading "Proceed subject to:" is dropped. Falls back to the given items when nothing is recorded.
 */
export const conditionList = (notes: string, fallback: string[], n = 3): string[] => {
  const body = (notes || "").replace(/^\s*(proceed\s+)?subject\s+to\s*:?/i, "").trim();
  const items = body
    .split(/\(\d+\)|(?:^|\n)\s*\d+[.)]\s+|;|\n/)
    .map((x) => x.trim().replace(/^(and|or)\s+/i, "").replace(/[.;,]+$/, ""))
    .filter((x) => x.length > 2)
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1));
  return (items.length ? items : fallback).slice(0, n);
};
