"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { axisProps, cursorFill, GRID, Legend, TooltipBox } from "@/components/chartKit";
import { Card, ChartCard } from "@/components/ui";
import { METRIC_KEYS, metrics, MODEL_COLORS, MODEL_NAMES, pct, type MetricKey } from "@/lib/data";
import { metricsAtThreshold } from "@/lib/threshold";
import lrTest from "@data/lr_test_predictions.json";

const models = metrics.models;
const SELECTED = metrics.selected_model;

const best: Record<MetricKey, number> = Object.fromEntries(
  METRIC_KEYS.map(({ key }) => [key, Math.max(...MODEL_NAMES.map((m) => models[m][key]))]),
) as Record<MetricKey, number>;

export function MetricsTable() {
  return (
    <Card className="!p-0 overflow-hidden">
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-surface-2 text-ink-2">
              <th className="px-4 py-3 font-semibold sm:px-6">Model</th>
              {METRIC_KEYS.map((m) => (
                <th key={m.key} className="px-4 py-3 text-right font-semibold">
                  {m.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MODEL_NAMES.map((name) => (
              <tr key={name} className={`border-b border-line last:border-0 ${name === SELECTED ? "bg-amber/5" : ""}`}>
                <th scope="row" className="px-4 py-3 font-medium text-ink sm:px-6">
                  <span className="flex items-center gap-2">
                    <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: MODEL_COLORS[name] }} aria-hidden />
                    {name}
                    {name === SELECTED && (
                      <span className="rounded-full bg-amber/15 px-2 py-0.5 text-xs font-semibold text-amber">Selected</span>
                    )}
                  </span>
                </th>
                {METRIC_KEYS.map(({ key }) => {
                  const v = models[name][key];
                  const isBest = v === best[key];
                  return (
                    <td
                      key={key}
                      className={`px-4 py-3 text-right tabular-nums ${isBest ? "font-bold text-amber" : "text-ink-2"}`}
                    >
                      {isBest && <span className="sr-only">Best: </span>}
                      {pct(v)}
                      {isBest && (
                        <span className="ml-1" aria-hidden>
                          ★
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line px-4 py-3 text-xs text-ink-3 sm:px-6">
        ★ Best value per column. Test set: {metrics.test_size.toLocaleString("en-US")} customers (
        {metrics.test_churn_count} churners), stratified 80/20 split, random_state = 42.
      </p>
    </Card>
  );
}

export function MetricsBarChart() {
  const data = METRIC_KEYS.map(({ key, label }) => ({
    metric: label,
    ...Object.fromEntries(MODEL_NAMES.map((m) => [m, +(models[m][key] * 100).toFixed(2)])),
  }));

  return (
    <ChartCard
      title="Metric comparison"
      takeaway="The three models are close; Logistic Regression leads on accuracy, precision, recall and F1, while Gradient Boosting has a slightly higher ROC-AUC."
    >
      <Legend items={MODEL_NAMES.map((m) => ({ label: m, color: MODEL_COLORS[m] }))} />
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={2}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="metric" {...axisProps} interval={0} />
          <YAxis {...axisProps} unit="%" domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} />
          <Tooltip cursor={cursorFill} content={(p) => <TooltipBox {...p} format={(v) => `${Number(v).toFixed(2)}%`} />} />
          {MODEL_NAMES.map((m) => (
            <Bar key={m} dataKey={m} name={m} fill={MODEL_COLORS[m]} radius={[4, 4, 0, 0]} maxBarSize={26} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/** Linear interpolation of a ROC curve at a given false-positive rate. */
function tprAt(curve: { fpr: number; tpr: number }[], fpr: number) {
  for (let i = 1; i < curve.length; i++) {
    const a = curve[i - 1];
    const b = curve[i];
    if (fpr <= b.fpr) {
      if (b.fpr === a.fpr) return b.tpr;
      return a.tpr + ((fpr - a.fpr) / (b.fpr - a.fpr)) * (b.tpr - a.tpr);
    }
  }
  return 1;
}

export function RocChart() {
  const grid = Array.from({ length: 101 }, (_, i) => i / 100);
  const data = grid.map((fpr) => ({
    fpr,
    chance: fpr,
    ...Object.fromEntries(MODEL_NAMES.map((m) => [m, +tprAt(models[m].roc_curve, fpr).toFixed(4)])),
  }));

  return (
    <ChartCard
      title="ROC curves"
      takeaway="All three curves sit well above the random-guess diagonal; AUC ≈ 0.82–0.84 means the models rank a churner above a non-churner about 83% of the time."
    >
      <Legend
        items={[
          ...MODEL_NAMES.map((m) => ({ label: `${m} (AUC ${models[m].auc.toFixed(3)})`, color: MODEL_COLORS[m] })),
          { label: "Random guess", color: "#A3BDCA", dashed: true },
        ]}
      />
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 16 }}>
          <CartesianGrid stroke={GRID} />
          <XAxis
            dataKey="fpr"
            type="number"
            domain={[0, 1]}
            ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
            {...axisProps}
            label={{ value: "False positive rate", position: "insideBottom", offset: -10, fill: "#A3BDCA", fontSize: 12 }}
          />
          <YAxis
            type="number"
            domain={[0, 1]}
            ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
            {...axisProps}
            label={{ value: "True positive rate", angle: -90, position: "insideLeft", offset: 18, fill: "#A3BDCA", fontSize: 12 }}
          />
          <Tooltip
            cursor={{ stroke: "rgb(255 255 255 / 0.3)" }}
            content={(p) => (
              <TooltipBox
                {...p}
                payload={p.payload?.filter((e) => e.dataKey !== "chance")}
                title={(l) => `FPR ${Number(l).toFixed(2)}`}
                format={(v) => `TPR ${Number(v).toFixed(3)}`}
              />
            )}
          />
          <Line
            dataKey="chance"
            name="Random guess"
            stroke="#A3BDCA"
            strokeDasharray="5 5"
            strokeWidth={1.5}
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
          {MODEL_NAMES.map((m) => (
            <Line
              key={m}
              dataKey={m}
              name={m}
              stroke={MODEL_COLORS[m]}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, stroke: "#134A63", strokeWidth: 2 }}
              type="linear"
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

type Counts = { tn: number; fp: number; fn: number; tp: number };

function MatrixGrid({ tn, fp, fn, tp }: Counts) {
  const max = Math.max(tn, fp, fn, tp, 1);
  const cell = (value: number, correct: boolean, code: string, meaning: string) => {
    const alpha = 0.22 + 0.45 * (value / max);
    const rgb = correct ? "143 211 182" : "231 111 81";
    return (
      <div
        className="rounded-lg p-3 text-center"
        style={{ background: `rgb(${rgb} / ${alpha.toFixed(2)})`, transition: "background 200ms" }}
        title={`${meaning}: ${value}`}
      >
        <p className="text-2xl font-bold tabular-nums text-ink">{value}</p>
        <p className="text-xs text-ink-2">
          {code} · {meaning}
        </p>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-[auto_1fr_1fr] gap-1.5 text-xs">
        <span />
        <span className="pb-1 text-center text-ink-3">Pred. stay</span>
        <span className="pb-1 text-center text-ink-3">Pred. churn</span>
        <span className="flex items-center pr-1 text-ink-3 [writing-mode:vertical-rl] rotate-180">Actual stay</span>
        {cell(tn, true, "TN", "correct")}
        {cell(fp, false, "FP", "false alarm")}
        <span className="flex items-center pr-1 text-ink-3 [writing-mode:vertical-rl] rotate-180">Actual churn</span>
        {cell(fn, false, "FN", "missed")}
        {cell(tp, true, "TP", "caught")}
    </div>
  );
}

function ConfusionMatrix({ name }: { name: string }) {
  const { tn, fp, fn, tp } = models[name].confusion_matrix;
  return (
    <Card className={name === SELECTED ? "border-amber/60" : ""}>
      <h3 className="mb-4 flex items-center gap-2 font-semibold text-ink">
        <span className="h-3 w-3 rounded-sm" style={{ background: MODEL_COLORS[name] }} aria-hidden />
        {name}
      </h3>
      <MatrixGrid tn={tn} fp={fp} fn={fn} tp={tp} />
      <p className="mt-3 text-xs text-ink-3">
        Caught {tp} of {tp + fn} churners · {fp} false alarms
      </p>
    </Card>
  );
}

const BASELINE = metricsAtThreshold(lrTest.proba, lrTest.y_true, 0.5);

export function ThresholdExplorer() {
  const [threshold, setThreshold] = useState(0.5);
  const m = useMemo(() => metricsAtThreshold(lrTest.proba, lrTest.y_true, threshold), [threshold]);

  const tiles = [
    { key: "precision", label: "Precision", hint: "of flagged customers who really churn" },
    { key: "recall", label: "Recall", hint: "of churners the model catches" },
    { key: "f1", label: "F1-score", hint: "balance of precision and recall" },
    { key: "accuracy", label: "Accuracy", hint: "of all predictions correct" },
  ] as const;

  return (
    <Card className="border-amber/40">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold text-ink">Decision threshold — Logistic Regression</h2>
        <p className="text-sm text-ink-3">Live on the {lrTest.n.toLocaleString("en-US")} real test customers</p>
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between text-sm">
          <label htmlFor="threshold" className="text-ink-2">
            Flag a customer as churn when probability ≥
          </label>
          <span className="text-2xl font-bold tabular-nums text-amber">{threshold.toFixed(2)}</span>
        </div>
        <input
          id="threshold"
          type="range"
          min={0.1}
          max={0.9}
          step={0.01}
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          className="mt-2 h-2 w-full cursor-pointer"
        />
        <div className="mt-1 flex justify-between text-xs text-ink-3">
          <span>0.10 · catch more churners</span>
          <button
            type="button"
            onClick={() => setThreshold(0.5)}
            className="rounded px-1.5 font-semibold hover:text-amber"
          >
            Reset to 0.50
          </button>
          <span>0.90 · fewer false alarms</span>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_minmax(0,340px)]">
        <div className="grid grid-cols-2 gap-3 self-start">
          {tiles.map((t) => {
            const value = m[t.key];
            const delta = (value - BASELINE[t.key]) * 100;
            // Precision (and so F1) is undefined when nobody is flagged as churn
            const undefinedMetric = m.tp + m.fp === 0 && (t.key === "precision" || t.key === "f1");
            return (
              <div key={t.key} className="rounded-xl bg-surface-2 p-4">
                <p className="text-sm text-ink-2">{t.label}</p>
                <p className="mt-1 text-3xl font-bold tabular-nums text-ink">{undefinedMetric ? "n/a" : pct(value)}</p>
                <p className="mt-1 text-xs tabular-nums text-ink-3">
                  {undefinedMetric
                    ? "no customers flagged at this threshold"
                    : Math.abs(delta) < 0.005
                      ? "same as at 0.50"
                      : `${delta > 0 ? "▲ +" : "▼ −"}${Math.abs(delta).toFixed(2)} pts vs 0.50`}
                </p>
                <p className="mt-1 text-xs text-ink-3">{t.hint}</p>
              </div>
            );
          })}
        </div>
        <div>
          <MatrixGrid tn={m.tn} fp={m.fp} fn={m.fn} tp={m.tp} />
          <p className="mt-3 text-xs text-ink-3">
            Caught {m.tp} of {m.tp + m.fn} churners · {m.fp} false alarms
          </p>
        </div>
      </div>

      <p className="mt-5 border-l-2 border-amber pl-3 text-sm leading-relaxed text-ink-2">
        <strong className="text-ink">Precision–recall trade-off:</strong> lowering the threshold flags more customers,
        so recall rises (fewer missed churners) but precision falls (more retention offers wasted on customers who
        would have stayed) — and raising it does the opposite.
      </p>
    </Card>
  );
}

export function ConfusionMatrices() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {MODEL_NAMES.map((m) => (
        <ConfusionMatrix key={m} name={m} />
      ))}
    </div>
  );
}
