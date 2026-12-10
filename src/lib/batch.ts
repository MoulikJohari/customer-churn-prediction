import { parseCsv, toCsv } from "@/lib/csv";
import { model, predict, type Customer, type ModelSpec } from "@/lib/model";

export type BatchRow = {
  row: number; // 1-based data row number in the uploaded file
  id: string;
  raw: Record<string, string>;
  customer: Customer;
  probability: number;
  highRisk: boolean;
  actual?: string;
};

export type BatchError = { row: number; id: string; message: string };

export type BatchResult = {
  columns: string[];
  rows: BatchRow[]; // sorted by probability, highest first
  errors: BatchError[];
  hasActual: boolean;
};

/** Columns the model needs, in Telco CSV order. customerID and Churn are optional. */
export function requiredColumns(spec: ModelSpec = model): string[] {
  const cols = new Set([...spec.numeric_columns, ...spec.categorical.map((c) => c.column)]);
  return [...cols];
}

function toCustomer(raw: Record<string, string>, spec: ModelSpec): Customer {
  const customer: Customer = {};
  for (const col of spec.numeric_columns) {
    let value = raw[col].trim();
    if (col === "SeniorCitizen") {
      if (/^yes$/i.test(value)) value = "1";
      else if (/^no$/i.test(value)) value = "0";
    }
    if (value === "") throw new Error(`${col} is blank`);
    const n = Number(value);
    if (!Number.isFinite(n)) throw new Error(`${col} "${value}" is not a number`);
    customer[col] = n;
  }
  for (const cat of spec.categorical) {
    const value = raw[cat.column].trim();
    if (!cat.values.includes(value)) {
      throw new Error(`${cat.column} "${value}" is not one of: ${cat.values.join(", ")}`);
    }
    customer[cat.column] = value;
  }
  return customer;
}

export function predictCsv(text: string, spec: ModelSpec = model): BatchResult {
  const table = parseCsv(text);
  if (table.length < 2) throw new Error("The file needs a header row and at least one customer.");

  const columns = table[0].map((h) => h.trim());
  const missing = requiredColumns(spec).filter((c) => !columns.includes(c));
  if (missing.length) throw new Error(`Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}`);

  const hasActual = columns.includes("Churn");
  const rows: BatchRow[] = [];
  const errors: BatchError[] = [];

  table.slice(1).forEach((cells, i) => {
    const raw: Record<string, string> = {};
    columns.forEach((c, j) => (raw[c] = cells[j] ?? ""));
    const id = raw.customerID?.trim() || `Row ${i + 1}`;
    try {
      const customer = toCustomer(raw, spec);
      const { probability, highRisk } = predict(customer, spec);
      rows.push({ row: i + 1, id, raw, customer, probability, highRisk, actual: hasActual ? raw.Churn : undefined });
    } catch (e) {
      errors.push({ row: i + 1, id, message: e instanceof Error ? e.message : String(e) });
    }
  });

  rows.sort((a, b) => b.probability - a.probability);
  return { columns, rows, errors, hasActual };
}

/** Original columns + churn_probability + risk_label, highest risk first. */
export function resultsToCsv(result: BatchResult): string {
  const header = [...result.columns, "churn_probability", "risk_label"];
  const body = result.rows.map((r) => [
    ...result.columns.map((c) => r.raw[c]),
    r.probability.toFixed(4),
    r.highRisk ? "High" : "Low",
  ]);
  return toCsv([header, ...body]);
}
