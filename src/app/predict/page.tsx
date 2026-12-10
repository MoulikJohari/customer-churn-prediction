import type { Metadata } from "next";
import Predictor from "@/components/Predictor";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Predict",
  description: "Enter a telecom customer's details and get their churn probability, risk level and key factors.",
};

export default function PredictPage() {
  return (
    <>
      <PageHeader eyebrow="Churn Predictor" title="Will this customer leave?">
        Fill in the customer&apos;s details below. The Logistic Regression model runs entirely in your browser using the
        weights exported from Python, so nothing you type is sent anywhere.
      </PageHeader>
      <Predictor />
    </>
  );
}
