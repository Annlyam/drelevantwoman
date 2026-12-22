import type { Metadata } from "next";
import "./fundraiser.css";

// Temporary fundraiser. Everything it needs lives in the `fundraiser` folders.
export const metadata: Metadata = {
  title: "Empower Women to Lead",
  description: "Join the movement empowering women's leadership, intelligence and independence.",
  alternates: { canonical: "/fundraiser" },
};

export default function FundraiserLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen">{children}</div>;
}
