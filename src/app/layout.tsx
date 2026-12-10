import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: {
    default: "Customer Churn Prediction",
    template: "%s | Customer Churn Prediction",
  },
  description:
    "Predict telecom customer churn with Logistic Regression trained on the IBM Telco dataset. An ML case study by Moulik Johari, Department of Computer Engineering.",
  authors: [{ name: "Moulik Johari" }],
  keywords: ["customer churn", "machine learning", "logistic regression", "telco", "case study"],
};

export const viewport: Viewport = {
  themeColor: "#0F3D52",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col font-sans">
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
