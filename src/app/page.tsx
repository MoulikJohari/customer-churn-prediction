import Link from "next/link";
import { Card } from "@/components/ui";
import { bestAccuracy, insights, MODEL_NAMES, metrics, pct } from "@/lib/data";

export default function HomePage() {
  const stats = [
    { value: insights.total_customers.toLocaleString("en-US"), label: "Customers analysed", tone: "text-ink" },
    { value: `${insights.churn_rate.toFixed(1)}%`, label: "Churn rate", tone: "text-coral" },
    { value: String(MODEL_NAMES.length), label: "Models compared", tone: "text-ink" },
    { value: pct(bestAccuracy), label: "Best accuracy", tone: "text-amber" },
  ];

  return (
    <div className="space-y-12 sm:space-y-16">
      <section className="pt-2 sm:pt-6">
        <p className="text-sm font-semibold uppercase tracking-wider text-amber">Machine Learning Case Study</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl">
          Customer Churn Prediction
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-2">
          <strong className="text-ink">Churn</strong> is when a customer stops using a company&apos;s service — for a
          telecom company, it means cancelling their phone or internet plan. Winning a new customer costs far more than
          keeping an existing one, so spotting who is likely to leave <em>before</em> they do lets the business step in
          with the right offer. This project trains machine-learning models on {insights.total_customers.toLocaleString("en-US")}{" "}
          real telecom customers to predict churn and explain what drives it.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/predict"
            className="rounded-xl bg-amber px-6 py-3 text-center font-semibold text-bg transition hover:brightness-110"
          >
            Try the Predictor →
          </Link>
          <Link
            href="/insights"
            className="rounded-xl border border-line bg-surface px-6 py-3 text-center font-semibold text-ink transition hover:border-amber hover:text-amber"
          >
            View Insights
          </Link>
        </div>
      </section>

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="!p-4 sm:!p-6">
            <p className={`text-3xl font-bold tabular-nums sm:text-4xl ${s.tone}`}>{s.value}</p>
            <p className="mt-1 text-sm text-ink-3">{s.label}</p>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: "1 · Predict",
            body: "Enter a customer's details and get their churn probability, risk level, the factors behind it and retention ideas.",
            href: "/predict",
          },
          {
            title: "2 · Batch",
            body: "Upload a CSV of customers, rank them all by churn risk and download the results.",
            href: "/batch",
          },
          {
            title: "3 · Explore",
            body: "See how contract type, internet service, payment method and tenure relate to churn.",
            href: "/insights",
          },
          {
            title: "4 · Evaluate",
            body: `Compare Logistic Regression, Random Forest and Gradient Boosting on ${metrics.test_size.toLocaleString("en-US")} held-out customers.`,
            href: "/performance",
          },
        ].map((c) => (
          <Link key={c.title} href={c.href} className="group">
            <Card className="h-full transition group-hover:border-amber">
              <h2 className="font-semibold text-ink group-hover:text-amber">{c.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{c.body}</p>
            </Card>
          </Link>
        ))}
      </section>
    </div>
  );
}
