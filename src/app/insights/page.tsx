import type { Metadata } from "next";
import InsightsCharts from "@/components/InsightsCharts";
import { PageHeader } from "@/components/ui";
import { insights } from "@/lib/data";

export const metadata: Metadata = {
  title: "Insights",
  description: "Exploratory analysis of the IBM Telco churn dataset: churn by contract, internet service, payment method and tenure.",
};

export default function InsightsPage() {
  return (
    <>
      <PageHeader eyebrow="Exploratory Data Analysis" title="What drives churn?">
        Patterns from all {insights.total_customers.toLocaleString("en-US")} customers in the IBM Telco dataset. Hover
        (or tap) any chart for exact numbers, or open its data table.
      </PageHeader>
      <InsightsCharts />
    </>
  );
}
