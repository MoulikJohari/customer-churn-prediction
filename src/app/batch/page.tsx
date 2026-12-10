import type { Metadata } from "next";
import BatchPredictor from "@/components/BatchPredictor";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Batch Prediction",
  description: "Upload a CSV of telecom customers and score every one for churn risk in your browser.",
};

export default function BatchPage() {
  return (
    <>
      <PageHeader eyebrow="Batch Prediction" title="Score a whole customer list">
        Upload a CSV in the IBM Telco format and the Logistic Regression model scores every customer in your browser,
        ranks them by churn risk and lets you download the results.
      </PageHeader>
      <BatchPredictor />
    </>
  );
}
