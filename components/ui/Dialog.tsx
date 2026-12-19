"use client";
import * as D from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { cx } from "./primitives";

/** Centred modal dialog. Esc closes it (Radix). */
export const Modal = ({
  open,
  onClose,
  title,
  sub,
  children,
  footer,
  width = 720,
  steps,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  sub?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
  steps?: ReactNode;
}) => (
  <D.Root open={open} onOpenChange={(o) => !o && onClose()}>
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-40 bg-[#0B1A2C]/45" />
      <D.Content
        className="fixed top-1/2 left-1/2 z-50 flex max-h-[92vh] w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded border border-line bg-white shadow-xl"
        style={{ maxWidth: width }}
        aria-describedby={undefined}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-3.5">
          <div>
            <D.Title className="text-[15px] font-semibold">{title}</D.Title>
            {sub && <div className="mt-0.5 text-[12px] text-muted">{sub}</div>}
          </div>
          <D.Close className="btn btn-sm" aria-label="Close">
            Close
          </D.Close>
        </div>
        {steps && <div className="border-b border-line px-5 py-2.5">{steps}</div>}
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </D.Content>
    </D.Portal>
  </D.Root>
);

/** Right-hand drawer. */
export const Drawer = ({
  open,
  onClose,
  title,
  sub,
  children,
  footer,
  actions,
  width = 460,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  sub?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  actions?: ReactNode;
  width?: number;
}) => (
  <D.Root open={open} onOpenChange={(o) => !o && onClose()}>
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-40 bg-[#0B1A2C]/25" />
      <D.Content
        className="fixed top-0 right-0 z-50 flex h-full w-full flex-col border-l border-line bg-white shadow-xl"
        style={{ maxWidth: width }}
        aria-describedby={undefined}
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0">
            <D.Title className="text-[15px] font-semibold">{title}</D.Title>
            {sub && <div className="mt-0.5 text-[12px] text-muted">{sub}</div>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {actions}
            <D.Close className="btn btn-sm" aria-label="Close panel">
              Close
            </D.Close>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex items-center justify-between gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </D.Content>
    </D.Portal>
  </D.Root>
);

/** Numbered step pills for multi-step forms. */
export const Steps = ({ labels, cur, onPick }: { labels: string[]; cur: number; onPick?: (i: number) => void }) => (
  <ol className="flex flex-wrap gap-1.5">
    {labels.map((l, i) => {
      const cls = cx(
        "chip !rounded border !px-2.5 !py-1",
        i === cur ? "border-navy bg-navy text-white" : i < cur ? "border-[#CFE8E2] bg-tint-3 text-teal-dk" : "border-line-2 bg-white text-muted",
      );
      return (
        <li key={l}>
          {onPick ? (
            <button type="button" className={cls} onClick={() => onPick(i)} aria-current={i === cur ? "step" : undefined}>
              {i + 1}. {l}
            </button>
          ) : (
            <span className={cls} aria-current={i === cur ? "step" : undefined}>
              {i + 1}. {l}
            </span>
          )}
        </li>
      );
    })}
  </ol>
);
