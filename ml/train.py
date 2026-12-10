"""Train the churn models once and export everything the static website needs.

Usage (from the ml/ folder):
    python train.py

Outputs (written to ../public/data):
    model.json     Logistic Regression weights, intercept, scaler and encoding info
    metrics.json   Test metrics, confusion matrices and ROC curves for all 3 models
    insights.json  EDA chart data and Gradient Boosting feature importances
    lr_test_predictions.json  LR test-set probabilities + labels (threshold slider)
    sample_batch.csv          30 test customers in Telco CSV format (Batch page)
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

ML_DIR = Path(__file__).resolve().parent
DATA_PATH = ML_DIR / "data" / "Telco-Customer-Churn.csv"
OUT_DIR = ML_DIR.parent / "public" / "data"

NUM_COLS = ["tenure", "MonthlyCharges", "TotalCharges"]
RANDOM_STATE = 42


def load_and_prepare():
    """Apply the exact preprocessing used in the presentation."""
    raw = pd.read_csv(DATA_PATH)
    df = raw.copy()

    # 1. TotalCharges -> numeric, drop the 11 blank rows (7,043 -> 7,032)
    df["TotalCharges"] = pd.to_numeric(df["TotalCharges"], errors="coerce")
    df = df.dropna(subset=["TotalCharges"]).reset_index(drop=True)

    # 2. Drop ID, build target
    df = df.drop(columns=["customerID"])
    y = (df["Churn"] == "Yes").astype(int)
    X_raw = df.drop(columns=["Churn"])

    # 3. One-hot encode with drop_first=True (30 features)
    X = pd.get_dummies(X_raw, drop_first=True)

    return raw, X_raw, X, y


def split_and_scale(X, y):
    # 4. Stratified 80/20 split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=RANDOM_STATE
    )

    # 5. Scale only the 3 continuous columns, fitted on train only
    scaler = StandardScaler()
    X_train = X_train.copy()
    X_test = X_test.copy()
    X_train[NUM_COLS] = scaler.fit_transform(X_train[NUM_COLS])
    X_test[NUM_COLS] = scaler.transform(X_test[NUM_COLS])
    return X_train, X_test, y_train, y_test, scaler


def build_models():
    return {
        "Logistic Regression": LogisticRegression(max_iter=2000),
        "Random Forest": RandomForestClassifier(n_estimators=200, random_state=RANDOM_STATE),
        "Gradient Boosting": GradientBoostingClassifier(random_state=RANDOM_STATE),
    }


def downsample_roc(fpr, tpr, max_points=80):
    """Keep the ROC curve small enough for the browser while preserving its shape."""
    if len(fpr) <= max_points:
        idx = np.arange(len(fpr))
    else:
        idx = np.unique(np.linspace(0, len(fpr) - 1, max_points).round().astype(int))
    return [{"fpr": round(float(fpr[i]), 4), "tpr": round(float(tpr[i]), 4)} for i in idx]


def evaluate(models, X_train, X_test, y_train, y_test):
    results = {}
    for name, model in models.items():
        model.fit(X_train, y_train)
        pred = model.predict(X_test)
        proba = model.predict_proba(X_test)[:, 1]
        fpr, tpr, _ = roc_curve(y_test, proba)
        tn, fp, fn, tp = confusion_matrix(y_test, pred).ravel()
        results[name] = {
            "accuracy": float(accuracy_score(y_test, pred)),
            "precision": float(precision_score(y_test, pred)),
            "recall": float(recall_score(y_test, pred)),
            "f1": float(f1_score(y_test, pred)),
            "auc": float(roc_auc_score(y_test, proba)),
            "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
            "roc_curve": downsample_roc(fpr, tpr),
        }
    return results


def export_model(lr, scaler, X, X_raw, X_test, y_test):
    features = list(X.columns)
    categorical = []
    for col in X_raw.columns:
        if X_raw[col].dtype == object:
            values = sorted(X_raw[col].unique().tolist())
            categorical.append(
                {
                    "column": col,
                    "values": values,
                    # get_dummies(drop_first=True) drops the first sorted category
                    "baseline": values[0],
                    "dummies": [f"{col}_{v}" for v in values[1:]],
                }
            )
    numeric = [c for c in X_raw.columns if X_raw[c].dtype != object]

    # A real high-risk customer from the test set for the "Load sample" button
    proba = lr.predict_proba(X_test)[:, 1]
    order = np.argsort(-proba)
    high_idx = next(i for i in order if 0.75 <= proba[i] <= 0.85 and y_test.iloc[i] == 1)
    sample_row = X_raw.loc[X_test.index[high_idx]]
    sample_high_risk = {k: (v.item() if hasattr(v, "item") else v) for k, v in sample_row.items()}

    model = {
        "model": "LogisticRegression(max_iter=2000)",
        "formula": "p = 1 / (1 + exp(-(intercept + sum(coef_i * x_i))))",
        "intercept": float(lr.intercept_[0]),
        "features": features,
        "coefficients": {f: float(c) for f, c in zip(features, lr.coef_[0])},
        "numeric_columns": numeric,
        "scaler": {
            "columns": NUM_COLS,
            "mean": {c: float(m) for c, m in zip(NUM_COLS, scaler.mean_)},
            "scale": {c: float(s) for c, s in zip(NUM_COLS, scaler.scale_)},
        },
        "categorical": categorical,
        "threshold": 0.5,
        "sample_high_risk": {
            "customer": sample_high_risk,
            "expected_probability": float(proba[high_idx]),
        },
    }
    (OUT_DIR / "model.json").write_text(json.dumps(model, indent=2))


def export_test_predictions(lr, X_test, y_test):
    """LR probabilities + true labels for the test set, for the live threshold slider."""
    proba = lr.predict_proba(X_test)[:, 1]
    payload = {
        "model": "Logistic Regression",
        "n": int(len(y_test)),
        "y_true": [int(v) for v in y_test],
        "proba": [round(float(p), 6) for p in proba],
    }
    (OUT_DIR / "lr_test_predictions.json").write_text(json.dumps(payload, separators=(",", ":")))


def export_sample_batch(X_test, n=30):
    """First n test-set customers in the original Telco CSV format, for the Batch page."""
    raw = pd.read_csv(DATA_PATH, dtype=str, keep_default_na=False)
    # Same row filter as load_and_prepare, so the cleaned index lines up with X_test.index
    valid = pd.to_numeric(raw["TotalCharges"], errors="coerce").notna()
    clean = raw[valid].reset_index(drop=True)
    clean.loc[X_test.index[:n]].to_csv(OUT_DIR / "sample_batch.csv", index=False)


def rate_by(df, col, order=None):
    groups = df.groupby(col, observed=True)["Churn"]
    rows = []
    for key, s in groups:
        rows.append(
            {
                "group": str(key),
                "customers": int(len(s)),
                "churned": int((s == "Yes").sum()),
                "churn_rate": round(float((s == "Yes").mean() * 100), 2),
            }
        )
    if order:
        rows.sort(key=lambda r: order.index(r["group"]))
    else:
        rows.sort(key=lambda r: -r["churn_rate"])
    return rows


def export_insights(raw, gb, X):
    # EDA uses the full 7,043-row dataset (same as the presentation's 26.5% churn rate)
    df = raw.copy()
    counts = df["Churn"].value_counts()

    tenure_labels = ["0-12 months", "13-24 months", "25-48 months", "49-72 months"]
    df["TenureGroup"] = pd.cut(df["tenure"], bins=[-1, 12, 24, 48, 72], labels=tenure_labels)

    # Tenure histogram in 6-month buckets, churned vs stayed
    bins = list(range(0, 73, 6))
    tenure_dist = []
    for lo, hi in zip(bins[:-1], bins[1:]):
        mask = (df["tenure"] >= lo) & (df["tenure"] < hi if hi < 72 else df["tenure"] <= hi)
        sub = df.loc[mask, "Churn"]
        tenure_dist.append(
            {
                "range": f"{lo}-{hi if hi == 72 else hi - 1}",
                "churned": int((sub == "Yes").sum()),
                "stayed": int((sub == "No").sum()),
            }
        )

    importances = sorted(
        zip(X.columns, gb.feature_importances_), key=lambda t: -t[1]
    )[:10]

    insights = {
        "source": "IBM Telco Customer Churn, full dataset (7,043 rows)",
        "total_customers": int(len(df)),
        "churn_counts": {"churned": int(counts["Yes"]), "stayed": int(counts["No"])},
        "churn_rate": round(float(counts["Yes"] / len(df) * 100), 2),
        "by_contract": rate_by(df, "Contract", ["Month-to-month", "One year", "Two year"]),
        "by_internet_service": rate_by(df, "InternetService", ["DSL", "Fiber optic", "No"]),
        "by_payment_method": rate_by(df, "PaymentMethod"),
        "by_tenure_group": rate_by(df, "TenureGroup", tenure_labels),
        "tenure_distribution": tenure_dist,
        "feature_importance": [
            {"feature": f, "importance": round(float(v), 4)} for f, v in importances
        ],
    }
    (OUT_DIR / "insights.json").write_text(json.dumps(insights, indent=2))


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    raw, X_raw, X, y = load_and_prepare()
    print(f"Rows after cleaning: {len(X):,}  |  Features: {X.shape[1]}")

    X_train, X_test, y_train, y_test, scaler = split_and_scale(X, y)
    print(f"Train: {len(X_train):,}  |  Test: {len(X_test):,}\n")

    models = build_models()
    results = evaluate(models, X_train, X_test, y_train, y_test)

    header = f"{'Model':<22}{'Accuracy':>10}{'Precision':>11}{'Recall':>9}{'F1':>9}{'ROC-AUC':>10}"
    print(header)
    print("-" * len(header))
    for name, r in results.items():
        print(
            f"{name:<22}{r['accuracy']*100:>9.2f}%{r['precision']*100:>10.2f}%"
            f"{r['recall']*100:>8.2f}%{r['f1']*100:>8.2f}%{r['auc']*100:>9.2f}%"
        )

    metrics = {
        "selected_model": "Logistic Regression",
        "test_size": int(len(X_test)),
        "train_size": int(len(X_train)),
        "test_churn_count": int(y_test.sum()),
        "models": results,
    }
    (OUT_DIR / "metrics.json").write_text(json.dumps(metrics, indent=2))

    export_model(models["Logistic Regression"], scaler, X, X_raw, X_test, y_test)
    export_insights(raw, models["Gradient Boosting"], X)
    export_test_predictions(models["Logistic Regression"], X_test, y_test)
    export_sample_batch(X_test)
    print(
        "\nExported model.json, metrics.json, insights.json, lr_test_predictions.json "
        f"and sample_batch.csv to {OUT_DIR}"
    )


if __name__ == "__main__":
    main()
