import type { ReactNode } from "react";

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-8 sm:mb-10">
      <p className="text-sm font-semibold uppercase tracking-wider text-amber">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
      {children && <div className="mt-3 max-w-3xl text-base leading-relaxed text-ink-2">{children}</div>}
    </header>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-surface p-5 sm:p-6 ${className}`}>{children}</div>;
}

export type TableData = { headers: string[]; rows: (string | number)[][] };

/** A chart panel: title, the chart, a one-line takeaway and an optional data-table view. */
export function ChartCard({
  title,
  takeaway,
  table,
  children,
  className = "",
}: {
  title: string;
  takeaway?: ReactNode;
  table?: TableData;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={`flex flex-col ${className}`}>
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <div className="mt-4 flex-1">{children}</div>
      {takeaway && (
        <p className="mt-4 border-l-2 border-amber pl-3 text-sm leading-relaxed text-ink-2">{takeaway}</p>
      )}
      {table && (
        <details className="mt-3 text-sm text-ink-3">
          <summary className="cursor-pointer select-none hover:text-ink-2">Show data table</summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-line text-ink-2">
                  {table.headers.map((h) => (
                    <th key={h} className="py-1.5 pr-4 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={i} className="border-b border-line/50">
                    {r.map((c, j) => (
                      <td key={j} className="py-1.5 pr-4 tabular-nums">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </Card>
  );
}
