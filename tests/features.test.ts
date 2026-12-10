import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import lrTest from "@data/lr_test_predictions.json";
import metrics from "@data/metrics.json";
import samples from "./fixtures/sample_customers.json";
import { predictCsv, resultsToCsv } from "@/lib/batch";
import { parseCsv, toCsv } from "@/lib/csv";
import { metricsAtThreshold } from "@/lib/threshold";

const lr = metrics.models["Logistic Regression"];

describe("decision threshold", () => {
  it("reproduces the sklearn test metrics at 0.5", () => {
    const m = metricsAtThreshold(lrTest.proba, lrTest.y_true, 0.5);
    expect({ tn: m.tn, fp: m.fp, fn: m.fn, tp: m.tp }).toEqual(lr.confusion_matrix);
    expect(m.accuracy).toBeCloseTo(lr.accuracy, 10);
    expect(m.precision).toBeCloseTo(lr.precision, 10);
    expect(m.recall).toBeCloseTo(lr.recall, 10);
    expect(m.f1).toBeCloseTo(lr.f1, 10);
  });

  it("trades precision for recall as the threshold drops", () => {
    const low = metricsAtThreshold(lrTest.proba, lrTest.y_true, 0.3);
    const high = metricsAtThreshold(lrTest.proba, lrTest.y_true, 0.7);
    expect(low.recall).toBeGreaterThan(high.recall);
    expect(low.precision).toBeLessThan(high.precision);
    expect(low.tp + low.fn).toBe(high.tp + high.fn);
  });
});

describe("CSV", () => {
  it("round-trips quoted fields", () => {
    const rows = [["a", "b, c", 'say "hi"'], ["1", "", "x"]];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});

describe("batch prediction", () => {
  const sampleCsv = readFileSync("public/data/sample_batch.csv", "utf8");

  it("matches sklearn for the sample batch file", () => {
    const result = predictCsv(sampleCsv);
    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(30);
    // sample_batch.csv starts with the same test customers as the fixtures
    for (const [i, s] of samples.entries()) {
      const row = result.rows.find((r) => r.row === i + 1)!;
      expect(row.probability).toBeCloseTo(s.expected_probability, 4);
    }
  });

  it("sorts by risk and labels with the 50% threshold", () => {
    const { rows } = predictCsv(sampleCsv);
    for (let i = 1; i < rows.length; i++) expect(rows[i - 1].probability).toBeGreaterThanOrEqual(rows[i].probability);
    for (const r of rows) expect(r.highRisk).toBe(r.probability >= 0.5);
  });

  it("reports bad rows without failing the whole file", () => {
    const [header, good] = sampleCsv.trim().split(/\r?\n/);
    const blank = good.replace(/,[\d.]+,(Yes|No)$/, ", ,$1"); // blank TotalCharges, like the raw dataset
    const result = predictCsv([header, good, blank].join("\n"));
    expect(result.rows).toHaveLength(1);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].message).toMatch(/TotalCharges/);
  });

  it("rejects files with missing columns", () => {
    expect(() => predictCsv("customerID,gender\nX,Male\n")).toThrow(/Missing columns/);
  });

  it("exports results with probability and label columns", () => {
    const csv = resultsToCsv(predictCsv(sampleCsv));
    const [header, first] = parseCsv(csv);
    expect(header.slice(-2)).toEqual(["churn_probability", "risk_label"]);
    expect(["High", "Low"]).toContain(first.at(-1));
  });
});
