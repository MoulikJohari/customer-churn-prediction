"use client";

import { useMemo, useState } from "react";
import { COLUMN_LABELS, model, predict, type Customer } from "@/lib/model";

const NO_INTERNET = "No internet service";
const INTERNET_ADDONS = [
  "OnlineSecurity",
  "OnlineBackup",
  "DeviceProtection",
  "TechSupport",
  "StreamingTV",
  "StreamingMovies",
] as const;

type Scenario = {
  Contract: string;
  InternetService: string;
  PaymentMethod: string;
  TechSupport: string;
  tenure: number;
};

const valuesFor = (column: string) => model.categorical.find((c) => c.column === column)?.values ?? [];

/** Apply the what-if changes to the base customer, keeping dependent fields consistent. */
function applyScenario(base: Customer, s: Scenario): Customer {
  const next: Customer = { ...base, Contract: s.Contract, PaymentMethod: s.PaymentMethod, InternetService: s.InternetService };

  for (const addon of INTERNET_ADDONS) {
    if (s.InternetService === "No") next[addon] = NO_INTERNET;
    else if (next[addon] === NO_INTERNET) next[addon] = "No";
  }
  if (s.InternetService !== "No") next.TechSupport = s.TechSupport;

  if (s.tenure !== Number(base.tenure)) {
    next.tenure = s.tenure;
    // Re-estimate lifetime spend for the new tenure
    next.TotalCharges = Math.round(s.tenure * Number(base.MonthlyCharges) * 100) / 100;
  }
  return next;
}

export default function WhatIf({ base, baseProbability }: { base: Customer; baseProbability: number }) {
  const initial: Scenario = {
    Contract: String(base.Contract),
    InternetService: String(base.InternetService),
    PaymentMethod: String(base.PaymentMethod),
    TechSupport: String(base.TechSupport) === NO_INTERNET ? "No" : String(base.TechSupport),
    tenure: Number(base.tenure),
  };
  const [scenario, setScenario] = useState<Scenario>(initial);

  const probability = useMemo(() => predict(applyScenario(base, scenario)).probability, [base, scenario]);
  const changed = JSON.stringify(scenario) !== JSON.stringify(initial);
  const deltaPts = (probability - baseProbability) * 100;
  const highRisk = probability >= model.threshold;
  const internetOn = scenario.InternetService !== "No";

  const set = <K extends keyof Scenario>(key: K, value: Scenario[K]) => setScenario((s) => ({ ...s, [key]: value }));

  const select = (key: Exclude<keyof Scenario, "tenure">, options: string[], disabled = false) => (
    <label className="block">
      <span className="mb-1 block text-xs text-ink-3">{COLUMN_LABELS[key]}</span>
      <select
        value={disabled ? NO_INTERNET : scenario[key]}
        disabled={disabled}
        onChange={(e) => set(key, e.target.value)}
        className="w-full rounded-lg border border-line bg-surface-2 px-2.5 py-2 text-sm text-ink outline-none transition focus:border-amber disabled:opacity-60"
      >
        {(disabled ? [NO_INTERNET] : options).map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="rounded-2xl border border-amber/40 bg-surface p-5" aria-labelledby="whatif-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="whatif-title" className="font-semibold text-ink">
          What-if scenario
        </h2>
        <button
          type="button"
          onClick={() => setScenario(initial)}
          disabled={!changed}
          className="rounded-lg px-2.5 py-1 text-xs font-semibold text-ink-3 transition hover:bg-surface-2 hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent"
        >
          Reset
        </button>
      </div>
      <p className="mt-1 text-xs text-ink-3">Change a few levers and watch the risk update instantly.</p>

      <div className="mt-4 rounded-xl bg-bg/60 p-4" aria-live="polite">
        <p className="flex flex-wrap items-baseline justify-center gap-x-2 text-center tabular-nums">
          <span className="text-xl font-semibold text-ink-3">{(baseProbability * 100).toFixed(1)}%</span>
          <span className="text-ink-3" aria-hidden>
            →
          </span>
          <span className={`text-3xl font-bold ${highRisk ? "text-coral" : "text-mint"}`}>
            {(probability * 100).toFixed(1)}%
          </span>
        </p>
        <p className="mt-1 text-center text-sm">
          {Math.abs(deltaPts) < 0.05 ? (
            <span className="text-ink-3">No change yet</span>
          ) : (
            <span className={`font-semibold ${deltaPts < 0 ? "text-mint" : "text-coral"}`}>
              {deltaPts < 0 ? "▼" : "▲"} {Math.abs(deltaPts).toFixed(1)} percentage points
            </span>
          )}
          <span className="text-ink-3"> · {highRisk ? "High risk" : "Low risk"}</span>
        </p>
        {/* Bar: filled to the new probability, tick at the original one, dashed line at 50% */}
        <div className="relative mt-3 h-2.5 rounded-full bg-white/10">
          <div
            className="h-2.5 rounded-full transition-[width] duration-300"
            style={{ width: `${probability * 100}%`, background: highRisk ? "#E76F51" : "#8FD3B6" }}
          />
          <span
            className="absolute -top-1 h-4.5 w-0.5 rounded bg-ink"
            style={{ left: `calc(${baseProbability * 100}% - 1px)` }}
            title="Original prediction"
          />
          <span className="absolute -top-1 left-1/2 h-4.5 border-l border-dashed border-ink-3" aria-hidden />
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-ink-3">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-0.5 rounded bg-ink" aria-hidden />
            original prediction
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 border-l border-dashed border-ink-3" aria-hidden />
            50% threshold
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {select("Contract", valuesFor("Contract"))}
        {select("PaymentMethod", valuesFor("PaymentMethod"))}
        {select("InternetService", valuesFor("InternetService"))}
        {select(
          "TechSupport",
          valuesFor("TechSupport").filter((v) => v !== NO_INTERNET),
          !internetOn,
        )}
        <div className="sm:col-span-2">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-ink-3">{COLUMN_LABELS.tenure}</span>
            <span className="font-semibold tabular-nums text-ink">
              {scenario.tenure} mo
              {scenario.tenure !== initial.tenure && (
                <span className="font-normal text-ink-3"> (was {initial.tenure})</span>
              )}
            </span>
          </div>
          <input
            type="range"
            aria-label="What-if tenure in months"
            min={1}
            max={72}
            step={1}
            value={scenario.tenure}
            onChange={(e) => set("tenure", Number(e.target.value))}
            className="h-2 w-full cursor-pointer"
          />
        </div>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-ink-3">
        Other fields stay as entered. When tenure changes, total charges are re-estimated as tenure × monthly charges;
        monthly charges are not adjusted for a new internet plan.
      </p>
    </section>
  );
}
