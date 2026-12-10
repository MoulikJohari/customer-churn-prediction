import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-bg">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-ink-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <span className="text-ink-2">Customer Churn Prediction</span> · ML case study by{" "}
          <span className="text-ink-2">Moulik Johari</span> (Roll No. 14), Department of Computer Engineering
        </p>
        <p>
          Data:{" "}
          <Link
            href="https://github.com/IBM/telco-customer-churn-on-icp4d"
            className="underline decoration-line underline-offset-4 hover:text-amber"
            target="_blank"
            rel="noreferrer"
          >
            IBM Telco Customer Churn
          </Link>
        </p>
      </div>
    </footer>
  );
}
