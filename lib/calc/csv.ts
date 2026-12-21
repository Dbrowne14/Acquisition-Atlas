// CSV import: template, column auto-mapping and row validation. Pure.
import Papa from "papaparse";
import { COMPLEXITY, STATUSES } from "@/lib/model/constants";
import type { Capability, Target } from "@/lib/model/types";
import { F, fv, parseNum, unit } from "./format";
import { blankTarget } from "@/lib/model/factory";

export const normHeader = (h: unknown) =>
  String(h || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

export interface ImportField {
  k: string;
  l: string;
  req?: boolean;
  n?: boolean;
  pct?: boolean;
  cap?: boolean;
  al: string[];
}

/** Built on each call so money labels follow the workspace currency. */
const baseFields = (): ImportField[] => [
  { k: "name", l: "Company name", req: true, al: ["company_name", "company", "name", "target", "target_name"] },
  { k: "codename", l: "Project codename", al: ["project_name", "project", "codename", "project_codename"] },
  { k: "desc", l: "Description", al: ["description", "business_description", "desc", "overview"] },
  { k: "sub", l: "Subsector", al: ["subsector", "sector", "technology_subsector", "segment"] },
  { k: "hq", l: "Headquarters", al: ["headquarters", "hq", "location", "city", "country"] },
  { k: "presence", l: "Geographic presence", al: ["geographic_presence", "presence", "geographies", "regions"] },
  { k: "ownership", l: "Ownership", al: ["ownership", "ownership_structure", "owner", "owners"] },
  { k: "model", l: "Business model", al: ["business_model", "model"] },
  { k: "status", l: "Opportunity status", al: ["status", "opportunity_status", "stage"] },
  { k: "f.rev", l: `Revenue (${unit()})`, n: true, al: ["revenue_gbp_m", "revenue", "sales", "turnover", "revenue_m"] },
  { k: "f.ebitdaR", l: `Reported EBITDA (${unit()})`, n: true, al: ["reported_ebitda_gbp_m", "reported_ebitda", "ebitda", "ebitda_m"] },
  { k: "f.ebitdaN", l: `Normalised EBITDA (${unit()})`, n: true, al: ["normalised_ebitda_gbp_m", "normalised_ebitda", "normalized_ebitda", "adjusted_ebitda"] },
  { k: "f.rec", l: "Recurring revenue (%)", n: true, pct: true, al: ["recurring_revenue_pct", "recurring_pct", "recurring", "recurring_revenue", "recurring_revenue_percent"] },
  { k: "f.growth", l: "Revenue growth (%)", n: true, al: ["revenue_growth_pct", "growth", "revenue_growth", "growth_pct"] },
  { k: "f.ev", l: `Enterprise value (${unit()})`, n: true, al: ["enterprise_value_gbp_m", "enterprise_value", "ev", "valuation", "ev_m"] },
  { k: "f.mult", l: "EV/EBITDA multiple", n: true, al: ["ev_ebitda_multiple", "multiple", "ev_ebitda", "ev_to_ebitda"] },
  { k: "f.netDebt", l: `Net debt (${unit()})`, n: true, al: ["net_debt_gbp_m", "net_debt"] },
  { k: "d.cs", l: `Cost synergies (${unit()})`, n: true, al: ["cost_synergies_gbp_m", "cost_synergies"] },
  { k: "d.rs", l: `Revenue synergies (${unit()})`, n: true, al: ["revenue_synergies_gbp_m", "revenue_synergies"] },
  { k: "d.integ", l: `Integration costs (${unit()})`, n: true, al: ["integration_costs_gbp_m", "integration_costs", "integration_cost"] },
  { k: "cx", l: "Integration complexity", al: ["integration_complexity", "complexity"] },
  { k: "risks", l: "Key risks (separate with ;)", al: ["key_risks", "risks"] },
];

export const importFields = (caps: Pick<Capability, "id" | "name">[]): ImportField[] =>
  baseFields().concat(
    caps.map((c) => ({
      k: "c." + c.id,
      l: "Capability score: " + c.name,
      n: true,
      cap: true,
      al: ["capability_" + normHeader(c.name), normHeader(c.name), "cap_" + normHeader(c.name)],
    })),
  );

const TPL_COLS = [
  "company_name", "project_name", "description", "subsector", "headquarters", "geographic_presence", "ownership", "business_model",
  "status", "revenue_gbp_m", "reported_ebitda_gbp_m", "normalised_ebitda_gbp_m", "recurring_revenue_pct", "revenue_growth_pct",
  "enterprise_value_gbp_m", "ev_ebitda_multiple", "net_debt_gbp_m", "cost_synergies_gbp_m", "revenue_synergies_gbp_m",
  "integration_costs_gbp_m", "integration_complexity", "key_risks",
];
const TPL_EX = [
  "Example Software Ltd", "Project Example", "Vertical SaaS for UK logistics operators", "Vertical SaaS", "Leeds, UK", "UK, Ireland",
  "Founder-owned", "Recurring SaaS", "Screening", "8.5", "2.1", "1.9", "82", "15", "", "", "", "0.4", "", "0.8", "Medium",
  "Customer concentration; key-person risk",
];

const csvEsc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

export const templateCSV = (caps: Pick<Capability, "name">[]) => {
  const cols = TPL_COLS.concat(caps.map((c) => "capability_" + normHeader(c.name)));
  const ex = TPL_EX.concat(caps.map(() => ""));
  return cols.map(csvEsc).join(",") + "\n" + ex.map(csvEsc).join(",") + "\n";
};

export const parseCSV = (txt: string): string[][] => {
  const res = Papa.parse<string[]>(txt.trim(), { skipEmptyLines: "greedy" });
  return (res.data || []).filter((r) => Array.isArray(r) && r.some((c) => String(c).trim() !== ""));
};

/** Column index → field key. Each field is mapped at most once. */
export const autoMap = (headers: string[], fields: ImportField[]): Record<number, string> => {
  const map: Record<number, string> = {};
  headers.forEach((hh, i) => {
    const n = normHeader(hh);
    const m = fields.find((fd) => fd.al.includes(n));
    if (m && !Object.values(map).includes(m.k)) map[i] = m.k;
  });
  return map;
};

export interface BuiltRow {
  tg: Target;
  errs: string[];
  warns: string[];
}

/** Build targets from CSV rows. Errors skip the row; warnings import it as incomplete. */
export const buildImport = (
  rows: string[][],
  map: Record<number, string>,
  fields: ImportField[],
  now = Date.now(),
): BuiltRow[] =>
  rows.map((row, ri) => {
    const tg = blankTarget();
    tg.created = now + ri;
    tg.source = "CSV import";
    const errs: string[] = [],
      warns: string[] = [];
    Object.keys(map).forEach((ciS) => {
      const ci = +ciS;
      const k = map[ci];
      if (!k) return;
      const raw = row[ci] == null ? "" : String(row[ci]).trim();
      const fd = fields.find((x) => x.k === k);
      if (!fd) return;
      if (fd.n) {
        const p = parseNum(raw);
        if (p.bad) {
          errs.push(fd.l + ": “" + raw + "” is not a number");
          return;
        }
        if (p.v == null) return;
        let v = p.v;
        if (fd.pct && v > 0 && v <= 1 && !raw.includes("%")) {
          v = v * 100;
          warns.push(fd.l + " read as " + v + "%");
        }
        if (fd.pct && (v < 0 || v > 100)) {
          errs.push(fd.l + " must be 0–100");
          return;
        }
        if (fd.cap) {
          tg.caps[k.slice(2)] = Math.max(0, Math.min(5, v));
          return;
        }
        const [grp, key] = k.split(".");
        if (grp === "f") {
          if (key !== "netDebt" && v < 0) {
            errs.push(fd.l + " can't be negative");
            return;
          }
          (tg.fin as unknown as Record<string, ReturnType<typeof F>>)[key] = F(v, "e");
        } else {
          if (v < 0) {
            errs.push(fd.l + " can't be negative");
            return;
          }
          (tg.deal as unknown as Record<string, ReturnType<typeof F>>)[key] = F(v, "e");
        }
        return;
      }
      if (k === "status") {
        const m = STATUSES.find((x) => x.toLowerCase() === raw.toLowerCase());
        if (raw && !m) warns.push("Status “" + raw + "” not recognised; set to Screening");
        tg.status = m || "Screening";
        return;
      }
      if (k === "cx") {
        const m = COMPLEXITY.find((x) => x.toLowerCase().replace("–", "-") === raw.toLowerCase().replace("–", "-"));
        tg.cx = m || (raw ? "Medium" : tg.cx);
        return;
      }
      if (k === "risks") {
        tg.risks = raw.split(";").map((x) => x.trim()).filter(Boolean);
        return;
      }
      if (k === "sub") {
        tg.sub = raw || tg.sub;
        return;
      }
      (tg as unknown as Record<string, string>)[k] = raw;
    });
    if (fv(tg.fin.ev) == null && fv(tg.fin.mult) != null) tg.valBasis = "mult";
    if (!tg.name && !tg.codename) errs.push("Company name is required");
    if (fv(tg.fin.rev) === 0) errs.push(`Revenue (${unit()}) can't be zero`);
    const rv = fv(tg.fin.rev);
    const eb = fv(tg.fin.ebitdaN) ?? fv(tg.fin.ebitdaR);
    if (rv != null && eb != null && eb > rv) errs.push("EBITDA can't exceed revenue");
    if (fv(tg.fin.rev) == null) warns.push("Revenue unknown");
    if (fv(tg.fin.ev) == null && fv(tg.fin.mult) == null) warns.push("Valuation unknown");
    return { tg, errs, warns };
  });
