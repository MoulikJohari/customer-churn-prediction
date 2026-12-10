"use client";

import { useRef, useState } from "react";
import { Card } from "@/components/ui";
import { predictCsv, requiredColumns, resultsToCsv, type BatchResult } from "@/lib/batch";

const SAMPLE_URL = "/data/sample_batch.csv";
const PAGE_SIZE = 50;
const MAX_BYTES = 10 * 1024 * 1024;

export default function BatchPredictor() {
  const [result, setResult] = useState<BatchResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function run(text: string, name: string) {
    setShowAll(false);
    setFileName(name);
    try {
      setResult(predictCsv(text));
      setError("");
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setResult(null);
      setError("That file is larger than 10 MB. Please upload a smaller CSV.");
      return;
    }
    run(await file.text(), file.name);
  }

  async function useSample() {
    const res = await fetch(SAMPLE_URL);
    run(await res.text(), "sample_batch.csv");
  }

  function download() {
    if (!result) return;
    const blob = new Blob([resultsToCsv(result)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `churn_predictions_${fileName.replace(/\.csv$/i, "") || "batch"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const rows = result?.rows ?? [];
  const highCount = rows.filter((r) => r.highRisk).length;
  const avg = rows.length ? rows.reduce((s, r) => s + r.probability, 0) / rows.length : 0;
  const visible = showAll ? rows : rows.slice(0, PAGE_SIZE);

  return (
    <div className="space-y-6">
      <Card>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files[0]);
          }}
          className={`rounded-xl border-2 border-dashed p-6 text-center transition sm:p-10 ${
            dragging ? "border-amber bg-amber/10" : "border-line"
          }`}
        >
          <p className="text-lg font-semibold text-ink">Drop a CSV file here</p>
          <p className="mt-1 text-sm text-ink-3">Telco format, one customer per row. Your file never leaves your browser.</p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-xl bg-amber px-5 py-2.5 font-semibold text-bg transition hover:brightness-110"
            >
              Choose CSV file
            </button>
            <button
              type="button"
              onClick={useSample}
              className="rounded-xl border border-line bg-surface-2 px-5 py-2.5 font-semibold text-ink transition hover:border-amber hover:text-amber"
            >
              Try with sample data
            </button>
            <a
              href={SAMPLE_URL}
              download="sample_telco_customers.csv"
              className="rounded-xl px-5 py-2.5 font-semibold text-ink-2 underline decoration-line underline-offset-4 transition hover:text-amber"
            >
              Download sample CSV
            </a>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            aria-label="Upload customer CSV"
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>

        <details className="mt-4 text-sm text-ink-3">
          <summary className="cursor-pointer select-none hover:text-ink-2">Required columns</summary>
          <p className="mt-2 leading-relaxed">
            {requiredColumns().join(", ")}. <span className="text-ink-2">customerID</span> and{" "}
            <span className="text-ink-2">Churn</span> are optional — if Churn is present it is shown next to the
            prediction. SeniorCitizen can be 0/1 or Yes/No. The original IBM Telco CSV works as-is.
          </p>
        </details>
      </Card>

      {error && (
        <p role="alert" className="rounded-xl border border-coral/60 bg-coral/10 px-4 py-3 text-sm text-coral">
          {error}
        </p>
      )}

      {result && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-3">
              Results for <span className="font-semibold text-ink-2">{fileName}</span>, sorted by churn risk
            </p>
            <button
              type="button"
              onClick={download}
              disabled={rows.length === 0}
              className="rounded-xl bg-amber px-5 py-2.5 font-semibold text-bg transition hover:brightness-110 disabled:opacity-50"
            >
              ⬇ Download results (CSV)
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat value={rows.length.toLocaleString("en-US")} label="Customers scored" />
            <Stat
              value={highCount.toLocaleString("en-US")}
              label={`High risk (${rows.length ? ((highCount / rows.length) * 100).toFixed(1) : "0.0"}%)`}
              tone="text-coral"
            />
            <Stat value={`${(avg * 100).toFixed(1)}%`} label="Average churn probability" />
            <Stat value={result.errors.length.toLocaleString("en-US")} label="Rows skipped" tone={result.errors.length ? "text-amber" : "text-ink"} />
          </div>

          {result.errors.length > 0 && (
            <details className="rounded-xl border border-amber/40 bg-amber/5 px-4 py-3 text-sm">
              <summary className="cursor-pointer select-none text-amber">
                {result.errors.length} row{result.errors.length > 1 ? "s" : ""} could not be scored — show details
              </summary>
              <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-ink-2">
                {result.errors.map((e) => (
                  <li key={e.row}>
                    Row {e.row} ({e.id}): {e.message}
                  </li>
                ))}
              </ul>
            </details>
          )}

          {rows.length > 0 && (
            <Card className="!p-0 overflow-hidden">
              <div className="relative overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-surface-2 text-ink-2">
                      <th className="px-4 py-3 font-semibold">#</th>
                      <th className="px-4 py-3 font-semibold">Customer</th>
                      <th className="px-4 py-3 font-semibold">Churn probability</th>
                      <th className="px-4 py-3 font-semibold">Risk</th>
                      <th className="px-4 py-3 font-semibold">Contract</th>
                      <th className="px-4 py-3 text-right font-semibold">Tenure</th>
                      <th className="px-4 py-3 text-right font-semibold">Monthly</th>
                      {result.hasActual && <th className="px-4 py-3 font-semibold">Actual churn</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((r, i) => (
                      <tr key={r.row} className="border-b border-line last:border-0">
                        <td className="px-4 py-2.5 tabular-nums text-ink-3">{i + 1}</td>
                        <td className="px-4 py-2.5 font-medium text-ink">{r.id}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 rounded-full bg-white/10">
                              <div
                                className="h-2 rounded-full"
                                style={{ width: `${r.probability * 100}%`, background: r.highRisk ? "#E76F51" : "#8FD3B6" }}
                              />
                            </div>
                            <span className="tabular-nums text-ink">{(r.probability * 100).toFixed(1)}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              r.highRisk ? "bg-coral/15 text-coral" : "bg-mint/15 text-mint"
                            }`}
                          >
                            <span aria-hidden>{r.highRisk ? "▲" : "▼"}</span>
                            {r.highRisk ? "High" : "Low"}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-ink-2">{String(r.customer.Contract)}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-ink-2">{String(r.customer.tenure)} mo</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-ink-2">
                          ${Number(r.customer.MonthlyCharges).toFixed(2)}
                        </td>
                        {result.hasActual && <td className="px-4 py-2.5 text-ink-2">{r.actual}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rows.length > PAGE_SIZE && (
                <div className="border-t border-line px-4 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => setShowAll((s) => !s)}
                    className="text-sm font-semibold text-amber hover:underline"
                  >
                    {showAll ? `Show top ${PAGE_SIZE} only` : `Show all ${rows.length.toLocaleString("en-US")} customers`}
                  </button>
                </div>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ value, label, tone = "text-ink" }: { value: string; label: string; tone?: string }) {
  return (
    <Card className="!p-4">
      <p className={`text-2xl font-bold tabular-nums sm:text-3xl ${tone}`}>{value}</p>
      <p className="mt-1 text-sm text-ink-3">{label}</p>
    </Card>
  );
}
