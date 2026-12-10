"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard } from "@/components/ui";
import { AMBER, axisProps, CHURN, cursorFill, GRID, Legend, STAY, SURFACE, TooltipBox } from "@/components/chartKit";
import { insights, type RateRow } from "@/lib/data";
import { featureLabel } from "@/lib/model";

const fmtPct = (v: number | string) => `${Number(v).toFixed(1)}%`;
const fmtInt = (v: number | string) => Number(v).toLocaleString("en-US");

function rateOf(rows: RateRow[], group: string) {
  return rows.find((r) => r.group === group)?.churn_rate ?? NaN;
}

function rateTable(rows: RateRow[], groupHeader: string) {
  return {
    headers: [groupHeader, "Customers", "Churned", "Churn rate"],
    rows: rows.map((r) => [r.group, fmtInt(r.customers), fmtInt(r.churned), fmtPct(r.churn_rate)]),
  };
}

/** Single-series churn-rate bar chart (one hue: churn coral). */
function RateBars({ rows, height = 240, angle = false }: { rows: RateRow[]; height?: number; angle?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 22, right: 8, left: -12, bottom: angle ? 30 : 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis
          dataKey="group"
          {...axisProps}
          interval={0}
          angle={angle ? -18 : 0}
          textAnchor={angle ? "end" : "middle"}
          tickFormatter={(g: string) => g.replace(" (automatic)", " (auto)")}
        />
        <YAxis {...axisProps} unit="%" domain={[0, 50]} ticks={[0, 10, 20, 30, 40, 50]} />
        <Tooltip
          cursor={cursorFill}
          content={(p) => (
            <TooltipBox
              {...p}
              title={(label, payload) => {
                const row = payload[0]?.payload as RateRow | undefined;
                return row ? `${label} · ${fmtInt(row.customers)} customers` : label;
              }}
              format={fmtPct}
            />
          )}
        />
        <Bar dataKey="churn_rate" name="Churn rate" fill={CHURN} radius={[4, 4, 0, 0]} maxBarSize={56}>
          <LabelList dataKey="churn_rate" position="top" formatter={(v) => fmtPct(v as number)} fill="#C5D6DE" fontSize={12} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function InsightsCharts() {
  const { churn_counts: counts, total_customers: total } = insights;
  const pie = [
    { name: "Stayed", value: counts.stayed, color: STAY },
    { name: "Churned", value: counts.churned, color: CHURN },
  ];

  const m2m = rateOf(insights.by_contract, "Month-to-month");
  const twoYear = rateOf(insights.by_contract, "Two year");
  const fiber = rateOf(insights.by_internet_service, "Fiber optic");
  const dsl = rateOf(insights.by_internet_service, "DSL");
  const topPay = insights.by_payment_method[0];
  const firstYear = insights.by_tenure_group[0];
  const loyal = insights.by_tenure_group[insights.by_tenure_group.length - 1];
  const firstBucket = insights.tenure_distribution[0];
  const fi = insights.feature_importance.map((f) => ({ ...f, label: featureLabel(f.feature), pct: f.importance * 100 }));

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <ChartCard
        title="Overall churn"
        takeaway={
          <>
            About <strong className="text-ink">1 in 4</strong> customers ({fmtPct(insights.churn_rate)}) left — the
            classes are imbalanced, which makes churners harder to detect.
          </>
        }
        table={{
          headers: ["Outcome", "Customers", "Share"],
          rows: pie.map((p) => [p.name, fmtInt(p.value), fmtPct((p.value / total) * 100)]),
        }}
      >
        <div className="relative">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={pie}
                dataKey="value"
                nameKey="name"
                innerRadius="58%"
                outerRadius="88%"
                startAngle={90}
                endAngle={-270}
                stroke={SURFACE}
                strokeWidth={2}
              >
                {pie.map((p) => (
                  <Cell key={p.name} fill={p.color} />
                ))}
              </Pie>
              <Tooltip
                content={(p) => (
                  <TooltipBox {...p} title={() => "Customers"} format={(v) => `${fmtInt(v)} (${fmtPct((Number(v) / total) * 100)})`} />
                )}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-2xl font-bold tabular-nums text-ink">{fmtPct(insights.churn_rate)}</p>
              <p className="text-xs text-ink-3">churned</p>
            </div>
          </div>
        </div>
        <ul className="mt-2 flex justify-center gap-6 text-sm text-ink-2">
          {pie.map((p) => (
            <li key={p.name} className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm" style={{ background: p.color }} aria-hidden />
              {p.name} <span className="font-semibold tabular-nums text-ink">{fmtInt(p.value)}</span>
            </li>
          ))}
        </ul>
      </ChartCard>

      <ChartCard
        title="Churn rate by contract type"
        takeaway={
          <>
            Month-to-month customers churn at <strong className="text-ink">{fmtPct(m2m)}</strong> —{" "}
            {Math.round(m2m / twoYear)}× the rate of two-year contracts ({fmtPct(twoYear)}).
          </>
        }
        table={rateTable(insights.by_contract, "Contract")}
      >
        <RateBars rows={insights.by_contract} />
      </ChartCard>

      <ChartCard
        title="Churn rate by internet service"
        takeaway={
          <>
            Fiber-optic users churn at <strong className="text-ink">{fmtPct(fiber)}</strong>, more than double DSL (
            {fmtPct(dsl)}) — likely a price or service-quality issue.
          </>
        }
        table={rateTable(insights.by_internet_service, "Internet service")}
      >
        <RateBars rows={insights.by_internet_service.map((r) => (r.group === "No" ? { ...r, group: "No internet" } : r))} />
      </ChartCard>

      <ChartCard
        title="Churn rate by payment method"
        takeaway={
          <>
            <strong className="text-ink">{topPay.group}</strong> payers churn the most ({fmtPct(topPay.churn_rate)});
            automatic payments are linked to far lower churn.
          </>
        }
        table={rateTable(insights.by_payment_method, "Payment method")}
      >
        <RateBars rows={insights.by_payment_method} height={260} angle />
      </ChartCard>

      <ChartCard
        title="Tenure distribution: churned vs stayed"
        className="lg:col-span-2"
        takeaway={
          <>
            Churn is concentrated in the first months: {fmtInt(firstBucket.churned)} customers left within their first{" "}
            {Number(firstBucket.range.split("-")[1]) + 1} months. First-year churn is {fmtPct(firstYear.churn_rate)} vs{" "}
            {fmtPct(loyal.churn_rate)} after 4+ years.
          </>
        }
        table={{
          headers: ["Tenure (months)", "Churned", "Stayed"],
          rows: insights.tenure_distribution.map((r) => [r.range, fmtInt(r.churned), fmtInt(r.stayed)]),
        }}
      >
        <Legend
          items={[
            { label: "Churned", color: CHURN },
            { label: "Stayed", color: STAY },
          ]}
        />
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={insights.tenure_distribution} margin={{ top: 8, right: 8, left: -8, bottom: 16 }} barGap={2}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis
              dataKey="range"
              {...axisProps}
              label={{ value: "Tenure (months)", position: "insideBottom", offset: -10, fill: "#A3BDCA", fontSize: 12 }}
            />
            <YAxis {...axisProps} tickFormatter={(v: number) => fmtInt(v)} />
            <Tooltip
              cursor={cursorFill}
              content={(p) => <TooltipBox {...p} title={(l) => `${l} months`} format={fmtInt} />}
            />
            <Bar dataKey="churned" name="Churned" fill={CHURN} radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey="stayed" name="Stayed" fill={STAY} radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Churn rate by tenure group"
        takeaway={
          <>
            Risk falls steadily with loyalty — from {fmtPct(firstYear.churn_rate)} in the first year to{" "}
            {fmtPct(loyal.churn_rate)} after four years.
          </>
        }
        table={rateTable(insights.by_tenure_group, "Tenure group")}
      >
        <RateBars rows={insights.by_tenure_group.map((r) => ({ ...r, group: r.group.replace(" months", " mo") }))} />
      </ChartCard>

      <ChartCard
        title="Top 10 feature importances (Gradient Boosting)"
        takeaway={
          <>
            <strong className="text-ink">{fi[0].label}</strong>, {fi[1].label.toLowerCase()} and{" "}
            {fi[2].label.toLowerCase()} are the strongest churn signals.
          </>
        }
        table={{ headers: ["Feature", "Importance"], rows: fi.map((f) => [f.label, f.importance.toFixed(4)]) }}
      >
        <ResponsiveContainer width="100%" height={340}>
          <BarChart data={fi} layout="vertical" margin={{ top: 0, right: 44, left: 0, bottom: 0 }}>
            <CartesianGrid horizontal={false} stroke={GRID} />
            <XAxis type="number" {...axisProps} unit="%" />
            <YAxis
              type="category"
              dataKey="label"
              {...axisProps}
              width={150}
              tick={{ fill: "#C5D6DE", fontSize: 11 }}
            />
            <Tooltip cursor={cursorFill} content={(p) => <TooltipBox {...p} format={fmtPct} />} />
            <Bar dataKey="pct" name="Importance" fill={AMBER} radius={[0, 4, 4, 0]} maxBarSize={20}>
              <LabelList dataKey="pct" position="right" formatter={(v) => fmtPct(v as number)} fill="#C5D6DE" fontSize={11} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
