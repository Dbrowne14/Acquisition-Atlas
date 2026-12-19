"use client";
import type { ReactNode } from "react";
import { SCREENS, useTab, type Screen } from "@/lib/hooks/useApp";
import { cx } from "./primitives";

/** Workspace tab bar. The selected tab lives in the URL (?tab=…). */
export const TabBar = ({ screen, right, label }: { screen: Screen; right?: ReactNode; label: string }) => {
  const [cur, set] = useTab(screen);
  const tabs = SCREENS.find((s) => s.id === screen)!.tabs;
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-line">
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-5">
        {tabs.map(([id, l]) => {
          const on = id === cur;
          return (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={on}
              onClick={() => set(id)}
              className={cx("-mb-px border-b-2 px-0.5 pb-2 text-[13px]", on ? "border-teal font-semibold text-navy" : "border-transparent font-medium text-muted hover:text-ink")}
            >
              {l}
            </button>
          );
        })}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2 pb-1.5">{right}</div>}
    </div>
  );
};
