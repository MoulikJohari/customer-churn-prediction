import insightsJson from "@data/insights.json";
import metricsJson from "@data/metrics.json";

export type RateRow = { group: string; customers: number; churned: number; churn_rate: number };

export type Insights = {
  source: string;
  total_customers: number;
  churn_counts: { churned: number; stayed: number };
  churn_rate: number;
  by_contract: RateRow[];
  by_internet_service: RateRow[];
  by_payment_method: RateRow[];
  by_tenure_group: RateRow[];
  tenure_distribution: { range: string; churned: number; stayed: number }[];
  feature_importance: { feature: string; importance: number }[];
};

export type ModelMetrics = {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  auc: number;
  confusion_matrix: { tn: number; fp: number; fn: number; tp: number };
  roc_curve: { fpr: number; tpr: number }[];
};

export type Metrics = {
  selected_model: string;
  test_size: number;
  train_size: number;
  test_churn_count: number;
  models: Record<string, ModelMetrics>;
};

export const insights = insightsJson as Insights;
export const metrics = metricsJson as Metrics;

export const MODEL_NAMES = Object.keys(metrics.models);

/** Fixed per-model colours (validated for colour-vision deficiency against the card surface). */
export const MODEL_COLORS: Record<string, string> = {
  "Logistic Regression": "#F4A259",
  "Random Forest": "#4A9EF0",
  "Gradient Boosting": "#F27FB0",
};

export const METRIC_KEYS = [
  { key: "accuracy", label: "Accuracy" },
  { key: "precision", label: "Precision" },
  { key: "recall", label: "Recall" },
  { key: "f1", label: "F1-score" },
  { key: "auc", label: "ROC-AUC" },
] as const;

export type MetricKey = (typeof METRIC_KEYS)[number]["key"];

export const pct = (v: number, digits = 2) => `${(v * 100).toFixed(digits)}%`;

export const bestAccuracy = Math.max(...MODEL_NAMES.map((m) => metrics.models[m].accuracy));
