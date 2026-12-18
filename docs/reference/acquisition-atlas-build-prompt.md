# Build prompt: Acquisition Atlas (Next.js on Vercel)

Paste everything below the line into your coding assistant (Claude Code, Cursor or v0). Put the two reference files in the project root first:

- `demo-data.json`: the complete fictional demo workspace (group, capabilities, objectives, 12 targets). Use it exactly.
- `reference-logic.js`: the prototype's working logic. It is the source of truth for every calculation and rule. Port the behaviour, not the code style.

---

## 1. What you're building

**Acquisition Atlas** is a strategic acquisition simulator for corporate development teams. It answers one question: *does this acquisition move us towards the business we said we wanted to be, at a price we can justify?*

It is a **portfolio prototype** for Corporate Development Manager interviews. Priorities, in order:

1. Ease of use for management: read-first screens, clear decisions, minimal input effort.
2. Strategic decision-making: strategy → capability gaps → targets → transformation → price discipline → recommendation.
3. Financial integrity: calculations exactly as specified below.
4. Built so it can plug into a backend and external data at a later stage, without needing one now.

All data is fictional. It is **not** a CRM, deal pipeline, document store or full valuation model. No authentication, contact management, live data feeds or AI chat.

A working prototype exists. Rebuild it faithfully as a production-quality Next.js codebase, with the same screens, behaviour, numbers and visual identity. Don't redesign it.

## 2. Tech stack

- **Next.js 15 (App Router) + TypeScript (strict)**, deployed on **Vercel**.
- **Tailwind CSS** with the design tokens in section 4. Use **Radix UI** primitives (Dialog, Tabs, Select, Tooltip, Slider) for accessible behaviour. No heavy component library styling.
- **Zustand** for state, with the `persist` middleware writing to `localStorage` (key `acquisition-atlas-workspace-v2`). No server database in this version.
- **Zod** for validating forms, imports and persisted data (with migration of older saved data).
- **Papa Parse** for CSV import.
- **Vitest** for unit tests of all calculation functions.
- Fonts with `next/font`: **Inter** (UI) and **IBM Plex Mono** (all figures).
- Charts are simple, custom div/SVG bars (stacked 100% bars, capability ladders, a scatter matrix). No chart library is needed.
- Print styles for the committee summary (A4, one page).

### Architecture (important for the "next stage" story)

```
/app
  layout.tsx                 sidebar, top bar, setup strip, notification bar
  page.tsx                   redirects to /profile
  profile/page.tsx           tabs: overview | edit | objectives
  gaps/page.tsx              tabs: gaps | heatmap | manage
  targets/page.tsx           tabs: table | matrix (+ profile side panel)
  simulator/page.tsx         tabs: overview | financials | mix | scenarios; compare mode
  assessment/page.tsx        tabs: summary | stress | risks
/components                  UI pieces (CapabilityLadder, StackedBar, ScorePanel, Drawer, …)
/lib/calc                    PURE functions only, no React. Every rule in section 6, unit-tested
/lib/model                   TypeScript types + Zod schemas (section 5)
/lib/data/demo.ts            loads demo-data.json
/lib/store                   Zustand store, actions, undo, persistence, migrations
/lib/repository              WorkspaceRepository interface + LocalStorageRepository
```

- Keep the selected tab in the URL (`?tab=heatmap`) so views are linkable.
- All reads and writes go through a `WorkspaceRepository` interface (`load`, `save`, `subscribe`). Implement only `LocalStorageRepository` now. A later Supabase or Postgres version must be a drop-in swap.
- Keep `lib/calc` framework-free so the same functions could later run on a server or in an Excel export.

## 3. Global layout

- **Left sidebar** (navy, about 236px): logo mark plus "Acquisition Atlas" and the tagline "See how acquisitions change your business". Below that, five numbered workspaces: 01 Group Profile, 02 Strategic Gap Analysis, 03 Target Universe, 04 Acquisition Simulator, 05 Investment Assessment. Then a "How Atlas fits your team →" button, and an acquirer summary (name, revenue, EBITDA, budget). Show the "demo data is fictional" note when demo data is present.
- **Top bar**: breadcrumb "{Group} / Workspace n of 5", the page title, an "Active target" chip (name and EV), and a **Workspace** menu button showing the mode ("Demo dataset" or "Your workspace").
- **Workspace menu**:
  - "Start a new group · Quick start"
  - "Load demo data" (enabled when not in demo mode; confirm before replacing)
  - "Reset demo data" (demo mode only)
  - "Clear workspace and start from scratch" (confirm; afterwards open Quick start)
  - A storage status line.
- **Setup strip** (below the header, only while setup is incomplete): five pills.
  - Group financials · Revenue breakdown (optional) · Capabilities · Objectives (optional) · First target.
  - States: done ✓, next →, open ○. Show a "Next: …" hint.
  - Show "✓ Ready to simulate" once revenue, EBITDA and at least one capability gap exist.
  - On an empty workspace, show a "Quick start · 3 minutes" button.
  - The strip can be dismissed.
- **Notification bar** (dark teal): confirmations, plus an **Undo** button after deletions and after Quick start replaces a workspace.
- **Every workspace opens on a read-only main view.** Editing lives in its own tab, panel or drawer, behind an explicit Edit action.

## 4. Visual identity (keep exactly)

- Navy `#0B1A2C` (sidebar, primary dark buttons), slate navy `#1E3A5F` (existing capability, charts), ink `#17212F`, muted text `#5B6778`, lines `#E3E7ED`, surface `#F6F7F9`, panels white.
- Teal `#0F766E` for acquired capability and positive change. Light teal `#2FA394` and `#93D5CA`. Tint `#F3FAF8`.
- Amber `#C2793A` and dark `#8A4B0F` for gaps, warnings and estimates. Tint `#FBF1E6`.
- Thin 1px borders, 4px radius, no gradients, no emoji, no oversized headings. Section labels are 10.5px uppercase with letter-spacing.
- Figures use IBM Plex Mono with tabular numbers. "est." tags are amber. "Unknown" is shown in grey italic.
- Accessibility: real buttons, labels and `aria-*` attributes; WCAG AA contrast; focus states; Esc closes dialogs and drawers; Enter advances form steps.
- Desktop first, but must not break at tablet width (wrapping flex layouts, horizontal scroll for wide tables).

## 5. Data model (TypeScript)

```ts
type Status = 'c' | 'e';                         // confirmed | estimate
type Fig = { v: number | null; s: Status };      // v === null means UNKNOWN. Never treat it as 0.

interface Workspace {
  v: 2; mode: 'demo' | 'custom';
  group: { name: string; rev: number|null; ebitda: number|null; rec: number|null; budget: number|null; home: string|null }; // home = geography id
  caps: Capability[];
  segs: Category[]; geos: Category[]; secs: Category[];   // group revenue by segment / geography / customer sector, £m
  objs: Objective[];
  targets: Target[];
  scenarios: Scenario[];
  assump: Record<targetId, Partial<DealAssumptions>>;     // simulator overrides
  rec: Record<targetId, Recommendation>; notes: Record<targetId, string>;
  hurdle: number;      // % run-rate EBITDA yield, default 14
  discount: number;    // capability integration discount, default 0.5
  pins: string[];      // up to 4 targets pinned to the simulator
  stress: Stress; scen: 'down'|'base'|'up'|'custom';
  baseline: { locked: boolean; at?: string; unlockedAt?: string };
}
interface Category { id: string; name: string; v: number }
interface Capability {
  id: string; name: string;
  cur: number;          // used only when basis = 'judgement'
  des: number;          // desired level 0–5 (0.5 steps)
  imp: number; impAuto: boolean;   // importance 1–5; auto = derived from objectives
  basis: 'evidence' | 'judgement';
  segs: string[]; geos: string[];  // revenue lines that evidence this capability
  gm: number|null; bench: number;  // gross margin % and benchmark %
  overlay: number;                 // management adjustment, −1.5…+1.5 in 0.5 steps
  why: string;                     // required reason when judgement is used
}
interface Objective { id: string; text: string; pr: 'High'|'Medium'|'Low';
  kind: 'caps'|'rec'|'margin'|'segMax'|'intl'; caps?: string[]; seg?: string; target?: number }
interface Target {
  id: string; demo?: boolean; source: string; created: number; updated?: number|null;
  codename: string; name: string; desc: string; sub: string; hq: string; presence: string;
  ownership: string; model: string; status: Status6;
  fin: { rev: Fig; ebitdaR: Fig; ebitdaN: Fig; rec: Fig; growth: Fig; ev: Fig; mult: Fig; netDebt: Fig };
  valBasis: 'ev' | 'mult';
  segs: Record<catId, number>; geos: Record<catId, number>; secs: Record<catId, number>; // £m
  caps: Record<capId, number>;     // target's own strength 0–5
  customers: string; expansion: string; ip: string;
  deal: { cs: Fig; rs: Fig; margin: Fig; integ: Fig; fee: Fig };  // £m, £m, %, £m, % of EV
  cx: 'Low'|'Low–Medium'|'Medium'|'Medium–High'|'High';
  risks: string[]; thesis: string; oneLine: string; dir: string; synNote: string;
  integList: string[]; dd: string[]; notes: string;
}
```

- **Statuses:** Screening, Monitoring, Approached, Under evaluation, Due diligence, On hold, Declined.
- **Subsectors:** Vertical SaaS, Cybersecurity, Data & analytics, Cloud infrastructure, Managed IT services, Other.
- **Data sources:** "Demo dataset", "Quick add", "Manual entry", "CSV import", "Copy of …". Show the source with added and updated dates.

## 6. Calculation rules (implement in `lib/calc`, unit-test every one)

Port these exactly from `reference-logic.js`. **Never treat an unknown as zero.** If an input is missing, the dependent output is `null` and shows as "—", with a message naming what's missing.

**Capability score (group)**
- `revScore(£m)`: piecewise-linear through (0,0), (1,1), (3,2), (8,3), (15,4), (30,5). Values above £30m score 5.
- Evidence basis:
  - `rev` = sum of the mapped segments' and geographies' £m.
  - `rs` = `revScore(rev)`.
  - Margin is applied only if `gm` is known and `rev ≥ 1`: `ms = clamp(5 × gm / (1.5 × bench), 0, 5)`.
  - `anchor` = margin applied ? `0.7 × rs + 0.3 × ms` : `rs`.
  - `raw` = `clamp(anchor + overlay, 0, 5)`.
  - **score** = round `raw` once to the nearest 0.5.
- Judgement basis: score = `cur`, rounded to the nearest 0.5.

**Importance**
- If `impAuto`: the maximum over linked capability objectives of High = 5, Medium = 3, Low = 1. Default 1 if no objective is linked.
- Otherwise the manual `imp`.

**Gap**
- `gap` = max(0, des − score).
- `totW` = Σ imp × gap.

**After a deal** (for a list of targets)
- `after` = min(5, max(group score, max over targets of (target cap − discount))).
- Scores are **never summed**, so overlaps count once.
- `closed` = max(0, min(gap, after − score)).
- **Weighted gap closed** = Σ imp × closed ÷ totW (null if totW = 0).

**Target figures**
- normE = ebitdaN, falling back to ebitdaR; flag "using reported EBITDA".
- EV:
  - valBasis 'mult': mult × normE (only if normE > 0).
  - Otherwise: `ev`.
- Multiple = EV ÷ normE (only if normE > 0).

**Deal assumptions** (defaults from the target, overridable in the simulator)
- `mult`, `normE`.
- `cs`, `rs`, `integ`: null means "not assessed". Treat as 0 in the maths, but list it as not assessed.
- `margin` default 40%, `fee` default 3%, `years` default 2.

**Simulation** (one or more targets; group G)
- revPF = G.rev + Σ rev
- eStand = G.ebitda + Σ normE
- synergy EBITDA = Σ (cs + rs × margin%)
- ePost = eStand + syn
- revPost = revPF + Σ rs
- **Recurring % = (G.rev × G.rec% + Σ rev × rec%) ÷ revPF.** Always from combined £, never averaged percentages.
- Margins:
  - m0 = G.ebitda ÷ G.rev
  - mPF = eStand ÷ revPF
  - mPost = ePost ÷ revPost
- EV = mult × normE.
- Investment:
  - fees = EV × fee%
  - **Total investment = EV + fees + integration**
  - **Equity price = EV − net debt** (unknown if net debt is unknown)
- Multiples:
  - headline = EV ÷ normE
  - synergy-adjusted = EV ÷ (normE + syn)
- Run-rate EBITDA yield = (normE + syn) ÷ total investment.
- Budget used = total ÷ budget.
- Year-1 EBITDA = eStand + syn ÷ years.
- Mix before/after (segments, geographies, sectors, recurring):
  - Group £ plus target £ per category.
  - Any unallocated revenue shows as an "Unallocated" slice, never dropped.
  - Each row shows before %, after %, change in points, and "New" for categories that were zero before.
- Revenue outside home market = non-home geography £ ÷ revPF.

**Objective scorecard**
- Capability objectives:
  - No gap → "No gap"
  - All gaps closed → "Addressed"
  - Some improvement → "Partly addressed"
  - Otherwise → "Not addressed"
- Metric objectives (rec ≥, margin (post-synergy) ≥, segment share ≤, outside-home share ≥):
  - Met / Improved / Unchanged / Worse
  - "Insufficient data" if a needed input is unknown.

**Stress test** (current target)
- Inputs:
  - synergy realisation %, default 100
  - customer attrition % of target revenue, default 0
  - EBITDA normalisation %, default 0
  - integration overrun %, default 0
  - valuation change %, default 0
- normE′ = normE × (1 + norm%)
- lost EBITDA = rev × attr% × 0.45
- syn′ = syn × real%
- EV′ = EV × (1 + val%). Price stays on vendor EBITDA.
- integ′ = integ × (1 + overrun%)
- contribution = normE′ − lost + syn′
- inv′ = EV′ × (1 + fee%) + integ′
- yield = contribution ÷ inv′
- **Illustrative maximum acceptable EV** = max(0, (contribution ÷ hurdle − integ′) ÷ (1 + fee%))
- Headroom = max EV − EV′
- Presets:
  - Downside: 50 / 8 / −10 / +50 / +10
  - Base: 100 / 0 / 0 / 0 / 0
  - Upside: 120 / 0 / 0 / 0 / −5

**Indicative signal** (strat = weighted gap closed; h = hurdle)
- No valuation or EBITDA → "Insufficient data"
- yield ≥ h and strat ≥ 45% → **Proceed**
- yield ≥ h and strat ≥ 25% → **Proceed subject to conditions**
- yield ≥ h → **Defer**
- yield ≥ 0.8h or strat ≥ 45% → **Defer**
- Otherwise → **Reject**
- Append "Based partly on n estimated figure(s)" where relevant.
- The management recommendation (four buttons) can override the signal, and the screen flags the override.

**Data completeness**: the share of 12 key items that are known: rev, ebitdaR, ebitdaN, rec, growth, netDebt, cs, rs, integ, valuation, any capability score, description.

**Formatting**: £ with 1 decimal and "m"; % with 1 decimal; multiples with 1 decimal and "x"; changes as "+1.5 pts"; unknown as "—" or "Unknown". Unicode minus for negatives.

## 7. Screens

### 01 Group Profile. Tabs: Overview (default, read-only) | Edit group | Objectives
- **Overview**:
  - KPI strip: Revenue, EBITDA (with margin), Recurring %, Home market, Acquisition budget.
  - **Capability map**: tiles coloured by strength (≥4 navy, ≥3 slate, else light), showing a 5-segment meter, gap status, and basis label. Clicking a tile opens the **Score panel**.
  - Objectives as a read-only list with priority chips.
  - Read-only stacked bars for revenue by segment, geography, sector, and recurring vs non-recurring.
  - Baseline lock chip in the tab bar.
- **Edit group**:
  - Name, revenue, EBITDA, recurring %, home market (select), budget.
  - Breakdown editors (name, £m, remove, add) with an allocation warning.
  - **Paste from Excel**: two columns, name and £m; matching names are updated and new ones added.
- **Objectives**: text, type (capability gap / metric), linked capabilities or segment, target %, priority (cycles High/Medium/Low), delete with undo. All disabled while the baseline is locked.

### 02 Strategic Gap Analysis. Tabs: Gaps (default) | Heatmap | Manage capabilities
- **Gaps**:
  - A three-step flow strip: Corporate strategy (objectives) → Capability gaps (count, weighted gap) → Acquisition opportunities (targets closing at least one gap of importance 3 or more).
  - A read-only gap table: name, linked objective, current score button (opens the Score panel), desired, gap bar, importance with source, weighted gap. Clicking a row selects the gap.
  - **Selected gap** panel: the targets that close it, ranked by points closed, each with Profile and Simulate buttons, plus "Open Target Universe filtered to this gap".
- **Heatmap**: capabilities × targets, with cells shaded by the share of the gap closed. Show "+x.x" for points closed and "overlap" where there's no gap but both sides are strong.
- **Manage capabilities**:
  - Table with View/Edit per row and "+ Add capability" (opens the Score panel in edit mode).
  - A "Scoring methodology" link.
  - Integration discount setting and its explanation.
  - All blocked while the baseline is locked.

**Score panel** (right-hand drawer, read-only by default, **Edit** button; Done/Remove in edit mode)
- Shows: name, desired level, importance (auto from objective, or manual with "Use objective priority").
- Evidence/judgement bar showing what share of the score is evidence and what share is judgement.
- Basis toggle.
- For evidence-based scores, the numbered steps:
  1. Revenue (70%): pick the revenue lines; shows the bands.
  2. Gross margin (30%): margin and benchmark inputs, with an explanation.
  3. Evidence anchor: the formula shown in full.
  4. Management adjustment: −/+ in 0.5 steps.
  - Then the final score line (e.g. "1.56 + 0.0 = 1.56 → 1.5").
- A reason field (required when judgement is used).
- When opened from a target: the target's own score, a revenue-only evidence suggestion with a "Use evidence score" button, and the post-deal result with its explanation ("Higher of group 1.5 and target 4.5 − 0.5 discount = 4.0 · counted once").

### 03 Target Universe. Tabs: Table (default) | Opportunity matrix
- **Toolbar**: "+ Add target" (opens Quick add) and search. A "Filter, sort and import" button reveals:
  - status filter, sort, "Full target form", "Import targets";
  - gap filter chips: each capability with a gap, "Recurring ≥ 80%", "Incomplete data".
  - A "Showing: … · Clear" tag appears when any filter is active.
- **Table** (read-only rows; click to select):
  - Target (name, company, subsector · HQ · source, "Addresses: …").
  - Status, revenue, EBITDA · margin, recurring, EV · multiple, gap-closed bar, data completeness %.
  - "est." tags for estimates; "Unknown" in grey.
- **Matrix**:
  - Axes: EV (x) and weighted gap closed (y), auto-scaled.
  - Quadrants: "Priority · high contribution, accessible price" (tinted), "Strategic but costly", "Opportunistic tuck-ins", "Low priority".
  - Bubbles: size by revenue, colour by subsector; filtered-out targets dimmed.
  - Lists the targets that can't be plotted ("valuation or capability data missing").
- **Target profile panel**:
  - Status select; Edit / Duplicate / Pin to simulator / Delete (with undo).
  - Completeness, estimate count and source; a missing-data warning with a "Complete profile" link.
  - Description, **Simulate acquisition** (primary), "Compare with X side by side".
  - Thesis; a figures grid; capability contribution bars (click to open the Score panel); gaps addressed; IP; integration complexity; key risks.

**Quick add** (one screen)
- Fields: name (the only required field), subsector, status; revenue, EBITDA and EV (saved as estimates).
- One-tap 0–5 strength for each capability gap, highest priority first.
- A live preview line ("Gap closed 27% · EV/EBITDA 9.0x · EBITDA margin 25.0%").
- Buttons: Save, Save and simulate, "Add full detail instead".

**Full target form** (five steps, can be saved at any step)
1. **Overview**: company name, codename, description, subsector, status, HQ, presence, ownership, business model.
2. **Financial profile**:
   - Every number has a Confirmed/Estimate toggle; blank means Unknown.
   - Revenue, growth, reported and normalised EBITDA, recurring %, net debt.
   - Valuation basis toggle (EV or multiple) with implied figures shown.
   - Breakdowns by segment and geography (add a new market inline).
3. **Strategic contribution**: a 0–5 slider per capability with a live effect ("Closes 2.5 of 2.5 gap" / "Overlap: counted once") and the evidence suggestion; derived lists of gaps addressed and overlaps; customer sectors £m; customer, expansion and IP notes.
4. **Acquisition assumptions**: cost and revenue synergies, incremental margin, integration costs, fees, complexity, direction label, thesis, risks, integration considerations, diligence questions (one per line).
5. **Review**: completeness, missing items, gap closed, pro forma revenue, EV and equity price, total investment and budget used.

Validation: revenue > 0; EBITDA ≤ revenue; percentages between 0 and 100; no negative amounts except net debt.

**CSV import** (four steps)
1. Download a template (including one column per capability); upload a file **or** paste CSV text.
2. Auto-map columns by name; review the mapping.
3. Preview with validation: errors skip the row, warnings import it as incomplete. Blank numbers become Unknown; values like £, commas and "m" are parsed.
4. Confirm. Imported figures are marked as estimates, with source "CSV import".

### 04 Acquisition Simulator. Tabs: Overview (default) | Financials | Revenue mix | Scenarios
- **Control bar**: quick buttons for pinned targets (or the first three), an "All targets" select, and "Compare side by side" with a "versus" select.
- **Tab bar, right-hand side**: "Adjust assumptions" (shows a "modified" tag when changed) and "Assess investment →".
- A missing-data banner with "Complete target data" / "Set up group".
- **Overview**:
  - Today vs pro forma panel: revenue, standalone margin, recurring %, revenue outside home market, each with change in points.
  - Weighted gap closed (large teal %) with the strategic-direction label.
  - **Capability ladder**: existing (navy), acquired (teal), remaining gap (amber dashed), desired-level tick, status. Click a name to open the Score panel.
  - Summary cells: gaps addressed, remaining gaps, newly acquired capabilities, overlap.
- **Financials**:
  - Pro forma table: Group today | Target (normalised) | Pro forma standalone | **Synergies (assumed, teal column)** | Pro forma post-synergy. Rows: revenue, EBITDA, margin, recurring £ and %, Year-1 phased EBITDA.
  - Valuation tiles: EV, equity price, total investment, multiples, yield, fees, integration, net debt.
  - Budget utilisation bar (EV / fees / integration) with the amount left or the overrun.
- **Revenue mix**: before/after stacked bars for segments, geography (new markets listed), recurring, and sector (new sectors listed).
- **Scenarios**:
  - Save the current assumptions plus stress test plus hurdle under a name; open, duplicate or delete with undo.
  - Comparison table: current vs saved scenarios across multiple, normalised EBITDA, EV, equity, total investment, synergies, post-synergy EBITDA, synergy-adjusted multiple, budget used, stress yield, max EV.
- **Adjust assumptions drawer** (right-hand side): sliders for multiple, normalised EBITDA, fees, cost synergies, revenue synergies, incremental margin, timing (1–4 years), integration costs. Show notes such as "Not assessed: move to set". Include "Reset to profile".
- **Compare mode**: two columns (accent teal and navy), each with:
  - gap closed, direction and one-liner, compact ladder;
  - 8 KPIs: revenue, recurring, post-synergy margin, outside home, EV/equity, all-in investment and budget %, synergy-adjusted multiple, yield vs hurdle;
  - mix bars and the objective scorecard.
  - Below them, a navy "If you acquired both" band: combined gap closed, budget fit message, KPIs.

### 05 Investment Assessment. Tabs: Summary (default) | Stress test | Risks and diligence
- **Header**: target buttons and select, a **Committee summary** button, and the current management recommendation chip.
- **Summary**:
  - Thesis.
  - Objective scorecard with detail lines.
  - Financial implications (before → after).
  - Valuation assessment: EV vs maximum EV bar, headroom text, multiples.
  - Expected synergies.
  - **Management recommendation**: indicative signal with reasons, four choice buttons, override warning, conditions and rationale text.
- **Stress test**:
  - Downside/Base/Upside buttons and five sliders (custom).
  - Hurdle input.
  - Outputs: contribution, investment, yield vs hurdle bar, maximum EV, headroom.
  - Scenario table.
  - Disclaimer: a pre-tax screening heuristic, not a DCF/IRR.
- **Risks and diligence**: integration considerations with complexity, principal risks, outstanding diligence questions (auto-adding "Obtain X (currently unknown)").
- **Committee summary**:
  - A one-page A4 sheet: header (group, target, date, recommendation chip, fictional-data flag), thesis, strategic fit with scorecard, base-case financials, the stress table, the top 4 risks and top 5 diligence items, conditions, and a data-quality footer (source, estimates, unknowns, evidence-based vs judgement-led capability count).
  - "Print / save as PDF" prints only the sheet.

### Quick start (three steps, about 3 minutes)
1. **Basics**: group name, revenue, EBITDA (required); recurring %, budget, home market (optional).
2. **Template**: Technology services, Software, Business services, or Blank. Each pre-fills 7 capabilities with margin benchmarks plus segment and sector names (see `reference-logic.js` `TPLS`).
3. **Capability grid**: per row, a name plus one-tap 0–5 for Today and Target. Picking today sets the target to today + 1 if lower. Rows can be removed or added; unscored rows are left out.
4. **Objectives**: suggested, one per gap ("Close the gap in X"; High if the gap is 2 or more), plus "Increase recurring revenue to (rec+15, rounded to 5, max 95)%" and an optional margin objective. Tick, edit and set priority.
5. **Create group**: replaces the workspace (Undo available) and lands on Gap Analysis. Capabilities are judgement-led with the reason "Initial management view (Quick start)"; importance is auto; the home market gets 100% of revenue; the baseline is unlocked.

### Strategy baseline lock
- `baseline.locked` makes capabilities, desired levels, importance and objectives read-only everywhere: Edit becomes View, adding is disabled, and a note explains why.
- Unlocking asks for confirmation and shows "Baseline unlocked {date} · changes not yet re-agreed". Locking stamps today's date.
- The demo starts locked, "agreed 2 December 2026".

### How Atlas fits your team (dialog from the sidebar)
Four sections:
1. Where it sits in the corporate development cycle (a stage / what Atlas does / who table).
2. Design principles.
3. Scoring methodology and team settings (bands, 70/30, margin scoring, adjustment, discount, gap weighting, hurdle, stress defaults, each with "why it's a team decision").
4. Next stage of development, as a table: shared workspace and roles (SSO), target sync (DealCloud/Affinity/Salesforce), market data (PitchBook/Capital IQ), valuation model handoff (Excel), deal programme planner, post-deal tracking.

Finish with "What it deliberately isn't".

## 8. Interaction rules
- Deleting a target, objective, category, capability or scenario happens immediately, with **Undo** in the notification bar. Only clearing or replacing the whole workspace, discarding an unsaved form, and unlocking the baseline ask for confirmation.
- Everything persists to localStorage on change. Validate on load with Zod and migrate older data: add basis and impAuto to capabilities, add the baseline, and rename "Project Atlas" to "Project Halden" if found. Show a clear message if storage is unavailable.
- No decorative controls: every button must work.

## 9. Acceptance checks (must match the prototype using `demo-data.json`)

| Check | Expected |
|---|---|
| Weighted gap total | 46.5 (cyber 12.5, software 12.5, Europe 12.5, data 4.5, AI 4.5) |
| Cybersecurity score breakdown | £2.0m → 1.50; margin 18% vs 35% → 1.71; anchor 1.56 → **1.5** |
| Project Halden gap closed | **57%** |
| Halden pro forma | revenue £65.0m; standalone margin 21.5%; recurring 66.9%; outside UK 23.1% |
| Halden valuation | EV £32.0m; equity £30.0m; total investment £34.5m; 8.0x; synergy-adjusted 6.2x; yield 15.1%; budget 69% |
| Halden stress | Downside 9.5% / max £23.2m; Base 15.1% / max £34.6m; Upside 16.6% / max £36.3m |
| Halden signal | Base: **Proceed**; Downside: **Defer** |
| Nova | 27% gap closed; recurring 62.8%; EV £18.0m; equity £19.0m; yield 17.1%; budget 39%; **Proceed subject to conditions** |
| Orion | 35%; recurring 60.5%; yield 16.4%; equity Unknown |
| Sirius | 54%; 26.7x headline; yield 8.0%; **Defer** |
| Tucana | EV unknown → valuation outputs "—"; "Insufficient data"; not plotted on the matrix |
| Halden + Nova | 84% gap closed; total £53.8m vs £50.0m budget (108%); recurring 68.4% |

Write Vitest tests for these figures.

## 10. Deliverables
1. The Next.js project, deployable to Vercel with zero configuration (`npm run build` must pass, with no type errors).
2. `lib/calc` with unit tests for section 6 and the acceptance checks in section 9.
3. A README covering what it is, how to run it, the architecture, the `WorkspaceRepository` swap point, and a "Next stage" section (Supabase or Postgres with roles and an audit log, CRM and market-data sync, Excel model export, post-deal tracking).
4. Work in this order: data model and calc with tests → store and persistence → layout → workspaces 1–5 → dialogs and forms → committee summary and print → accessibility and polish. Confirm the acceptance checks before polishing.
