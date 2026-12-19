"use client";
import { About } from "./About";
import { CsvImport } from "./CsvImport";
import { QuickAdd } from "./QuickAdd";
import { QuickStart } from "./QuickStart";
import { ScorePanel } from "./ScorePanel";
import { TargetForm } from "./TargetForm";

/** Dialogs and drawers that can open from any workspace. */
export const GlobalDialogs = () => (
  <>
    <ScorePanel />
    <QuickAdd />
    <TargetForm />
    <CsvImport />
    <QuickStart />
    <About />
  </>
);
