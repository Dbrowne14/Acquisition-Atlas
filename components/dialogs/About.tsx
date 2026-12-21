"use client";
import { useState } from "react";
import { bandText } from "@/lib/calc/capability";
import { PRESETS } from "@/lib/model/constants";
import { useGo, type Screen } from "@/lib/hooks/useApp";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { Modal } from "@/components/ui/Dialog";

/** The five steps, one per workspace: what happens there and who does it. */
const STEPS: { screen: Screen; n: string; title: string; what: string; who: string }[] = [
  { screen: "profile", n: "01", title: "Strategy", what: "Agree the objectives", who: "Exec team" },
  { screen: "gaps", n: "02", title: "Gaps", what: "Weight the capability gaps", who: "Corp dev" },
  { screen: "targets", n: "03", title: "Targets", what: "Rank by gap closed and price", who: "Corp dev" },
  { screen: "simulator", n: "04", title: "Simulate", what: "See the business after the deal", who: "Corp dev, finance" },
  { screen: "assessment", n: "05", title: "Committee", what: "Stress the price, decide", who: "Committee, CFO" },
];

const PRINCIPLES = [
  ["Strategy before price", "Every target is judged first on how far it moves the group towards the agreed strategy."],
  ["Unknown is never zero", "Missing figures are shown as unknown and named, never quietly treated as zero."],
  ["Every deal faces the same test", "One hurdle, one downside case and one set of decision rules for all targets."],
];

/** "How Atlas fits your team": a short overview, with the full method one click away. */
export const About = () => {
  const open = useUI((s) => s.about);
  const set = useUI((s) => s.set);
  const [view, setView] = useState<"overview" | "method">("overview");
  const close = () => {
    set({ about: false });
    setView("overview");
  };
  const go = useGo();
  const visit = (screen: Screen, tab?: string) => {
    close();
    go(screen, tab);
  };
  const method = view === "method";
  return (
    <Modal
      open={open}
      onClose={close}
      title={method ? "Methodology" : "How Atlas fits your team"}
      sub={method ? "How the scores and the signal are worked out, with this workspace's settings" : undefined}
      width={method ? 820 : 760}
      footer={
        method ? (
          <>
            <button type="button" className="btn" onClick={() => setView("overview")}>
              ← Back to overview
            </button>
            <button type="button" className="btn" onClick={() => visit("assessment", "stress")}>
              Edit investment policy
            </button>
          </>
        ) : (
          <>
            <span className="text-[11.5px] text-muted">Want to check the numbers?</span>
            <button type="button" className="btn btn-primary" onClick={() => setView("method")}>
              See the methodology →
            </button>
          </>
        )
      }
    >
      {method ? <Method /> : <Overview visit={visit} />}
    </Modal>
  );
};

const Overview = ({ visit }: { visit: (s: Screen) => void }) => (
  <div className="space-y-6">
    <p className="text-[18px] leading-snug font-medium">
      Atlas answers one question: <span className="text-teal-dk">does this acquisition move us towards the business we said we wanted to be, at a price we can justify?</span>
    </p>

    <ol className="grid grid-cols-5 gap-2" aria-label="The five steps">
      {STEPS.map((s, i) => (
        <li key={s.screen} className="relative">
          <button type="button" onClick={() => visit(s.screen)} className="h-full w-full rounded border border-line bg-surface px-3 py-3 text-left hover:border-slate-3">
            <div className="num text-[11px] text-muted">{s.n}</div>
            <div className="mt-0.5 text-[13.5px] font-semibold">{s.title}</div>
            <div className="mt-1 text-[11.5px] leading-snug">{s.what}</div>
            <div className="mt-2 text-[10.5px] text-muted">{s.who}</div>
          </button>
          {i < STEPS.length - 1 && (
            <span className="absolute top-1/2 -right-2 z-10 -translate-y-1/2 text-muted" aria-hidden>
              ›
            </span>
          )}
        </li>
      ))}
    </ol>

    <ul className="grid grid-cols-3 gap-4">
      {PRINCIPLES.map(([h, d]) => (
        <li key={h}>
          <div className="text-[13px] font-semibold">{h}</div>
          <p className="mt-1 text-[12px] leading-snug text-muted">{d}</p>
        </li>
      ))}
    </ul>

    <p className="border-t border-line pt-3 text-[12px] text-muted">
      <span className="font-medium text-ink">What it deliberately isn&apos;t:</span> a CRM, a deal pipeline or a full valuation model. It screens and decides; the valuation model
      comes at diligence.
    </p>
  </div>
);

const Method = () => {
  const ws = useWorkspace((s) => s.ws);
  const disc = ws.discount ?? 0.5;
  const R = ws.rules;
  const bands = bandText(ws.group.rev);
  const D = PRESETS.down;
  const groups: { title: string; q: string; rows: [string, string][] }[] = [
    {
      title: "Strategy scoring",
      q: "How much of our strategic gap does this deal close?",
      rows: [
        ["Capability score (0–5)", "Evidence-based: 70% revenue scale, 30% gross margin against a sector benchmark, plus a management adjustment of up to ±1.5 with a stated reason. Or a judgement score where no revenue evidence exists."],
        ["Revenue scale", bands.pcts + ". " + bands.amts + ". Judged by how material the capability is to this group, so it works at any size."],
        ["Weighted gap", "Gap to the desired level × importance. Importance comes from the linked objective's priority: High 5, Medium 3, Low 1."],
        ["After a deal", "Each capability takes the higher of the group's score and the target's score minus a " + disc.toFixed(1) + "-point integration discount. Scores are never added, so overlaps count once."],
      ],
    },
    {
      title: "Price discipline",
      q: "Can we justify the price?",
      rows: [
        ["Yield", "Run-rate EBITDA contribution ÷ (EV + fees + integration costs + synergy ramp-up), against a " + ws.hurdle + "% hurdle. Pre-tax; not a DCF."],
        ["Synergy ramp-up", "Synergies build evenly to run-rate. The earnings missed on the way, (years − 1) ÷ 2 × run-rate synergies, are charged once."],
        ["Walk-away price", "The EV at which the yield equals the hurdle."],
        ["Decision rules", "Proceed: clears the hurdle and closes ≥ " + R.proceedGap + "% of the gap. With conditions: ≥ " + R.conditionalGap + "%. Defer: a near miss (≥ " + R.nearMiss + "% of the hurdle) or strategic but over-priced. Otherwise Reject."],
        ["Downside case", D.syn + "% of synergies, " + D.attr + "% customer attrition at a " + R.attrMargin + "% margin, EBITDA " + Math.abs(D.norm) + "% lower, integration " + D.integ + "% over, price " + D.val + "% higher. Each target keeps its own case."],
      ],
    },
  ];
  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <section key={g.title}>
          <h3 className="text-[14px] font-semibold">{g.title}</h3>
          <p className="mb-2 text-[12px] text-muted">{g.q}</p>
          <dl className="divide-y divide-line rounded border border-line">
            {g.rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[170px_1fr] gap-4 px-3 py-2.5">
                <dt className="text-[12.5px] font-medium">{k}</dt>
                <dd className="text-[12.5px] leading-snug">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <p className="text-[11.5px] text-muted">
        Values shown are this workspace&apos;s current settings. The hurdle, decision rules and attrition margin are group policy, edited in Investment Assessment › Stress test.
      </p>
    </div>
  );
};
