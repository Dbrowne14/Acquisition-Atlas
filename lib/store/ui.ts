"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Target } from "@/lib/model/types";

export interface CapPanelState {
  id: string;
  tid: string | null;
  edit?: boolean;
}

export interface WizardState {
  mode: "add" | "edit";
  step: number;
  draft: Target;
  err: string;
}

export interface ConfirmState {
  title: string;
  body: string;
  ok: string;
  fn: () => void;
}

interface UIState {
  sel: string | null;
  cmp: string | null;
  compare: boolean;
  hideSetup: boolean;
  gapSel: string | null;
  capP: CapPanelState | null;
  wizard: WizardState | null;
  quick: Target | null;
  csv: boolean;
  quickStart: boolean;
  about: boolean;
  committee: boolean;
  assumOpen: boolean;
  confirm: ConfirmState | null;
  activeScen: string | null;
  // Target Universe filters
  filter: string;
  statusF: string;
  search: string;
  sort: string;
  moreOpen: boolean;
  set: (patch: Partial<UIState> | ((s: UIState) => Partial<UIState>)) => void;
  ask: (c: ConfirmState) => void;
}

export const useUI = create<UIState>()(
  persist(
    (set) => ({
      sel: null,
      cmp: null,
      compare: false,
      hideSetup: false,
      gapSel: null,
      capP: null,
      wizard: null,
      quick: null,
      csv: false,
      quickStart: false,
      about: false,
      committee: false,
      assumOpen: false,
      confirm: null,
      activeScen: null,
      filter: "all",
      statusF: "all",
      search: "",
      sort: "gap",
      moreOpen: false,
      set: (patch) => set((s) => (typeof patch === "function" ? patch(s) : patch)),
      ask: (confirm) => set({ confirm }),
    }),
    {
      name: "acquisition-atlas-ui",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({ sel: s.sel, cmp: s.cmp, hideSetup: s.hideSetup, sort: s.sort }),
    },
  ),
);
