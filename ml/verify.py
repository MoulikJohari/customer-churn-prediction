"""Check that the website's prediction formula reproduces sklearn exactly.

For 20 test customers this script:
  1. takes the RAW customer fields (strings / numbers, exactly what the web form sends),
  2. encodes and scales them using ONLY public/data/model.json (no pandas, no sklearn),
  3. computes p = 1 / (1 + e^-(intercept + sum(w_i * x_i))) with plain numpy,
  4. asserts it equals sklearn's predict_proba to 4 decimal places.

It also writes tests/fixtures/sample_customers.json, which the TypeScript unit
test uses to run the same check against the browser code.

Usage (from the ml/ folder):
    python verify.py
"""

import json
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression

from train import OUT_DIR, load_and_prepare, split_and_scale

ROOT = Path(__file__).resolve().parent.parent
FIXTURE_PATH = ROOT / "tests" / "fixtures" / "sample_customers.json"
N_CUSTOMERS = 20
N_FIXTURES = 8


def encode(customer, model):
    """Turn raw customer fields into the 30-feature vector, mirroring the website code."""
    values = {}
    for col in model["numeric_columns"]:
        x = float(customer[col])
        if col in model["scaler"]["columns"]:
            x = (x - model["scaler"]["mean"][col]) / model["scaler"]["scale"][col]
        values[col] = x
    for cat in model["categorical"]:
        chosen = customer[cat["column"]]
        assert chosen in cat["values"], f"Unknown value {chosen!r} for {cat['column']}"
        for dummy in cat["dummies"]:
            values[dummy] = 1.0 if dummy == f"{cat['column']}_{chosen}" else 0.0
    return np.array([values[f] for f in model["features"]])


def predict(customer, model):
    x = encode(customer, model)
    w = np.array([model["coefficients"][f] for f in model["features"]])
    z = model["intercept"] + float(np.dot(w, x))
    return 1.0 / (1.0 + np.exp(-z))


def to_plain(row):
    return {k: (v.item() if hasattr(v, "item") else v) for k, v in row.items()}


def main():
    model = json.loads((OUT_DIR / "model.json").read_text())

    _, X_raw, X, y = load_and_prepare()
    X_train, X_test, y_train, y_test, _ = split_and_scale(X, y)
    assert list(X.columns) == model["features"], "Feature order in model.json differs from get_dummies"

    lr = LogisticRegression(max_iter=2000).fit(X_train, y_train)
    sk_proba = lr.predict_proba(X_test)[:, 1]

    print(f"{'#':>3}  {'customerIdx':>11}  {'sklearn':>9}  {'formula':>9}  {'abs diff':>10}")
    fixtures = []
    max_diff = 0.0
    for i in range(N_CUSTOMERS):
        idx = X_test.index[i]
        customer = to_plain(X_raw.loc[idx])
        ours = predict(customer, model)
        theirs = float(sk_proba[i])
        diff = abs(ours - theirs)
        max_diff = max(max_diff, diff)
        print(f"{i + 1:>3}  {idx:>11}  {theirs:>9.6f}  {ours:>9.6f}  {diff:>10.2e}")
        assert round(ours, 4) == round(theirs, 4), f"Mismatch for customer {idx}"
        if i < N_FIXTURES:
            fixtures.append({"customer": customer, "expected_probability": theirs, "actual_churn": int(y_test.iloc[i])})

    FIXTURE_PATH.parent.mkdir(parents=True, exist_ok=True)
    FIXTURE_PATH.write_text(json.dumps(fixtures, indent=2))

    print(f"\nPASS: all {N_CUSTOMERS} probabilities match sklearn predict_proba to 4 decimal places "
          f"(max abs diff {max_diff:.2e}).")
    print(f"Wrote {len(fixtures)} sample customers to {FIXTURE_PATH.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
