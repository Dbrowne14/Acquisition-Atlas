"use client";
import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";
import { setCurrency } from "@/lib/calc/format";
import { demoWorkspace } from "@/lib/data/demo";
import type { Workspace } from "@/lib/model/types";
import { repository } from "@/lib/repository/localStorage";

type Persisted = { ws: Workspace };

/** Adapts the WorkspaceRepository to zustand's persist middleware. */
const repoStorage: PersistStorage<Persisted> = {
  getItem: () => {
    const ws = repository.load();
    return ws ? { state: { ws }, version: 2 } : null;
  },
  setItem: (_name, value) => repository.save(value.state.ws),
  removeItem: () => repository.clear(),
};

interface WorkspaceState {
  ws: Workspace;
  /** Snapshot to restore with Undo (after deletions and workspace replacement). */
  undo: Workspace | null;
  toast: string;
  hydrated: boolean;
  storageOk: boolean;
  update: (fn: (ws: Workspace) => Workspace) => void;
  /** Apply a deletion immediately, with Undo in the notification bar. */
  remove: (label: string, fn: (ws: Workspace) => Workspace) => void;
  replace: (ws: Workspace, toast: string, undoable?: boolean) => void;
  notify: (toast: string) => void;
  restore: () => void;
  dismiss: () => void;
}

export const useWorkspace = create<WorkspaceState>()(
  persist(
    (set) => ({
      ws: demoWorkspace(),
      undo: null,
      toast: "",
      hydrated: false,
      storageOk: true,
      update: (fn) => set((s) => ({ ws: fn(s.ws), undo: null })),
      remove: (label, fn) => set((s) => ({ ws: fn(s.ws), undo: s.ws, toast: label })),
      replace: (ws, toast, undoable = false) => set((s) => ({ ws, undo: undoable ? s.ws : null, toast })),
      notify: (toast) => set({ toast }),
      restore: () => set((s) => (s.undo ? { ws: s.undo, undo: null, toast: "Restored" } : {})),
      dismiss: () => set({ toast: "", undo: null }),
    }),
    {
      name: "acquisition-atlas-workspace-v2",
      storage: repoStorage,
      version: 2,
      skipHydration: true,
      partialize: (s) => ({ ws: s.ws }),
    },
  ),
);

// Keep the money formatters on the workspace's reporting currency. This listener is registered
// before any component subscribes, so it runs before React re-renders with the new workspace.
setCurrency(useWorkspace.getState().ws.group.currency);
useWorkspace.subscribe((s, prev) => {
  if (s.ws.group.currency !== prev.ws.group.currency) setCurrency(s.ws.group.currency);
});

let started = false;
/** Hydrate from storage once on the client, and follow changes made in other tabs. */
export const startPersistence = async () => {
  if (started) return;
  started = true;
  const ok = repository.available();
  await useWorkspace.persist.rehydrate();
  useWorkspace.setState({ hydrated: true, storageOk: ok });
  repository.subscribe((ws) => {
    if (ws && ws !== useWorkspace.getState().ws) useWorkspace.setState({ ws, undo: null });
  });
};
