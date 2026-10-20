import React from "react";
import Link from "next/link";
import { Shield, ArrowLeft, Lock, FileText, Phone, CheckCircle2 } from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";

export const metadata = {
  title: "Privacy Policy — ScoreGrade",
  description: "ScoreGrade Privacy Policy regarding student information, test data, and user privacy.",
};

export default function PrivacyPolicyPage() {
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
              <Shield className="w-3.5 h-3.5" />
              <span>Legal & Data Protection</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-score-navy-950">
              Privacy Policy
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Last Updated: October 2026 &middot; Draft Version for Public Review
            </p>
            <div className="pt-2 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
              ScoreGrade (&ldquo;ScoreGrade&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) is committed to protecting the privacy and personal data of students, parents, and visitors. This Privacy Policy describes how we collect, handle, store, and safeguard information when you use our website, program inquiry features, test series, and student portal.
            </div>
          </div>

          {/* Policy Sections */}
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-xs space-y-8 text-xs sm:text-sm text-slate-700 leading-relaxed">
            
            {/* Section 1 */}
            <section className="space-y-3">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">1.</span> Information We Collect
              </h2>
              <p>
                In operating our educational platform and mentorship programs, we may collect the following categories of information:
              </p>
              <ul className="list-disc pl-5 space-y-2 text-slate-600">
                <li>
                  <strong className="text-slate-800">Student & Account Information:</strong> Student full name, enrolled target exam (JEE / NEET), grade level (Class 11, Class 12, or Dropper), assigned Student ID, and secure access credentials.
                </li>
                <li>
                  <strong className="text-slate-800">Contact Details:</strong> Verified mobile phone number and optional communication notes provided during inquiries or program enrollment.
                </li>
                <li>
                  <strong className="text-slate-800">Academic & Test Performance Data:</strong> Mock test submissions, time spent per question, chapter-level accuracy metrics, test completion logs, and assessment scores necessary to generate performance analytics and guide mentor sessions.
                </li>
                <li>
                  <strong className="text-slate-800">Inquiry & Feedback Records:</strong> Records of questions submitted through our website inquiry forms or direct academic communications.
                </li>
                <li>
                  <strong className="text-slate-800">Technical Device Data:</strong> Standard browser type, approximate device viewport, operating system, and IP address collected automatically for session security, fraud prevention, and performance diagnostics.
                </li>
              </ul>
            </section>

            {/* Section 2 */}
            <section className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">2.</span> How We Use Your Information
              </h2>
              <p>
                We process personal and academic information solely for legitimate educational, operational, and security purposes:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <h4 className="font-bold text-score-navy-900 mb-1">Academic Guidance</h4>
                  <p className="text-xs text-slate-600">Enabling IITian mentors to review chapter-wise strengths, weaknesses, and backlog prioritization.</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <h4 className="font-bold text-score-navy-900 mb-1">Portal Authentication</h4>
                  <p className="text-xs text-slate-600">Verifying student identity, issuing Student IDs, and securing access to mock tests and mind maps.</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <h4 className="font-bold text-score-navy-900 mb-1">Inquiry Fulfillment</h4>
                  <p className="text-xs text-slate-600">Responding to requests from students and parents regarding program details, schedules, and enrollment.</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <h4 className="font-bold text-score-navy-900 mb-1">Service Integrity</h4>
                  <p className="text-xs text-slate-600">Protecting against unauthorized test attempts, account sharing, and platform misuse.</p>
                </div>
              </div>
            </section>

            {/* Section 3 */}
            <section className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">3.</span> Data Protection and Security
              </h2>
              <p>
                We apply industry-standard technical and organizational security measures to protect student data against unauthorized access, alteration, disclosure, or destruction. Access to student performance records and account details is restricted strictly to authorized academic personnel and assigned mentors who require this information to conduct study sessions.
              </p>
              <p className="text-slate-600">
                While we make every commercially reasonable effort to safeguard information, no electronic transmission or cloud storage system can be guaranteed to be 100% impenetrable. Students and parents are encouraged to keep their login credentials confidential.
              </p>
            </section>

            {/* Section 4 */}
            <section className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">4.</span> Information Sharing Policy
              </h2>
              <p>
                <strong className="text-slate-900">ScoreGrade does not sell, rent, or trade student personal data to third-party marketers or advertisers under any circumstances.</strong>
              </p>
              <p>
                Information is only shared under the following limited conditions:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>With infrastructure service providers (such as hosting and database vendors) under strict confidentiality agreements.</li>
                <li>When required by applicable legal statutes, court orders, or governmental directives.</li>
                <li>To protect the safety, security, and intellectual property rights of ScoreGrade and our community.</li>
              </ul>
            </section>

            {/* Section 5 */}
            <section className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">5.</span> Data Retention & Deletion Requests
              </h2>
              <p>
                We retain student records and test analytics for the duration of the student&apos;s active enrollment and for a reasonable archival period to support ongoing academic progress reviews.
              </p>
              <p className="text-slate-600">
                Enrolled students or their authorized guardians may request access to, correction of, or deletion of their personal information by contacting our administrative team. Deletion requests will be fulfilled within reasonable operational timeframes, subject to any statutory retention requirements.
              </p>
            </section>

            {/* Section 6 */}
            <section className="space-y-3 pt-4 border-t border-slate-100">
              <h2 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 flex items-center gap-2">
                <span className="text-score-royal-600">6.</span> Contacting Us About Privacy
              </h2>
              <p>
                If you have questions, concerns, or requests regarding this Privacy Policy or how your personal information is handled, please reach out to our team:
              </p>
              <div className="p-4 rounded-2xl bg-score-ice-50 border border-score-ice-100 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white text-score-royal-600 shadow-xs">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-slate-500 font-medium block">Official Student & Privacy Help Desk</span>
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
            <Link href="/privacy-policy" className="text-white hover:underline">Privacy Policy</Link>
            <Link href="/terms-and-conditions" className="hover:text-white transition-colors">Terms & Conditions</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
