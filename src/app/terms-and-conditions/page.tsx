import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { FileText, ArrowLeft, ShieldCheck, AlertCircle, Phone, BookOpen, Mail } from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";
import { SITE_URL } from "@/data/config";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description:
    "Official Terms and Conditions for EdgeIIT (Edge IIT). Student enrollment, test series access, mentorship guidelines, and platform terms.",
  alternates: {
    canonical: `${SITE_URL}/terms-and-conditions`,
  },
  openGraph: {
    title: "Terms and Conditions | EdgeIIT",
    description:
      "Official Terms and Conditions for EdgeIIT (Edge IIT). Student enrollment, test series access, mentorship guidelines, and platform terms.",
    url: `${SITE_URL}/terms-and-conditions`,
    siteName: "EdgeIIT",
    locale: "en_IN",
    type: "website",
  },
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: SITE_URL,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Terms and Conditions",
      item: `${SITE_URL}/terms-and-conditions`,
    },
  ],
};

export default function TermsAndConditionsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#202124] antialiased">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#315C96]/20 py-4">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link
            href="/"
            className="group flex items-center"
            title="EdgeIIT (Edge IIT) — Official Website"
            aria-label="EdgeIIT Home"
          >
            <ScoreGradeLogo variant="header" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#173F7A] hover:text-[#315C96] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 py-12 sm:py-16 md:py-20 bg-[#F1E4D2]/35">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Header Title */}
          <div className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-10 border border-[#315C96]/20 shadow-xs mb-8 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1E4D2] text-[#173F7A] text-xs font-bold uppercase tracking-wider">
              <FileText className="w-3.5 h-3.5 text-[#315C96]" />
              <span>Platform Terms</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-[#173F7A]">
              Terms & Conditions
            </h1>
            <p className="text-xs sm:text-sm text-[#202124]/70">
              Last Updated: October 2026 &middot; Draft Version for Public Review
            </p>
            <div className="pt-2 text-xs sm:text-sm text-[#202124]/90 leading-relaxed border-t border-[#315C96]/15">
              Welcome to EdgeIIT. Please read these Terms and Conditions (&ldquo;Terms&rdquo;) carefully before accessing our website, submitting an inquiry, enrolling in a batch program, or utilizing our test series and mentorship services. By using EdgeIIT, you agree to comply with and be bound by these Terms.
            </div>
          </div>

          {/* Terms Content Sections */}
          <div className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-10 border border-[#315C96]/20 shadow-xs space-y-8 text-xs sm:text-sm text-[#202124]/90 leading-relaxed">
            
            {/* Section 1 */}
            <section className="space-y-3">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">1.</span> Platform Overview & Scope of Services
              </h2>
              <p>
                EdgeIIT provides educational resources, computer-based mock assessments, chapter-wise visual mind maps, and academic guidance from IITian mentors specifically tailored for students preparing for competitive entrance examinations (including JEE and NEET).
              </p>
              <p className="text-[#202124]/80">
                All platform materials, test interfaces, and mentor sessions are designed to supplement independent study. EdgeIIT does not replace formal schooling or curriculum boards.
              </p>
            </section>

            {/* Section 2 */}
            <section className="space-y-3 pt-4 border-t border-[#315C96]/15">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">2.</span> Student Enrollment & Account Security
              </h2>
              <ul className="list-disc pl-5 space-y-2 text-[#202124]/80">
                <li>
                  <strong className="text-[#173F7A]">Credential Issuance:</strong> Student portal credentials (Student ID and password) are non-transferable and issued directly upon enrollment confirmation.
                </li>
                <li>
                  <strong className="text-[#173F7A]">Account Confidentiality:</strong> Students and guardians are responsible for maintaining the confidentiality of their credentials. Sharing account access with third parties is strictly prohibited.
                </li>
                <li>
                  <strong className="text-[#173F7A]">No Open Self-Registration:</strong> To maintain authenticated cohort management and disciplined testing integrity, EdgeIIT does not support open unverified public self-registration.
                </li>
              </ul>
            </section>

            {/* Section 3 */}
            <section className="space-y-3 pt-4 border-t border-[#315C96]/15">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">3.</span> Mock Tests & Educational Content
              </h2>
              <p>
                Mock assessments are scheduled to build authentic time management, accuracy, and examination temperament.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/80">
                <li>Mock tests must be attempted independently under realistic test conditions to ensure authentic diagnostic value.</li>
                <li>EdgeIIT reserves the right to adjust test schedules, question formats, and chapter coverage to align with updated exam patterns.</li>
                <li>Assessment scores and analytics represent simulated performance feedback and are provided for diagnostic and strategic purposes only.</li>
              </ul>
            </section>

            {/* Section 4 */}
            <section className="space-y-3 pt-4 border-t border-[#315C96]/15">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">4.</span> No Guarantees of Admission or Rank
              </h2>
              <div className="p-4 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/30 text-[#202124] space-y-2">
                <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wide text-[#173F7A]">
                  <AlertCircle className="w-4 h-4 text-[#315C96]" />
                  <span>Important Academic Disclaimer</span>
                </div>
                <p className="text-xs leading-relaxed text-[#202124]/90">
                  EdgeIIT provides structured practice, analytical insights, and experienced mentorship. However, exam outcomes depend fundamentally on individual student effort, consistency, retention, and examination-day factors.
                </p>
                <p className="text-xs leading-relaxed text-[#173F7A] font-semibold">
                  EdgeIIT does not make any guaranteed claims regarding exam scores, percentiles, all-India ranks, or college admissions.
                </p>
              </div>
            </section>

            {/* Section 5 */}
            <section className="space-y-3 pt-4 border-t border-[#315C96]/15">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">5.</span> Intellectual Property Rights
              </h2>
              <p>
                All content published or provided by EdgeIIT—including but not limited to mock test questions, answer rationales, chapter mind maps, visual diagrams, logos, user interfaces, branding, and written materials—is the proprietary intellectual property of EdgeIIT and is protected by copyright and intellectual property laws.
              </p>
              <p className="text-[#202124]/80">
                Users are granted a limited, personal, non-exclusive, non-transferable license to access materials solely for their own preparation. Downloading, copying, redistributing, publishing, or selling EdgeIIT materials without prior written consent is strictly prohibited and grounds for immediate termination of access.
              </p>
            </section>

            {/* Section 6 */}
            <section className="space-y-3 pt-4 border-t border-[#315C96]/15">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">6.</span> Service Availability & Technical Support
              </h2>
              <p>
                While we strive for high service uptime and seamless portal operation, occasional technical maintenance, network outages, or updates may temporarily affect availability. EdgeIIT will make commercially reasonable efforts to restore services promptly and reschedule affected mock test windows where practical.
              </p>
            </section>

            {/* Section 7 */}
            <section className="space-y-3 pt-4 border-t border-[#315C96]/15">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">7.</span> Account Misuse & Suspension
              </h2>
              <p>
                EdgeIIT reserves the right to suspend or terminate portal access for any user found engaging in unauthorized activities, including attempting to reverse-engineer software, unauthorized extraction of question banks, harassment of mentors, or sharing credentials.
              </p>
            </section>

            {/* Section 8 */}
            <section className="space-y-3 pt-4 border-t border-[#315C96]/15">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">8.</span> Inquiries and Dispute Resolution
              </h2>
              <p>
                If you have questions, administrative inquiries, or concerns regarding these Terms or our programs, please contact our support desk:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                <div className="p-4 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/30 flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-[#FFFDF9] text-[#173F7A] shadow-xs">
                    <Phone className="w-5 h-5 text-[#315C96]" />
                  </div>
                  <div>
                    <span className="text-xs text-[#202124]/70 font-medium block">Admissions & Student Help Desk</span>
                    <a
                      href="tel:+917836829289"
                      className="text-sm font-bold text-[#173F7A] hover:text-[#315C96] transition-colors"
                    >
                      +91 78368 29289
                    </a>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/30 flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-[#FFFDF9] text-[#173F7A] shadow-xs">
                    <Mail className="w-5 h-5 text-[#315C96]" />
                  </div>
                  <div>
                    <span className="text-xs text-[#202124]/70 font-medium block">Official Communications Email</span>
                    <a
                      href="mailto:contact@EdgeIIT.in"
                      className="text-sm font-bold text-[#173F7A] hover:text-[#315C96] transition-colors"
                    >
                      contact@EdgeIIT.in
                    </a>
                  </div>
                </div>
              </div>
            </section>

          </div>

          {/* Bottom Back Button */}
          <div className="text-center pt-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#173F7A] hover:bg-[#315C96] text-white font-semibold text-xs sm:text-sm transition-colors shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to EdgeIIT Homepage</span>
            </Link>
          </div>

        </div>
      </main>

      {/* Simplified Footer */}
      <footer className="bg-[#0C1E38] text-slate-400 py-6 border-t border-[#315C96]/30 text-center text-xs">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>&copy; {new Date().getFullYear()} EdgeIIT. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms-and-conditions" className="text-white hover:underline">Terms & Conditions</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
