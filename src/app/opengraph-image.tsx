import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { bestAccuracy, insights, MODEL_NAMES } from "@/lib/data";

// Generated once at build time (static export) and used for link previews.
export const dynamic = "force-static";
export const alt = "Customer Churn Prediction — ML case study with 80.45% accuracy";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BG = "#0F3D52";
const SURFACE = "#134A63";
const AMBER = "#F4A259";
const CORAL = "#E76F51";
const MINT = "#8FD3B6";
const INK = "#F3F7F9";
const INK_2 = "#C5D6DE";

const FONT_DIR = join(process.cwd(), "node_modules/@fontsource/inter/files");

export default async function Image() {
  const [regular, bold, extraBold] = await Promise.all(
    [400, 700, 800].map((w) => readFile(join(FONT_DIR, `inter-latin-${w}-normal.woff`))),
  );
  const accuracy = `${(bestAccuracy * 100).toFixed(2)}%`;
  const stats = [
    { value: insights.total_customers.toLocaleString("en-US"), label: "customers", color: INK },
    { value: `${insights.churn_rate.toFixed(1)}%`, label: "churn rate", color: CORAL },
    { value: String(MODEL_NAMES.length), label: "models compared", color: MINT },
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: BG,
          padding: "64px 72px",
          color: INK,
          fontFamily: "Inter",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 14,
              background: AMBER,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={BG} strokeWidth="2.6">
              <path d="M4 17l5-5 4 4 7-8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>
            <span>Churn</span>
            <span style={{ color: AMBER }}>Predict</span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 680 }}>
            <div style={{ fontSize: 24, color: AMBER, fontWeight: 700, letterSpacing: 2 }}>MACHINE LEARNING CASE STUDY</div>
            <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, marginTop: 14 }}>Customer Churn Prediction</div>
            <div style={{ fontSize: 28, color: INK_2, marginTop: 20, lineHeight: 1.35 }}>
              Logistic Regression on the IBM Telco dataset — predict who will leave, right in your browser.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: 330,
              height: 330,
              borderRadius: 165,
              border: `14px solid ${AMBER}`,
              background: SURFACE,
            }}
          >
            <div style={{ fontSize: 62, fontWeight: 800, color: AMBER, letterSpacing: -1 }}>{accuracy}</div>
            <div style={{ fontSize: 26, color: INK_2 }}>accuracy</div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 48 }}>
            {stats.map((s) => (
              <div key={s.label} style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ fontSize: 44, fontWeight: 800, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: 22, color: INK_2 }}>{s.label}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", fontSize: 22, color: INK_2 }}>
            <div style={{ color: INK, fontWeight: 700 }}>Moulik Johari</div>
            <div>Department of Computer Engineering</div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Inter", data: regular, weight: 400, style: "normal" },
        { name: "Inter", data: bold, weight: 700, style: "normal" },
        { name: "Inter", data: extraBold, weight: 800, style: "normal" },
      ],
    },
  );
}
