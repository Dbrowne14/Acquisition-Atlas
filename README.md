# Acquisition Atlas

A strategic acquisition simulator for corporate development teams. It answers one question: **does this acquisition move us towards the business we said we wanted to be, at a price we can justify?**

It runs from strategy to recommendation: objectives → weighted capability gaps → target universe → pro forma transformation → price discipline (stress test, maximum acceptable EV) → management recommendation and a one-page committee summary.

All demo data is fictional. Atlas is deliberately **not** a CRM, deal pipeline, document store or full valuation model.

## Running it

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm test         # calculation, acceptance and screen-render tests (Vitest)
pnpm typecheck
pnpm build        # production build; deploys to Vercel with zero configuration
```

Data is saved automatically in the browser (`localStorage`, key `acquisition-atlas-workspace-v2`). The Workspace menu loads or resets the demo dataset, clears the workspace, or starts a new group with Quick start.

## Workspaces

| # | Workspace | Tabs |
|---|---|---|
| 01 | Group Profile | Overview · Edit group · Objectives |
| 02 | Strategic Gap Analysis | Gaps · Heatmap · Manage capabilities |
| 03 | Target Universe | Table · Opportunity matrix (with target profile panel) |
| 04 | Acquisition Simulator | Overview · Financials · Revenue mix · Scenarios, plus compare mode |
| 05 | Investment Assessment | Summary · Stress test · Risks and diligence, plus committee summary |

Every workspace opens on a read-only view; editing is always behind an explicit action. The selected tab is kept in the URL (`?tab=heatmap`), so views can be linked.

## Architecture

```
app/                    Next.js App Router: one route per workspace, shared shell in layout.tsx
components/shell/       Sidebar, top bar, workspace menu, setup strip, notification bar, confirm dialog
components/screens/     The five workspaces
components/dialogs/     Score panel, Quick add, target form, CSV import, Quick start, About
components/ui/          Primitives: panels, stacked bars, capability ladder, drawer/modal (Radix)
lib/calc/               PURE calculation functions. No React. Unit-tested
lib/model/              TypeScript types, Zod schemas, migrations, constants, factories
lib/data/               Fictional demo workspace
lib/store/              Zustand stores: workspace (persisted, with undo) and UI state
lib/repository/         WorkspaceRepository interface + LocalStorageRepository
lib/hooks/              Derived context, selection, URL tabs, navigation, update helpers
```

Principles carried into the code:

- **Unknown is never zero.** A figure is `{ v: number | null, s: 'c' | 'e' }`. Missing inputs make dependent outputs `null`, shown as "—" with a message naming what's missing.
- **Capabilities are never summed.** After a deal each capability is `max(group, target − integration discount)`, so overlaps count once.
- **Recurring % comes from combined £**, never averaged percentages.
- `lib/calc` is framework-free, so the same functions can run on a server or feed an Excel export.

## The `WorkspaceRepository` swap point

Every read and write goes through one interface (`lib/repository/types.ts`):

```ts
interface WorkspaceRepository {
  load(): Workspace | null;   // validated with Zod and migrated
  save(ws: Workspace): void;
  clear(): void;
  subscribe(cb: (ws: Workspace | null) => void): () => void;
  available(): boolean;
}
```

Only `LocalStorageRepository` exists today. The Zustand store reaches persistence only through this interface (`lib/store/workspace.ts`), so a Supabase or Postgres implementation is a drop-in replacement: implement the five methods and export it as `repository`. The UI and calc layers don't change.

Saved data is validated with Zod on load, and older prototype data is migrated: capability `basis` and `impAuto` are added, the strategy baseline is added, and "Project Atlas" is renamed to "Project Halden".

## Tests

- `lib/calc/rules.test.ts`: every calculation rule (capability scoring, importance, gaps, post-deal levels, target figures, simulation, mix, scorecard, stress test, signal, completeness, formatting, CSV).
- `lib/calc/acceptance.test.ts`: the acceptance figures from the demo data (for example, Halden closes 57% of the weighted gap at EV £32.0m, a 15.1% yield and **Proceed**).
- `components/__tests__/screens.test.tsx`: server-renders every workspace tab and dialog with the demo data and checks that the acceptance figures appear in the UI.

## Next stage

- **Shared workspace:** Supabase or Postgres behind `WorkspaceRepository`, with SSO, roles (corporate development, finance, committee) and an audit log of score, assumption and recommendation changes.
- **CRM sync:** two-way target sync with DealCloud, Affinity or Salesforce.
- **Market data:** financials and comparables from PitchBook or Capital IQ, flagged as estimates until confirmed.
- **Excel model export:** hand assumptions to the team's valuation model; `lib/calc` runs anywhere.
- **Deal programme planner:** sequence several acquisitions against budget and capability gaps.
- **Post-deal tracking:** compare realised synergies and capability uplift with the investment case.
