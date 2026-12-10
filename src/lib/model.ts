import modelJson from "@data/model.json";

/**
 * In-browser Logistic Regression.
 *
 * Mirrors the Python pipeline exactly:
 *   - numeric columns pass through, and tenure / MonthlyCharges / TotalCharges are
 *     standardised with the training-set mean and scale (StandardScaler),
 *   - every categorical column is one-hot encoded like pd.get_dummies(drop_first=True):
 *     the first sorted value is the baseline (all zeros), every other value gets a 0/1 dummy,
 *   - p = 1 / (1 + e^-(intercept + Σ wᵢ·xᵢ)).
 */

export type CategoricalSpec = {
  column: string;
  values: string[];
  baseline: string;
  dummies: string[];
};

export type ModelSpec = {
  intercept: number;
  features: string[];
  coefficients: Record<string, number>;
  numeric_columns: string[];
  scaler: { columns: string[]; mean: Record<string, number>; scale: Record<string, number> };
  categorical: CategoricalSpec[];
  threshold: number;
  sample_high_risk: { customer: Customer; expected_probability: number };
};

/** Raw customer fields, exactly as they appear in the CSV (SeniorCitizen is 0/1). */
export type Customer = Record<string, string | number>;

export type Contribution = {
  feature: string;
  label: string;
  value: number;
  coefficient: number;
  contribution: number;
};

export type Prediction = {
  probability: number;
  logit: number;
  highRisk: boolean;
  contributions: Contribution[];
};

export const model = modelJson as unknown as ModelSpec;

export const COLUMN_LABELS: Record<string, string> = {
  gender: "Gender",
  SeniorCitizen: "Senior citizen",
  Partner: "Has partner",
  Dependents: "Has dependents",
  tenure: "Tenure (months)",
  PhoneService: "Phone service",
  MultipleLines: "Multiple lines",
  InternetService: "Internet service",
  OnlineSecurity: "Online security",
  OnlineBackup: "Online backup",
  DeviceProtection: "Device protection",
  TechSupport: "Tech support",
  StreamingTV: "Streaming TV",
  StreamingMovies: "Streaming movies",
  Contract: "Contract",
  PaperlessBilling: "Paperless billing",
  PaymentMethod: "Payment method",
  MonthlyCharges: "Monthly charges",
  TotalCharges: "Total charges",
};

/** "Contract_Two year" -> "Contract: Two year", "tenure" -> "Tenure (months)". */
export function featureLabel(feature: string, spec: ModelSpec = model): string {
  for (const cat of spec.categorical) {
    const prefix = `${cat.column}_`;
    if (feature.startsWith(prefix) && cat.dummies.includes(feature)) {
      return `${COLUMN_LABELS[cat.column] ?? cat.column}: ${feature.slice(prefix.length)}`;
    }
  }
  return COLUMN_LABELS[feature] ?? feature;
}

/** Encode raw fields into the 30-feature vector, in the exact training column order. */
export function encode(customer: Customer, spec: ModelSpec = model): Record<string, number> {
  const x: Record<string, number> = {};

  for (const col of spec.numeric_columns) {
    let v = Number(customer[col]);
    if (!Number.isFinite(v)) throw new Error(`Missing or invalid number for ${col}`);
    if (spec.scaler.columns.includes(col)) {
      v = (v - spec.scaler.mean[col]) / spec.scaler.scale[col];
    }
    x[col] = v;
  }

  for (const cat of spec.categorical) {
    const chosen = String(customer[cat.column]);
    if (!cat.values.includes(chosen)) {
      throw new Error(`Unknown value "${chosen}" for ${cat.column}`);
    }
    for (const dummy of cat.dummies) {
      x[dummy] = dummy === `${cat.column}_${chosen}` ? 1 : 0;
    }
  }

  return x;
}

export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

export function predict(customer: Customer, spec: ModelSpec = model): Prediction {
  const x = encode(customer, spec);
  let logit = spec.intercept;
  const contributions: Contribution[] = [];

  for (const feature of spec.features) {
    const coefficient = spec.coefficients[feature];
    const value = x[feature];
    const contribution = coefficient * value;
    logit += contribution;
    contributions.push({ feature, label: featureLabel(feature, spec), value, coefficient, contribution });
  }

  const probability = sigmoid(logit);
  return { probability, logit, highRisk: probability >= spec.threshold, contributions };
}

/** The n features moving this customer's log-odds the most, in either direction. */
export function topFactors(prediction: Prediction, n = 3): Contribution[] {
  return prediction.contributions
    .filter((c) => Math.abs(c.contribution) > 1e-9)
    .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
    .slice(0, n);
}

/** Simple, rule-based retention ideas tailored to the customer's profile. */
export function retentionSuggestions(customer: Customer): string[] {
  const tips: string[] = [];
  if (customer.Contract === "Month-to-month") {
    tips.push("Offer a discount or bonus to move from a month-to-month plan to a 1- or 2-year contract.");
  }
  if (customer.PaymentMethod === "Electronic check") {
    tips.push("Encourage automatic payment (bank transfer or credit card) with a small bill credit.");
  }
  if (
    customer.InternetService !== "No" &&
    (customer.TechSupport === "No" || customer.OnlineSecurity === "No")
  ) {
    tips.push("Give a free 3-month trial of Tech Support and Online Security to increase stickiness.");
  }
  if (Number(customer.tenure) <= 12) {
    tips.push("Enrol the customer in a first-year onboarding programme with a proactive check-in call.");
  }
  if (Number(customer.MonthlyCharges) >= 80) {
    tips.push("Review the plan for a better-value bundle or loyalty discount on the high monthly bill.");
  }
  if (tips.length === 0) {
    tips.push("Reach out with a personalised loyalty offer and a satisfaction survey.");
  }
  return tips.slice(0, 3);
}
