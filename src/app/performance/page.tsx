import type { Metadata } from "next";
import {
  ConfusionMatrices,
  MetricsBarChart,
  MetricsTable,
  RocChart,
  ThresholdExplorer,
} from "@/components/PerformanceCharts";
import { Card, PageHeader } from "@/components/ui";
import { metrics, pct } from "@/lib/data";

export const metadata: Metadata = {
  title: "Model Performance",
  description: "Accuracy, precision, recall, F1, ROC-AUC, confusion matrices and ROC curves for three churn models.",
};

export default function PerformancePage() {
  const lr = metrics.models["Logistic Regression"];
  const gb = metrics.models["Gradient Boosting"];
  const { tp, fn } = lr.confusion_matrix;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Evaluation" title="Model performance">
        Three models were trained on the same {metrics.train_size.toLocaleString("en-US")} customers and evaluated on
        the same {metrics.test_size.toLocaleString("en-US")} held-out test customers.
      </PageHeader>

      <MetricsTable />

      <div className="grid gap-5 lg:grid-cols-2">
        <MetricsBarChart />
        <RocChart />
      </div>

      <section>
        <h2 className="mb-4 text-xl font-semibold text-ink">Confusion matrices</h2>
        <ConfusionMatrices />
      </section>

      <ThresholdExplorer />

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <h2 className="text-lg font-semibold text-amber">Why Logistic Regression was selected</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-2">
            <li>
              <strong className="text-ink">Best overall scores:</strong> highest accuracy ({pct(lr.accuracy)}),
              precision ({pct(lr.precision)}), recall ({pct(lr.recall)}) and F1 ({pct(lr.f1)}) of the three models.
            </li>
            <li>
              <strong className="text-ink">Competitive ranking ability:</strong> its ROC-AUC ({pct(lr.auc)}) is within
              half a point of Gradient Boosting ({pct(gb.auc)}).
            </li>
            <li>
              <strong className="text-ink">Interpretable:</strong> every feature has one coefficient, so we can explain
              exactly why a customer is flagged — essential for a retention team.
            </li>
            <li>
              <strong className="text-ink">Lightweight:</strong> 30 weights and an intercept run instantly in any
              browser, with no server needed.
            </li>
          </ul>
        </Card>
        <Card>
          <h2 className="text-lg font-semibold text-coral">Limitation: recall of ~{Math.round(lr.recall * 100)}%</h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-2">
            Only about 26.5% of customers churn, so the data is <strong className="text-ink">imbalanced</strong>. The
            model is biased towards predicting &ldquo;stay&rdquo; and catches {tp} of {tp + fn} churners in the test
            set — {fn} churners are missed.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-2">
            Possible fixes: <code className="text-ink">class_weight=&quot;balanced&quot;</code>, oversampling with
            SMOTE, or lowering the 50% decision threshold (try the slider above) — each trades some precision for
            higher recall.
          </p>
        </Card>
      </div>
    </div>
  );
}
