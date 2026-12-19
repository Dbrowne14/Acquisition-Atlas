"use client";
import { todayLong } from "@/lib/calc/format";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { cx } from "./primitives";

/** Strategy baseline lock chip with lock/unlock action. */
export const BaselineChip = () => {
  const bl = useWorkspace((s) => s.ws.baseline);
  const update = useWorkspace((s) => s.update);
  const notify = useWorkspace((s) => s.notify);
  const { ask, set, capP } = useUI();
  const locked = !!bl?.locked;
  const txt = locked
    ? "Strategy baseline locked · agreed " + (bl.at || "—")
    : bl?.unlockedAt
      ? "Baseline unlocked " + bl.unlockedAt + " · changes not yet re-agreed"
      : "Strategy baseline not yet agreed";
  const toggle = () => {
    if (locked) {
      ask({
        title: "Unlock the strategy baseline?",
        body: "Capabilities, desired levels, importance and objectives become editable again. Lock it once changes are agreed, so scores aren't adjusted to suit a particular deal.",
        ok: "Unlock baseline",
        fn: () => {
          update((w) => ({ ...w, baseline: { locked: false, at: w.baseline.at, unlockedAt: todayLong() } }));
          notify("Strategy baseline unlocked");
        },
      });
    } else {
      const today = todayLong();
      update((w) => ({ ...w, baseline: { locked: true, at: today } }));
      notify("Strategy baseline locked · agreed " + today);
      if (capP) set({ capP: { ...capP, edit: false } });
    }
  };
  return (
    <div className={cx("flex items-center gap-2 rounded border px-2.5 py-1 text-[11.5px]", locked ? "border-[#CFE8E2] bg-tint text-teal-dk" : "border-[#F0D9BF] bg-[#FFFBF6] text-[#7A4510]")}>
      <span aria-hidden>{locked ? "■" : "□"}</span>
      <span>{txt}</span>
      <button type="button" className="font-semibold underline-offset-2 hover:underline" onClick={toggle}>
        {locked ? "Unlock" : "Lock baseline"}
      </button>
    </div>
  );
};

export const LockedNote = ({ what }: { what: string }) => (
  <div className="mb-3 rounded border border-[#CFE8E2] bg-tint px-3 py-2 text-[12px] text-teal-dk">
    The strategy baseline is locked, so {what} are read-only. Unlock it to make changes, so scores aren&apos;t adjusted to suit a particular deal.
  </div>
);
