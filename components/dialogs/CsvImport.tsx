"use client";
import { useMemo, useState } from "react";
import { autoMap, buildImport, importFields, parseCSV, templateCSV } from "@/lib/calc/csv";
import { fv, m1, unit, xx } from "@/lib/calc/format";
import { displayName } from "@/lib/calc/target";
import { useGo } from "@/lib/hooks/useApp";
import { useUI } from "@/lib/store/ui";
import { useWorkspace } from "@/lib/store/workspace";
import { Modal, Steps } from "@/components/ui/Dialog";
import { cx, Note } from "@/components/ui/primitives";

interface CsvState {
  step: number;
  text: string;
  headers: string[];
  rows: string[][];
  map: Record<number, string>;
  err: string;
  imported: number;
}
const init: CsvState = { step: 0, text: "", headers: [], rows: [], map: {}, err: "", imported: 0 };

/** Four-step CSV import: upload, map, preview and validate, confirm. */
export const CsvImport = () => {
  const open = useUI((s) => s.csv);
  if (!open) return null;
  return <Inner />;
};

const Inner = () => {
  const set = useUI((s) => s.set);
  const caps = useWorkspace((s) => s.ws.caps);
  const update = useWorkspace((s) => s.update);
  const go = useGo();
  const [S, setS] = useState<CsvState>(init);
  const upd = (p: Partial<CsvState>) => setS((s) => ({ ...s, ...p }));
  const fields = useMemo(() => importFields(caps), [caps]);
  const built = useMemo(() => (S.step >= 2 ? buildImport(S.rows, S.map, fields) : []), [S.step, S.rows, S.map, fields]);
  const valid = built.filter((x) => !x.errs.length);
  const mapped = Object.values(S.map).filter(Boolean);
  const mapOk = mapped.includes("name") || mapped.includes("codename");
  const tplHref = "data:text/csv;charset=utf-8," + encodeURIComponent(templateCSV(caps));
  const close = () => set({ csv: false });

  const load = (txt: string) => {
    const rows = parseCSV(txt || "");
    if (rows.length < 2) return upd({ text: txt, err: "Couldn't find a header row and at least one data row." });
    const headers = rows[0].map((x) => String(x).trim());
    upd({ text: txt, headers, rows: rows.slice(1), map: autoMap(headers, fields), step: 1, err: "" });
  };
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fl = e.target.files?.[0];
    if (!fl) return;
    if (fl.size > 2_000_000) return upd({ err: "That file is over 2 MB. Split it into smaller files." });
    const rd = new FileReader();
    rd.onload = () => load(String(rd.result || ""));
    rd.onerror = () => upd({ err: "Couldn't read that file. Try pasting the CSV text instead." });
    rd.readAsText(fl);
  };
  const doImport = () => {
    const n = valid.length;
    update((w) => ({ ...w, targets: w.targets.concat(valid.map((x) => x.tg)) }));
    upd({ step: 3, imported: n });
  };
  const foot =
    S.step === 1 ? (mapOk ? mapped.length + " columns mapped" : "Map a column to Company name (or Project codename) to continue") : S.step === 2 ? "Nothing is imported until you confirm" : S.step === 3 ? "" : "Files stay in your browser; nothing is uploaded to a server";

  return (
    <Modal
      open
      onClose={close}
      width={900}
      title="Import targets"
      sub="From a CSV file or pasted spreadsheet rows"
      steps={<Steps labels={["Upload", "Map columns", "Preview & validate", "Done"]} cur={S.step} />}
      footer={
        <>
          <span className="text-[11.5px] text-muted">{foot}</span>
          <div className="flex gap-2">
            {S.step === 1 && (
              <>
                <button type="button" className="btn" onClick={() => upd({ step: 0 })}>
                  Back
                </button>
                <button type="button" className="btn btn-primary" disabled={!mapOk} onClick={() => upd({ step: 2 })}>
                  Preview
                </button>
              </>
            )}
            {S.step === 2 && (
              <>
                <button type="button" className="btn" onClick={() => upd({ step: 1 })}>
                  Back
                </button>
                <button type="button" className="btn btn-primary" disabled={!valid.length} onClick={doImport}>
                  Import {valid.length} target{valid.length === 1 ? "" : "s"}
                </button>
              </>
            )}
            {S.step === 3 && (
              <>
                <button type="button" className="btn" onClick={close}>
                  Close
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    set({ csv: false, sort: "recent", filter: "all", statusF: "all", search: "" });
                    go("targets", "table");
                  }}
                >
                  View imported targets
                </button>
              </>
            )}
          </div>
        </>
      }
    >
      {S.step === 0 && (
        <div className="space-y-4">
          <div className="rounded border border-line p-3">
            <div className="label">1 · Start from the template</div>
            <p className="mt-1 text-[12px] text-muted">Includes one column per capability so you can score each target 0–5. Amounts in {unit()}; blank cells stay unknown.</p>
            <a className="btn btn-sm mt-2" href={tplHref} download="acquisition-atlas-targets-template.csv">
              Download CSV template
            </a>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded border border-line p-3">
              <label className="label block" htmlFor="csv-file">
                2 · Upload a file
              </label>
              <input id="csv-file" type="file" accept=".csv,text/csv,text/plain" className="mt-2 block text-[12px]" onChange={onFile} />
            </div>
            <div className="rounded border border-line p-3">
              <label className="label block" htmlFor="csv-text">
                Or paste CSV text
              </label>
              <textarea id="csv-text" className="input num mt-2 !text-[11.5px]" rows={5} value={S.text} onChange={(e) => upd({ text: e.target.value })} placeholder="company_name,revenue_gbp_m,…" />
              <button type="button" className="btn btn-sm mt-2" onClick={() => load(S.text)}>
                Use pasted text
              </button>
            </div>
          </div>
          {S.err && <Note>{S.err}</Note>}
        </div>
      )}
      {S.step === 1 && (
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Column in your file</th>
                <th>Sample values</th>
                <th>Import as</th>
              </tr>
            </thead>
            <tbody>
              {S.headers.map((h, i) => (
                <tr key={i}>
                  <td className="font-medium">{h || "(blank header)"}</td>
                  <td className="text-[11.5px] text-muted">
                    {S.rows
                      .slice(0, 3)
                      .map((r) => r[i])
                      .filter((x) => x != null && String(x).trim() !== "")
                      .join(" · ")
                      .slice(0, 60) || "—"}
                  </td>
                  <td>
                    <select
                      className="input !h-7"
                      aria-label={`Map ${h}`}
                      value={S.map[i] || ""}
                      onChange={(e) => {
                        const v = e.target.value;
                        const m = { ...S.map };
                        Object.keys(m).forEach((k) => {
                          if (v && m[+k] === v) delete m[+k];
                        });
                        if (v) m[i] = v;
                        else delete m[i];
                        upd({ map: m });
                      }}
                    >
                      <option value="">Don&apos;t import</option>
                      {fields.map((f) => (
                        <option key={f.k} value={f.k}>
                          {f.l}
                          {f.req ? " *" : ""}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {S.step === 2 && (
        <div>
          <p className="mb-2 text-[12.5px]">
            {valid.length} of {built.length} rows ready to import
            {built.length - valid.length ? " · " + (built.length - valid.length) + " will be skipped (errors)" : ""}
            {built.length > 50 ? " · showing first 50" : ""}
          </p>
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Target</th>
                  <th className="text-right">Revenue</th>
                  <th className="text-right">EBITDA</th>
                  <th className="text-right">Valuation</th>
                  <th>Status</th>
                  <th>Validation</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {built.slice(0, 50).map((x, i) => {
                  const ebF = x.tg.fin.ebitdaN.v != null ? x.tg.fin.ebitdaN : x.tg.fin.ebitdaR;
                  const u = (v: number | null, f: (n: number) => string) => (v == null ? "Unknown" : f(v));
                  return (
                    <tr key={i} className={x.errs.length ? "bg-[#FDF3EE]" : ""}>
                      <td className="font-medium">{displayName(x.tg)}</td>
                      <td className="num text-right">{u(fv(x.tg.fin.rev), m1)}</td>
                      <td className="num text-right">{u(fv(ebF), m1)}</td>
                      <td className="num text-right">{x.tg.valBasis === "mult" ? xx(fv(x.tg.fin.mult)) + " multiple" : u(fv(x.tg.fin.ev), m1)}</td>
                      <td>{x.tg.status}</td>
                      <td className={cx("text-[11.5px]", x.errs.length ? "text-red-dk" : x.warns.length ? "text-[#8A5A1E]" : "text-teal")}>
                        {x.errs.length ? x.errs.join("; ") : x.warns.length ? x.warns.join("; ") : "Ready"}
                      </td>
                      <td className="text-[11.5px] font-medium">{x.errs.length ? "Skip" : "Import"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {S.step === 3 && (
        <Note tone="teal">
          {S.imported} target{S.imported === 1 ? "" : "s"} imported. Imported figures are marked as estimates until you confirm them in each target profile.
        </Note>
      )}
    </Modal>
  );
};
