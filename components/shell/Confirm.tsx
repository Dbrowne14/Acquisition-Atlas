"use client";
import * as D from "@radix-ui/react-dialog";
import { useUI } from "@/lib/store/ui";

/** Confirmation for the few irreversible actions (replace/clear workspace, discard a form, unlock baseline). */
export const Confirm = () => {
  const c = useUI((s) => s.confirm);
  const set = useUI((s) => s.set);
  const close = () => set({ confirm: null });
  return (
    <D.Root open={!!c} onOpenChange={(o) => !o && close()}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-[60] bg-[#0B1A2C]/45" />
        <D.Content className="fixed top-1/2 left-1/2 z-[70] w-[calc(100vw-32px)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 rounded border border-line bg-white p-5 shadow-xl">
          <D.Title className="text-[15px] font-semibold">{c?.title}</D.Title>
          <D.Description className="mt-2 text-[12.5px] leading-relaxed text-muted">{c?.body}</D.Description>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className="btn" onClick={close}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              autoFocus
              onClick={() => {
                const fn = c?.fn;
                close();
                fn?.();
              }}
            >
              {c?.ok}
            </button>
          </div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
};
