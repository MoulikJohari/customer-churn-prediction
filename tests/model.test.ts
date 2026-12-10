import { describe, expect, it } from "vitest";
import samples from "./fixtures/sample_customers.json";
import { encode, model, predict, type Customer } from "@/lib/model";

/**
 * Same check as ml/verify.py, but against the TypeScript code the browser runs.
 * tests/fixtures/sample_customers.json is written by verify.py and holds raw test-set
 * customers together with sklearn's predict_proba output.
 */

describe("browser Logistic Regression matches sklearn", () => {
  it.each(samples.map((s, i) => [i + 1, s] as const))(
    "sample customer %i",
    (_, sample) => {
      const { probability } = predict(sample.customer as Customer);
      expect(probability).toBeCloseTo(sample.expected_probability, 4);
    },
  );

  it("sample high-risk customer from model.json", () => {
    const { probability, highRisk } = predict(model.sample_high_risk.customer);
    expect(probability).toBeCloseTo(model.sample_high_risk.expected_probability, 4);
    expect(highRisk).toBe(true);
  });
});

describe("encoding matches pd.get_dummies(drop_first=True)", () => {
  const customer = samples[0].customer as Customer;

  it("produces exactly the 30 training features", () => {
    const x = encode(customer);
    expect(model.features).toHaveLength(30);
    expect(Object.keys(x).sort()).toEqual([...model.features].sort());
  });

  it("encodes the baseline category as all zeros", () => {
    const x = encode({ ...customer, Contract: "Month-to-month" });
    expect(x["Contract_One year"]).toBe(0);
    expect(x["Contract_Two year"]).toBe(0);
  });

  it("sets exactly one dummy for a non-baseline category", () => {
    const x = encode({ ...customer, PaymentMethod: "Electronic check" });
    expect(x["PaymentMethod_Electronic check"]).toBe(1);
    expect(x["PaymentMethod_Credit card (automatic)"]).toBe(0);
    expect(x["PaymentMethod_Mailed check"]).toBe(0);
  });

  it("standardises only tenure, MonthlyCharges and TotalCharges", () => {
    const x = encode({ ...customer, SeniorCitizen: 1, tenure: model.scaler.mean.tenure });
    expect(x.SeniorCitizen).toBe(1);
    expect(x.tenure).toBeCloseTo(0, 10);
  });

  it("rejects values the model has never seen", () => {
    expect(() => encode({ ...customer, Contract: "Three year" })).toThrow();
  });
});
