# Acquisition Atlas

A strategic acquisition simulator for corporate development teams. It answers one question: **does this acquisition move us towards the business we said we wanted to be, at a price we can justify?**

It runs from strategy to recommendation: objectives → weighted capability gaps → target universe → pro forma transformation → price discipline (stress test, maximum acceptable EV) → management recommendation and a committee summary that leads with the decision.

All demo data is fictional. Atlas is deliberately **not** a CRM, deal pipeline, document store or full valuation model.

## Running it

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm test         # calculation, acceptance and screen-render tests (Vitest)
pnpm typecheck
pnpm build        # production build; deploys to Vercel with zero configuration
```

Data is saved automatically in the browser (`localStorage`, key `acquisition-atlas-workspace-v2`). The Workspace menu loads or resets the demo dataset, clears the workspace, starts a new group with Quick start, and exports or imports the whole workspace as JSON. Imported files go through the same Zod validation and migration as saved data, and an import can be undone.

## Workspaces

| # | Workspace | Tabs |
|---|---|---|
| 01 | Group Profile | Overview · Edit group · Objectives |
| 02 | Strategic Gap Analysis | Gaps · Heatmap · Manage capabilities |
| 03 | Target Universe | Table · Opportunity matrix (with target profile panel) |
| 04 | Acquisition Simulator | Overview · Financials · Revenue mix · Scenarios, plus compare mode |
| 05 | Investment Assessment | Summary · Stress test · Risks and diligence, plus a two-page committee summary (page 1: the decision in one sentence, three numbers, why, what must be true and the downside; page 2: supporting detail) |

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
- **Recurring % comes from combined money**, never averaged percentages.
- **Capabilities are scored on materiality, not absolute size.** Evidence-based scores measure a capability's revenue as a share of the group's revenue (2% = 1, 6% = 2, 16% = 3, 30% = 4, 60% = 5), so the same scale works for a £50m group and a £5bn one. At £50m the bands are £1m / £3m / £8m / £15m / £30m.
- **Stress is per deal, the hurdle is policy.** Each target keeps its own stress case (`stressBy`), so stressing one deal never moves another's signal. The hurdle rate applies to every target.
- **One reporting currency** (£, $ or €) per workspace; figures switch to "bn" from a billion. No FX conversion is applied.
- **Synergies ramp up; they don't arrive on day one.** Yield is run-rate EBITDA contribution ÷ (total investment + synergy ramp-up shortfall). With a straight-line ramp over N years the shortfall is (N − 1) ÷ 2 years of run-rate synergies, charged once. Budget use stays cash only.
- **The decision rule is explicit and editable.** The indicative signal is a 2×2 of price (yield vs hurdle) and strategy (share of the weighted gap closed). The thresholds (45% to Proceed, 25% for conditions, 80% of hurdle as a near miss) and the attrition margin are group policy, edited in Investment Assessment › Stress test and shown as a rule table.
- **The committee reads the answer first.** The headline sentence is generated from the figures (`lib/calc/committee.ts`), so it always matches them and says plainly when headroom is thin or the downside fails.
- **Every slider has a typed box.** Sliders cover the usual range for the target's size; typed values go beyond it, and clearing the box returns to the target profile figure.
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

Saved data is validated with Zod on load, and older prototype data is migrated: capability `basis` and `impAuto` are added, the strategy baseline is added, "Project Atlas" is renamed to "Project Halden", the old shared stress case is replaced by per-target stress (every target starts on base), and the currency defaults to GBP.

## Tests

- `lib/calc/rules.test.ts`: every calculation rule (capability scoring and scale invariance, importance, gaps, post-deal levels, target figures, simulation, mix, scorecard, stress test, per-target stress independence, signal, completeness, currency formatting, CSV, migration).
- `lib/calc/acceptance.test.ts`: the acceptance figures from the demo data (for example, Halden closes 57% of the weighted gap at EV £32.0m, a 14.8% yield after the synergy ramp-up and **Proceed**).
- `components/__tests__/screens.test.tsx`: server-renders every workspace tab and dialog with the demo data and checks that the acceptance figures appear in the UI.

## Next stage

- **Shared workspace:** Supabase or Postgres behind `WorkspaceRepository`, with SSO, roles (corporate development, finance, committee) and an audit log of score, assumption and recommendation changes.
- **CRM sync:** two-way target sync with DealCloud, Affinity or Salesforce.
- **Market data:** financials and comparables from PitchBook or Capital IQ, flagged as estimates until confirmed.
- **Excel model export:** hand assumptions to the team's valuation model; `lib/calc` runs anywhere.
- **Deal programme planner:** sequence several acquisitions against budget and capability gaps.
- **Post-deal tracking:** compare realised synergies and capability uplift with the investment case.
