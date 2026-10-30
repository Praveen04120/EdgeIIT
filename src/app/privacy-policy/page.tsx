import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Shield, ArrowLeft, Lock, FileText, Phone, CheckCircle2, Mail } from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";
import { SITE_URL } from "@/data/config";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Official Privacy Policy of EdgeIIT (Edge IIT). Learn about student data protection, assessment privacy, account confidentiality, and information handling practices.",
  alternates: {
    canonical: `${SITE_URL}/privacy-policy`,
  },
  openGraph: {
    title: "Privacy Policy | EdgeIIT",
    description:
      "Official Privacy Policy of EdgeIIT (Edge IIT). Learn about student data protection, assessment privacy, account confidentiality, and information handling practices.",
    url: `${SITE_URL}/privacy-policy`,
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
      name: "Privacy Policy",
      item: `${SITE_URL}/privacy-policy`,
    },
  ],
};

export default function PrivacyPolicyPage() {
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
              <Shield className="w-3.5 h-3.5 text-[#315C96]" />
              <span>Legal & Data Protection</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-[#173F7A]">
              Privacy Policy
            </h1>
            <p className="text-xs sm:text-sm text-[#202124]/70">
              Last Updated: October 2026 &middot; Draft Version for Public Review
            </p>
            <div className="pt-2 text-xs sm:text-sm text-[#202124]/90 leading-relaxed border-t border-[#315C96]/15">
              EdgeIIT (&ldquo;EdgeIIT&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) is committed to protecting the privacy and personal data of students, parents, and visitors. This Privacy Policy describes how we collect, handle, store, and safeguard information when you use our website, program inquiry features, test series, and student portal.
            </div>
          </div>

          {/* Policy Sections */}
          <div className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-10 border border-[#315C96]/20 shadow-xs space-y-8 text-xs sm:text-sm text-[#202124]/90 leading-relaxed">
            
            {/* Section 1 */}
            <section className="space-y-3">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">1.</span> Information We Collect
              </h2>
              <p>
                In operating our educational platform and mentorship programs, we may collect the following categories of information:
              </p>
              <ul className="list-disc pl-5 space-y-2 text-[#202124]/80">
                <li>
                  <strong className="text-[#173F7A]">Student & Account Information:</strong> Student full name, enrolled target exam (JEE / NEET), grade level (Class 11, Class 12, or Dropper), assigned Student ID, and secure access credentials.
                </li>
                <li>
                  <strong className="text-[#173F7A]">Contact Details:</strong> Verified mobile phone number and optional communication notes provided during inquiries or program enrollment.
                </li>
                <li>
                  <strong className="text-[#173F7A]">Academic & Test Performance Data:</strong> Mock test submissions, time spent per question, chapter-level accuracy metrics, test completion logs, and assessment scores necessary to generate performance analytics and guide mentor sessions.
                </li>
                <li>
                  <strong className="text-[#173F7A]">Inquiry & Feedback Records:</strong> Records of questions submitted through our website inquiry forms or direct academic communications.
                </li>
                <li>
                  <strong className="text-[#173F7A]">Technical Device Data:</strong> Standard browser type, approximate device viewport, operating system, and IP address collected automatically for session security, fraud prevention, and performance diagnostics.
                </li>
              </ul>
            </section>

            {/* Section 2 */}
            <section className="space-y-3 pt-4 border-t border-[#315C96]/15">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">2.</span> How We Use Your Information
              </h2>
              <p>
                We process personal and academic information solely for legitimate educational, operational, and security purposes:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-xl bg-[#F1E4D2]/40 border border-[#315C96]/20">
                  <h4 className="font-bold text-[#173F7A] mb-1">Academic Guidance</h4>
                  <p className="text-xs text-[#202124]/80">Enabling IITian mentors to review chapter-wise strengths, weaknesses, and backlog prioritization.</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F1E4D2]/40 border border-[#315C96]/20">
                  <h4 className="font-bold text-[#173F7A] mb-1">Portal Authentication</h4>
                  <p className="text-xs text-[#202124]/80">Verifying student identity, issuing Student IDs, and securing access to mock tests and mind maps.</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F1E4D2]/40 border border-[#315C96]/20">
                  <h4 className="font-bold text-[#173F7A] mb-1">Inquiry Fulfillment</h4>
                  <p className="text-xs text-[#202124]/80">Responding to requests from students and parents regarding program details, schedules, and enrollment.</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F1E4D2]/40 border border-[#315C96]/20">
                  <h4 className="font-bold text-[#173F7A] mb-1">Service Integrity</h4>
                  <p className="text-xs text-[#202124]/80">Protecting against unauthorized test attempts, account sharing, and platform misuse.</p>
                </div>
              </div>
            </section>

            {/* Section 3 */}
            <section className="space-y-3 pt-4 border-t border-[#315C96]/15">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">3.</span> Data Protection and Security
              </h2>
              <p>
                We apply industry-standard technical and organizational security measures to protect student data against unauthorized access, alteration, disclosure, or destruction. Access to student performance records and account details is restricted strictly to authorized academic personnel and assigned mentors who require this information to conduct study sessions.
              </p>
              <p className="text-[#202124]/80">
                While we make every commercially reasonable effort to safeguard information, no electronic transmission or cloud storage system can be guaranteed to be 100% impenetrable. Students and parents are encouraged to keep their login credentials confidential.
              </p>
            </section>

            {/* Section 4 */}
            <section className="space-y-3 pt-4 border-t border-[#315C96]/15">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">4.</span> Information Sharing Policy
              </h2>
              <p>
                <strong className="text-[#173F7A]">EdgeIIT does not sell, rent, or trade student personal data to third-party marketers or advertisers under any circumstances.</strong>
              </p>
              <p>
                Information is only shared under the following limited conditions:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/80">
                <li>With infrastructure service providers (such as hosting and database vendors) under strict confidentiality agreements.</li>
                <li>When required by applicable legal statutes, court orders, or governmental directives.</li>
                <li>To protect the safety, security, and intellectual property rights of EdgeIIT and our community.</li>
              </ul>
            </section>

            {/* Section 5 */}
            <section className="space-y-3 pt-4 border-t border-[#315C96]/15">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">5.</span> Data Retention & Deletion Requests
              </h2>
              <p>
                We retain student records and test analytics for the duration of the student&apos;s active enrollment and for a reasonable archival period to support ongoing academic progress reviews.
              </p>
              <p className="text-[#202124]/80">
                Enrolled students or their authorized guardians may request access to, correction of, or deletion of their personal information by contacting our administrative team. Deletion requests will be fulfilled within reasonable operational timeframes, subject to any statutory retention requirements.
              </p>
            </section>

            {/* Section 6 */}
            <section className="space-y-3 pt-4 border-t border-[#315C96]/15">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">6.</span> Contacting Us About Privacy
              </h2>
              <p>
                If you have questions, concerns, or requests regarding this Privacy Policy or how your personal information is handled, please reach out to our team:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                <div className="p-4 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/30 flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-[#FFFDF9] text-[#173F7A] shadow-xs">
                    <Phone className="w-5 h-5 text-[#315C96]" />
                  </div>
                  <div>
                    <span className="text-xs text-[#202124]/70 font-medium block">Student & Privacy Help Desk</span>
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
                    <span className="text-xs text-[#202124]/70 font-medium block">Privacy & Data Inquiries Email</span>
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
            <Link href="/privacy-policy" className="text-white hover:underline">Privacy Policy</Link>
            <Link href="/terms-and-conditions" className="hover:text-white transition-colors">Terms & Conditions</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
