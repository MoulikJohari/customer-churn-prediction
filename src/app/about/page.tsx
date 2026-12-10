import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "About",
  description: "Problem statement, methodology, tools, future scope and references for the customer churn case study.",
};

const STEPS = [
  { title: "Data collection", body: "IBM Telco Customer Churn dataset — 7,043 customers, 21 columns (demographics, services, account and billing)." },
  { title: "Data cleaning", body: "Converted TotalCharges to numeric and dropped the 11 blank rows (7,032 remain). Removed customerID; target = Churn (Yes → 1)." },
  { title: "Exploratory analysis", body: "Studied churn by contract, internet service, payment method and tenure to find the strongest patterns." },
  { title: "Feature engineering", body: "One-hot encoded categories with get_dummies(drop_first=True) → 30 features; standardised tenure, MonthlyCharges and TotalCharges." },
  { title: "Train / test split", body: "Stratified 80/20 split (5,625 train / 1,407 test) with random_state = 42; scaler fitted on train only." },
  { title: "Model training", body: "Logistic Regression (max_iter = 2000), Random Forest (200 trees) and Gradient Boosting." },
  { title: "Evaluation", body: "Accuracy, precision, recall, F1-score, ROC-AUC, confusion matrices and ROC curves on the test set." },
  { title: "Deployment", body: "Exported Logistic Regression weights to JSON; this website runs the prediction in the browser." },
];

const TOOLS = ["Python", "pandas", "NumPy", "scikit-learn", "Next.js", "TypeScript", "Tailwind CSS", "Recharts", "Vercel"];

const FUTURE = [
  "Handle class imbalance with SMOTE or class weights to raise recall.",
  "Tune hyper-parameters and try XGBoost / LightGBM.",
  "Explain individual predictions with SHAP values.",
  "Add customer-interaction data (support calls, complaints, usage trends).",
  "Connect to a live CRM to score customers automatically every month.",
];

const REFERENCES = [
  "A. K. Ahmad, A. Jafar and K. Aljoumaa, “Customer churn prediction in telecom using machine learning in big data platform,” Journal of Big Data, vol. 6, no. 28, 2019.",
  "I. Ullah, B. Raza, A. K. Malik, M. Imran, S. U. Islam and S. W. Kim, “A churn prediction model using random forest: Analysis of machine learning techniques for churn prediction and factor identification in telecom sector,” IEEE Access, vol. 7, pp. 60134–60149, 2019.",
  "P. Lalwani, M. K. Mishra, J. S. Chadha and P. Sethi, “Customer churn prediction system: A machine learning approach,” Computing, vol. 104, pp. 271–294, 2022.",
  "IBM, “Telco Customer Churn” dataset. github.com/IBM/telco-customer-churn-on-icp4d",
];

export default function AboutPage() {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="About the project" title="Customer Churn Prediction — ML case study" />

      <Card className="border-amber/50">
        <p className="text-sm uppercase tracking-wider text-ink-3">Prepared by</p>
        <p className="mt-1 text-2xl font-bold text-ink">Moulik Johari</p>
        <p className="mt-1 text-ink-2">Roll No. 14 · Department of Computer Engineering</p>
      </Card>

      <Card>
        <h2 className="text-xl font-semibold text-amber">Problem statement</h2>
        <p className="mt-3 leading-relaxed text-ink-2">
          Telecom companies lose a significant share of revenue when customers cancel their subscriptions. Acquiring a
          new customer costs several times more than retaining an existing one. The goal of this project is to build a
          machine-learning model that predicts whether a customer is likely to churn, using their demographics, the
          services they use and their account information — and to identify the main factors behind churn so the
          business can act on them early.
        </p>
      </Card>

      <section>
        <h2 className="mb-4 text-xl font-semibold text-amber">Methodology</h2>
        <ol className="grid gap-3 sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <Card className="h-full">
                <p className="flex items-center gap-3 font-semibold text-ink">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-amber text-sm text-bg">{i + 1}</span>
                  {s.title}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{s.body}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <h2 className="text-xl font-semibold text-amber">Tools used</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {TOOLS.map((t) => (
              <li key={t} className="rounded-full border border-line bg-surface-2 px-3 py-1 text-sm text-ink-2">
                {t}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="text-xl font-semibold text-amber">Future scope</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-2">
            {FUTURE.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <h2 className="text-xl font-semibold text-amber">References</h2>
        <ol className="mt-3 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-ink-2">
          {REFERENCES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
