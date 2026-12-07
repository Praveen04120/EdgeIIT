import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Referral Code Tracking Portal | EdgeIIT",
  description: "Track referral codes, registrations, student enrollments and referral performance.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function CouponLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-slate-50 text-slate-800">{children}</div>;
}
