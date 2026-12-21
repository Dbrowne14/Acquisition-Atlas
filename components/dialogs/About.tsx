"use client";
import { bandText } from "@/lib/calc/capability";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { Modal } from "@/components/ui/Dialog";

const H = ({ n, children }: { n: string; children: React.ReactNode }) => (
  <h3 className="mt-6 mb-2 text-[13.5px] font-semibold first:mt-0">
    <span className="num mr-2 text-muted">{n}</span>
    {children}
  </h3>
);

/** "How Atlas fits your team" dialog. */
export const About = () => {
  const open = useUI((s) => s.about);
  const set = useUI((s) => s.set);
  const hurdle = useWorkspace((s) => s.ws.hurdle);
  const disc = useWorkspace((s) => s.ws.discount ?? 0.5);
  const groupRev = useWorkspace((s) => s.ws.group.rev);
  const rules = useWorkspace((s) => s.ws.rules);
  const bands = bandText(groupRev);
  const cycle = [
    ["Strategy and themes", "Records objectives and turns them into weighted capability gaps", "Corporate development, executive team"],
    ["Origination and screening", "Ranks targets by gap closed and price; opportunity matrix", "Corporate development"],
    ["Initial evaluation", "Pro forma, mix, synergies and budget fit; side-by-side comparison", "Corporate development, finance"],
    ["Investment committee", "Stress test, indicative signal, one-page committee summary", "Committee, CFO"],
    ["Diligence and execution", "Outstanding diligence questions; hands over to the valuation model", "Deal team, advisers"],
  ];
  const settings = [
    ["Revenue bands", bands.pcts + ". " + bands.amts, "Scored against the group's own revenue, so a capability is judged by how material it is to this business. The same bands work at any size."],
    ["70 / 30 evidence weighting", "Revenue 70%, gross margin 30%", "Margin shows quality of capability, not just volume."],
    ["Margin scoring", "Benchmark margin scores 3.3; 1.5× benchmark scores 5", "Benchmarks are sector-specific and should be agreed once."],
    ["Management adjustment", "−1.5 to +1.5 in 0.5 steps, with a required reason", "Captures what revenue misses, transparently."],
    ["Integration discount", disc.toFixed(1) + " points", "Reflects how much acquired capability survives integration."],
    ["Gap weighting", "Importance from objective priority (High 5, Medium 3, Low 1)", "Keeps the gap analysis tied to the agreed strategy."],
    ["Hurdle rate", hurdle + "% run-rate EBITDA yield", "Set by finance relative to the cost of capital."],
    ["Signal thresholds", "Proceed ≥ " + rules.proceedGap + "% of gap closed · conditions ≥ " + rules.conditionalGap + "% · near miss ≥ " + rules.nearMiss + "% of hurdle", "Makes the decision rule explicit and the same for every deal. Edit in Investment Assessment › Stress test."],
    ["Synergy ramp-up", "Straight-line to run-rate; the shortfall, (years − 1) ÷ 2 × run-rate synergies, is charged once in the yield", "Stops a deal looking better because its synergies are assumed from day one."],
    ["Attrition margin", rules.attrMargin + "% of churned revenue is lost EBITDA", "Contribution margin differs by business model."],
    ["Stress defaults", "Downside: 50% synergies, 8% attrition, −10% EBITDA, +50% integration, +10% price", "Agree the downside once so every deal faces the same test. Each target keeps its own case; the hurdle is group-wide."],
  ];
  const next = [
    ["Shared workspace and roles", "Supabase or Postgres behind the WorkspaceRepository interface, SSO, roles and an audit log"],
    ["Target sync", "Two-way sync with DealCloud, Affinity or Salesforce"],
    ["Market data", "Financials and comparables from PitchBook or Capital IQ, flagged as estimates until confirmed"],
    ["Valuation model handoff", "Export assumptions to the Excel valuation model; the calc layer is framework-free"],
    ["Deal programme planner", "Sequence several acquisitions against budget and capability gaps"],
    ["Post-deal tracking", "Compare realised synergies and capability uplift with the investment case"],
  ];
  return (
    <Modal open={open} onClose={() => set({ about: false })} title="How Atlas fits your team" sub="Where it sits, how it scores, and what comes next" width={860}>
      <H n="1">Where it sits in the corporate development cycle</H>
      <table className="tbl">
        <thead>
          <tr>
            <th>Stage</th>
            <th>What Atlas does</th>
            <th>Who</th>
          </tr>
        </thead>
        <tbody>
          {cycle.map((r) => (
            <tr key={r[0]}>
              <td className="font-medium">{r[0]}</td>
              <td>{r[1]}</td>
              <td className="text-muted">{r[2]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <H n="2">Design principles</H>
      <ul className="list-disc space-y-1 pl-5 text-[12.5px]">
        <li>Strategy first: every target is judged by how far it moves the group towards the agreed capability profile.</li>
        <li>Read-first screens: each workspace opens on a read-only view; editing is always an explicit action.</li>
        <li>Unknown is never zero: missing figures are shown as unknown and excluded, with a message naming what is missing.</li>
        <li>Capabilities are never summed: after a deal, each capability takes the higher score, so overlaps count once.</li>
        <li>Price discipline: every deal faces the same hurdle and stress test, and the maximum acceptable price is shown.</li>
      </ul>
      <H n="3">Scoring methodology and team settings</H>
      <table className="tbl">
        <thead>
          <tr>
            <th>Setting</th>
            <th>Default</th>
            <th>Why it&apos;s a team decision</th>
          </tr>
        </thead>
        <tbody>
          {settings.map((r) => (
            <tr key={r[0]}>
              <td className="font-medium">{r[0]}</td>
              <td className="num text-[12px]">{r[1]}</td>
              <td className="text-muted">{r[2]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <H n="4">Next stage of development</H>
      <table className="tbl">
        <tbody>
          {next.map((r) => (
            <tr key={r[0]}>
              <td className="font-medium">{r[0]}</td>
              <td>{r[1]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-6 rounded border border-line bg-surface p-3 text-[12.5px]">
        <div className="label mb-1">What it deliberately isn&apos;t</div>
        Not a CRM, deal pipeline, document store or full valuation model. No contact management, live data feeds or AI chat. All demo data is fictional.
      </div>
    </Modal>
  );
};
