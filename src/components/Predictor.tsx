"use client";

import { useMemo, useRef, useState } from "react";
import {
  COLUMN_LABELS,
  model,
  predict,
  retentionSuggestions,
  topFactors,
  type Customer,
  type Prediction,
} from "@/lib/model";
import WhatIf from "@/components/WhatIf";

type FormState = {
  gender: string;
  SeniorCitizen: string; // "Yes" | "No" in the UI, 1 | 0 for the model
  Partner: string;
  Dependents: string;
  tenure: number;
  PhoneService: string;
  MultipleLines: string;
  InternetService: string;
  OnlineSecurity: string;
  OnlineBackup: string;
  DeviceProtection: string;
  TechSupport: string;
  StreamingTV: string;
  StreamingMovies: string;
  Contract: string;
  PaperlessBilling: string;
  PaymentMethod: string;
  MonthlyCharges: number;
  TotalCharges: number;
};

const INTERNET_ADDONS = [
  "OnlineSecurity",
  "OnlineBackup",
  "DeviceProtection",
  "TechSupport",
  "StreamingTV",
  "StreamingMovies",
] as const;

const NO_PHONE = "No phone service";
const NO_INTERNET = "No internet service";

const DEFAULTS: FormState = {
  gender: "Female",
  SeniorCitizen: "No",
  Partner: "Yes",
  Dependents: "No",
  tenure: 24,
  PhoneService: "Yes",
  MultipleLines: "No",
  InternetService: "DSL",
  OnlineSecurity: "Yes",
  OnlineBackup: "No",
  DeviceProtection: "Yes",
  TechSupport: "No",
  StreamingTV: "No",
  StreamingMovies: "No",
  Contract: "One year",
  PaperlessBilling: "Yes",
  PaymentMethod: "Credit card (automatic)",
  MonthlyCharges: 60,
  TotalCharges: 1440,
};

const valuesFor = (column: string) => model.categorical.find((c) => c.column === column)?.values ?? [];

function toCustomer(f: FormState): Customer {
  return { ...f, SeniorCitizen: f.SeniorCitizen === "Yes" ? 1 : 0 };
}

function fromCustomer(c: Customer): FormState {
  return { ...(c as unknown as FormState), SeniorCitizen: Number(c.SeniorCitizen) === 1 ? "Yes" : "No" };
}

const round2 = (v: number) => Math.round(v * 100) / 100;

export default function Predictor() {
  const [form, setForm] = useState<FormState>(DEFAULTS);
  const [autoTotal, setAutoTotal] = useState(true);
  const [result, setResult] = useState<{ prediction: Prediction; customer: Customer; key: string } | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const formKey = JSON.stringify(form);
  const stale = result !== null && result.key !== formKey;

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };

      // Keep dependent fields consistent with the dataset (same rules as the raw data)
      if (key === "PhoneService") {
        if (value === "No") next.MultipleLines = NO_PHONE;
        else if (prev.MultipleLines === NO_PHONE) next.MultipleLines = "No";
      }
      if (key === "InternetService") {
        for (const addon of INTERNET_ADDONS) {
          if (value === "No") next[addon] = NO_INTERNET;
          else if (prev[addon] === NO_INTERNET) next[addon] = "No";
        }
      }
      if (autoTotal && (key === "tenure" || key === "MonthlyCharges")) {
        next.TotalCharges = round2(next.tenure * next.MonthlyCharges);
      }
      return next;
    });
  }

  function toggleAutoTotal(on: boolean) {
    setAutoTotal(on);
    if (on) setForm((f) => ({ ...f, TotalCharges: round2(f.tenure * f.MonthlyCharges) }));
  }

  function loadSample() {
    setAutoTotal(false);
    setForm(fromCustomer(model.sample_high_risk.customer));
    setResult(null);
  }

  function reset() {
    setAutoTotal(true);
    setForm(DEFAULTS);
    setResult(null);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const customer = toCustomer(form);
    setResult({ prediction: predict(customer), customer, key: formKey });
    requestAnimationFrame(() => {
      if (window.innerWidth < 1024) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  const phoneOn = form.PhoneService === "Yes";
  const internetOn = form.InternetService !== "No";

  const selectOptions = (column: keyof FormState) => {
    const all = valuesFor(column);
    if (column === "MultipleLines") return phoneOn ? all.filter((v) => v !== NO_PHONE) : [NO_PHONE];
    if ((INTERNET_ADDONS as readonly string[]).includes(column))
      return internetOn ? all.filter((v) => v !== NO_INTERNET) : [NO_INTERNET];
    return all;
  };

  const renderSelect = (column: keyof FormState) => {
    const options = column === "SeniorCitizen" ? ["No", "Yes"] : selectOptions(column);
    return (
      <label key={column} className="block">
        <span className="mb-1.5 block text-sm text-ink-2">{COLUMN_LABELS[column]}</span>
        <select
          value={String(form[column])}
          disabled={options.length === 1}
          onChange={(e) => update(column, e.target.value as never)}
          className="w-full rounded-lg border border-line bg-surface-2 px-3 py-2.5 text-ink outline-none transition focus:border-amber disabled:opacity-60"
        >
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </label>
    );
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
      <form onSubmit={onSubmit} className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={loadSample}
            className="rounded-xl border border-coral/60 bg-coral/10 px-4 py-2.5 text-sm font-semibold text-coral transition hover:bg-coral/20"
          >
            Load sample high-risk customer
          </button>
          <button
            type="button"
            onClick={reset}
            className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink-2 transition hover:border-ink-3 hover:text-ink"
          >
            Reset to defaults
          </button>
        </div>

        <Fieldset title="Customer profile">
          {renderSelect("gender")}
          {renderSelect("SeniorCitizen")}
          {renderSelect("Partner")}
          {renderSelect("Dependents")}
        </Fieldset>

        <Fieldset title="Account & billing">
          <RangeField
            label="Tenure (months)"
            value={form.tenure}
            min={1}
            max={72}
            step={1}
            onChange={(v) => update("tenure", v)}
            format={(v) => `${v} mo`}
          />
          <RangeField
            label="Monthly charges ($)"
            value={form.MonthlyCharges}
            min={18}
            max={120}
            step={0.05}
            onChange={(v) => update("MonthlyCharges", v)}
            format={(v) => `$${v.toFixed(2)}`}
          />
          <div className="sm:col-span-2">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-ink-2">Total charges ($)</span>
              <label className="flex items-center gap-2 text-xs text-ink-3">
                <input
                  type="checkbox"
                  checked={autoTotal}
                  onChange={(e) => toggleAutoTotal(e.target.checked)}
                  className="h-4 w-4 accent-amber"
                />
                Auto-calculate (tenure × monthly)
              </label>
            </div>
            <input
              type="number"
              min={0}
              max={10000}
              step={0.01}
              value={form.TotalCharges}
              disabled={autoTotal}
              onChange={(e) => update("TotalCharges", Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg border border-line bg-surface-2 px-3 py-2.5 tabular-nums text-ink outline-none transition focus:border-amber disabled:opacity-60"
            />
          </div>
          {renderSelect("Contract")}
          {renderSelect("PaymentMethod")}
          {renderSelect("PaperlessBilling")}
        </Fieldset>

        <Fieldset title="Services">
          {renderSelect("PhoneService")}
          {renderSelect("MultipleLines")}
          {renderSelect("InternetService")}
          {INTERNET_ADDONS.map((a) => renderSelect(a))}
        </Fieldset>

        <button
          type="submit"
          className="w-full rounded-xl bg-amber px-6 py-3.5 text-lg font-semibold text-bg transition hover:brightness-110"
        >
          Predict churn risk
        </button>
      </form>

      <div ref={resultRef} className="scroll-mt-20 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-1">
        {result ? (
          <Result key={result.key} prediction={result.prediction} customer={result.customer} stale={stale} />
        ) : (
          <div className="rounded-2xl border border-dashed border-line p-6 text-center text-ink-3">
            <p className="text-lg text-ink-2">No prediction yet</p>
            <p className="mt-2 text-sm">
              Fill in the form (or load the sample high-risk customer) and press <strong>Predict churn risk</strong>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Fieldset({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <legend className="px-2 text-sm font-semibold uppercase tracking-wider text-amber">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function RangeField({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-sm text-ink-2">{label}</span>
        <span className="text-sm font-semibold tabular-nums text-ink">{format(value)}</span>
      </div>
      <div className="flex items-center gap-3">
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-2 flex-1 cursor-pointer"
        />
        <input
          type="number"
          aria-label={`${label} value`}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) onChange(clamp(v));
          }}
          className="w-24 rounded-lg border border-line bg-surface-2 px-2 py-1.5 text-right tabular-nums text-ink outline-none focus:border-amber"
        />
      </div>
    </div>
  );
}

function Gauge({ probability, color }: { probability: number; color: string }) {
  // Semicircle from left (0%) to right (100%); pathLength lets us dash it as a percentage.
  const arc = "M 20 110 A 90 90 0 0 1 200 110";
  return (
    <svg viewBox="0 0 220 134" className="mx-auto w-full max-w-[280px]" role="img" aria-label={`Churn probability ${(probability * 100).toFixed(1)} percent`}>
      <path d={arc} fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth="18" strokeLinecap="round" />
      <path
        d={arc}
        fill="none"
        stroke={color}
        strokeWidth="18"
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray={`${Math.max(probability * 100, 0.5)} 100`}
        style={{ transition: "stroke-dasharray 600ms ease" }}
      />
      {/* 50% decision threshold */}
      <line x1="110" y1="10" x2="110" y2="34" stroke="#F3F7F9" strokeWidth="2" strokeDasharray="3 3" />
      <text x="110" y="8" textAnchor="middle" fontSize="9" fill="#A3BDCA">
        50%
      </text>
      <text x="20" y="132" textAnchor="middle" fontSize="9" fill="#A3BDCA">
        0%
      </text>
      <text x="200" y="132" textAnchor="middle" fontSize="9" fill="#A3BDCA">
        100%
      </text>
    </svg>
  );
}

function describeValue(c: ReturnType<typeof topFactors>[number], customer: Customer): string {
  if (c.feature === "SeniorCitizen") return Number(customer.SeniorCitizen) === 1 ? "Yes" : "No";
  if (c.feature === "tenure") return `${customer.tenure} month${Number(customer.tenure) === 1 ? "" : "s"}`;
  if (c.feature === "MonthlyCharges") return `$${Number(customer.MonthlyCharges).toFixed(2)}`;
  if (c.feature === "TotalCharges") return `$${Number(customer.TotalCharges).toLocaleString("en-US")}`;
  return "Selected";
}

function Result({ prediction, customer, stale }: { prediction: Prediction; customer: Customer; stale: boolean }) {
  const { probability, highRisk } = prediction;
  const color = highRisk ? "#E76F51" : "#8FD3B6";
  const factors = useMemo(() => topFactors(prediction, 3), [prediction]);
  const maxAbs = Math.max(...factors.map((f) => Math.abs(f.contribution)), 1e-9);
  const tips = highRisk ? retentionSuggestions(customer) : [];

  return (
    <div className="space-y-4">
      {stale && (
        <p className="rounded-xl border border-amber/50 bg-amber/10 px-4 py-2.5 text-sm text-amber">
          Inputs changed — press <strong>Predict churn risk</strong> to update.
        </p>
      )}

      <section className={`rounded-2xl border bg-surface p-6 text-center ${highRisk ? "border-coral/60" : "border-mint/60"}`}>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-3">Churn probability</h2>
        <Gauge probability={probability} color={color} />
        <p className="-mt-12 text-5xl font-bold tabular-nums text-ink">{(probability * 100).toFixed(1)}%</p>
        <p
          className={`mt-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold ${
            highRisk ? "bg-coral/15 text-coral" : "bg-mint/15 text-mint"
          }`}
        >
          <span aria-hidden>{highRisk ? "▲" : "▼"}</span>
          {highRisk ? "High risk" : "Low risk"}
          <span className="font-normal text-ink-3">({highRisk ? "≥" : "<"} 50%)</span>
        </p>
      </section>

      <WhatIf base={customer} baseProbability={probability} />

      <section className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-semibold text-ink">Top 3 factors for this customer</h2>
        <ul className="mt-4 space-y-4">
          {factors.map((f) => {
            const up = f.contribution > 0;
            return (
              <li key={f.feature}>
                <div className="flex items-start justify-between gap-3 text-sm">
                  <div>
                    <p className="font-medium text-ink">{f.label}</p>
                    <p className="text-ink-3">{describeValue(f, customer)}</p>
                  </div>
                  <span className={`shrink-0 font-semibold ${up ? "text-coral" : "text-mint"}`}>
                    {up ? "▲ raises risk" : "▼ lowers risk"}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-2 flex-1 rounded-full bg-white/10">
                    <div
                      className="h-2 rounded-full"
                      style={{ width: `${(Math.abs(f.contribution) / maxAbs) * 100}%`, background: up ? "#E76F51" : "#8FD3B6" }}
                    />
                  </div>
                  <span className="w-14 text-right text-xs tabular-nums text-ink-3">
                    {f.contribution > 0 ? "+" : ""}
                    {f.contribution.toFixed(2)}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-ink-3">
          Score = coefficient × encoded value (change in log-odds). Numbers are standardised; categories are compared
          with their baseline (e.g. a month-to-month contract is the baseline, so its effect is part of the intercept).
        </p>
      </section>

      {highRisk ? (
        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-semibold text-ink">Retention suggestions</h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-ink-2">
            {tips.map((t) => (
              <li key={t} className="flex gap-2.5">
                <span className="mt-0.5 text-amber" aria-hidden>
                  ✓
                </span>
                {t}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="rounded-2xl border border-line bg-surface p-5 text-sm leading-relaxed text-ink-2">
          <h2 className="font-semibold text-ink">Looks stable</h2>
          <p className="mt-2">
            This customer is unlikely to churn. Keep service quality high and consider them for referral or upsell
            programmes.
          </p>
        </section>
      )}
    </div>
  );
}
