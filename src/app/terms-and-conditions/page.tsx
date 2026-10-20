import React from "react";
import Link from "next/link";
import { FileText, ArrowLeft, ShieldCheck, AlertCircle, Phone, BookOpen } from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";

export const metadata = {
  title: "Terms and Conditions — ScoreGrade",
  description: "ScoreGrade Terms and Conditions for website use, student enrollment, test series, and mentorship services.",
};

export default function TermsAndConditionsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-800 antialiased">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 py-4">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link href="/" className="group flex items-center">
            <ScoreGradeLogo variant="header" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-score-royal-600 hover:text-score-royal-700 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 py-12 sm:py-16 md:py-20 bg-[#F8FAFD]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Header Title */}
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-xs mb-8 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-score-royal-700 text-xs font-bold uppercase tracking-wider">
              <FileText className="w-3.5 h-3.5" />
              <span>Platform Terms</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-score-navy-950">
              Terms & Conditions
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Last Updated: October 2026 &middot; Draft Version for Public Review
            </p>
            <div className="pt-2 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
              Welcome to ScoreGrade. Please read these Terms and Conditions (&ldquo;Terms&rdquo;) carefully before accessing our website, submitting an inquiry, enrolling in a batch program, or utilizing our test series and mentorship services. By using ScoreGrade, you agree to comply with and be bound by these Terms.
            </div>
          </div>

          {/* Terms Content Sections */}
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-xs space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
            
            {/* Section 1 */}
            <section className="space-y-3">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">1.</span> Platform Overview & Scope of Services
              </h2>
              <p>
                ScoreGrade provides educational resources, computer-based mock assessments, chapter-wise visual mind maps, and academic guidance from IITian mentors specifically tailored for students preparing for competitive entrance examinations (including JEE and NEET).
              </p>
              <p className="text-slate-600">
                All platform materials, test interfaces, and mentor sessions are designed to supplement independent study. ScoreGrade does not replace formal schooling or curriculum boards.
              </p>
            </section>

            {/* Section 2 */}
            <section className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">2.</span> Student Enrollment & Account Security
              </h2>
              <ul className="list-disc pl-5 space-y-2 text-slate-600">
                <li>
                  <strong className="text-slate-800">Credential Issuance:</strong> Student portal credentials (Student ID and password) are non-transferable and issued directly upon enrollment confirmation.
                </li>
                <li>
                  <strong className="text-slate-800">Account Confidentiality:</strong> Students and guardians are responsible for maintaining the confidentiality of their credentials. Sharing account access with third parties is strictly prohibited.
                </li>
                <li>
                  <strong className="text-slate-800">No Open Self-Registration:</strong> To maintain authenticated cohort management and disciplined testing integrity, ScoreGrade does not support open unverified public self-registration.
                </li>
              </ul>
            </section>

            {/* Section 3 */}
            <section className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">3.</span> Mock Tests & Educational Content
              </h2>
              <p>
                Mock assessments are scheduled to build authentic time management, accuracy, and examination temperament.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>Mock tests must be attempted independently under realistic test conditions to ensure authentic diagnostic value.</li>
                <li>ScoreGrade reserves the right to adjust test schedules, question formats, and chapter coverage to align with updated exam patterns.</li>
                <li>Assessment scores and analytics represent simulated performance feedback and are provided for diagnostic and strategic purposes only.</li>
              </ul>
            </section>

            {/* Section 4 */}
            <section className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">4.</span> No Guarantees of Admission or Rank
              </h2>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-950 space-y-2">
                <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wide text-amber-900">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Important Academic Disclaimer</span>
                </div>
                <p className="text-xs leading-relaxed text-amber-900">
                  ScoreGrade provides structured practice, analytical insights, and experienced mentorship. However, exam outcomes depend fundamentally on individual student effort, consistency, retention, and examination-day factors.
                </p>
                <p className="text-xs leading-relaxed text-amber-900 font-medium">
                  ScoreGrade does not make any guaranteed claims regarding exam scores, percentiles, all-India ranks, or college admissions.
                </p>
              </div>
            </section>

            {/* Section 5 */}
            <section className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">5.</span> Intellectual Property Rights
              </h2>
              <p>
                All content published or provided by ScoreGrade—including but not limited to mock test questions, answer rationales, chapter mind maps, visual diagrams, logos, user interfaces, branding, and written materials—is the proprietary intellectual property of ScoreGrade and is protected by copyright and intellectual property laws.
              </p>
              <p className="text-slate-600">
                Users are granted a limited, personal, non-exclusive, non-transferable license to access materials solely for their own preparation. Downloading, copying, redistributing, publishing, or selling ScoreGrade materials without prior written consent is strictly prohibited and grounds for immediate termination of access.
              </p>
            </section>

            {/* Section 6 */}
            <section className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">6.</span> Service Availability & Technical Support
              </h2>
              <p>
                While we strive for high service uptime and seamless portal operation, occasional technical maintenance, network outages, or updates may temporarily affect availability. ScoreGrade will make commercially reasonable efforts to restore services promptly and reschedule affected mock test windows where practical.
              </p>
            </section>

            {/* Section 7 */}
            <section className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">7.</span> Account Misuse & Suspension
              </h2>
              <p>
                ScoreGrade reserves the right to suspend or terminate portal access for any user found engaging in unauthorized activities, including attempting to reverse-engineer software, unauthorized extraction of question banks, harassment of mentors, or sharing credentials.
              </p>
            </section>

            {/* Section 8 */}
            <section className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">8.</span> Inquiries and Dispute Resolution
              </h2>
              <p>
                If you have questions, administrative inquiries, or concerns regarding these Terms or our programs, please contact our support desk:
              </p>
              <div className="p-4 rounded-2xl bg-score-ice-50 border border-score-ice-100 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white text-score-royal-600 shadow-xs">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-slate-500 font-medium block">Official Student & Admissions Help Desk</span>
                  <a
                    href="tel:+917836829289"
                    className="text-sm font-bold text-score-navy-950 hover:text-score-royal-600 transition-colors"
                  >
                    +91 78368 29289
                  </a>
                </div>
              </div>
            </section>

          </div>

          {/* Bottom Back Button */}
          <div className="text-center pt-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-score-navy-900 hover:bg-score-royal-700 text-white font-semibold text-xs sm:text-sm transition-colors shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to ScoreGrade Homepage</span>
            </Link>
          </div>

        </div>
      </main>

      {/* Simplified Footer */}
      <footer className="bg-score-navy-950 text-slate-400 py-6 border-t border-slate-800 text-center text-xs">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>&copy; {new Date().getFullYear()} ScoreGrade. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms-and-conditions" className="text-white hover:underline">Terms & Conditions</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
