import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Shield,
  ArrowLeft,
  Lock,
  FileText,
  Phone,
  CheckCircle2,
  Mail,
  ShieldCheck,
  Eye,
  KeyRound,
  Server,
  UserCheck,
  AlertCircle,
  BookOpen,
} from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";
import { SITE_URL, CONTACT_EMAIL, CONTACT_PHONE } from "@/data/config";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Official Privacy Policy of EdgeIIT. Learn how student data, academic test analytics, account information, and transactions are protected, stored, and processed.",
  alternates: {
    canonical: `${SITE_URL}/privacy-policy`,
  },
  openGraph: {
    title: "Privacy Policy | EdgeIIT",
    description:
      "Official Privacy Policy of EdgeIIT. Learn how student data, academic test analytics, account information, and transactions are protected, stored, and processed.",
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
            title="EdgeIIT — Official Website"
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
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

          {/* Header Banner */}
          <div className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-10 border border-[#315C96]/20 shadow-xs space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1E4D2] text-[#173F7A] text-xs font-bold uppercase tracking-wider">
              <Shield className="w-3.5 h-3.5 text-[#315C96]" />
              <span>Data Protection &amp; Confidentiality</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-[#173F7A] tracking-tight">
              Privacy Policy
            </h1>
            <p className="text-xs sm:text-sm text-[#202124]/70">
              Effective Date: November 2026 &middot; Production Release
            </p>
            <div className="pt-2 text-xs sm:text-sm text-[#202124]/90 leading-relaxed border-t border-[#315C96]/15">
              EdgeIIT (&ldquo;EdgeIIT&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) is an independent digital educational platform providing structured JEE and NEET preparation via{" "}
              <a href={SITE_URL} className="text-[#173F7A] font-semibold underline">
                https://edgeiit.in
              </a>
              . We are deeply committed to safeguarding the personal data, academic test records, and privacy of our students, parents, and website visitors. This Privacy Policy outlines with complete transparency how we collect, process, store, protect, and handle your information.
            </div>
          </div>

          {/* Table of Contents / Quick Jump */}
          <div className="bg-[#FFFDF9] rounded-2xl p-5 sm:p-6 border border-[#315C96]/15 shadow-xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#173F7A] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#315C96]" />
              <span>Privacy Sections</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs text-[#202124]/80">
              <a href="#privacy-1" className="hover:text-[#173F7A] hover:underline">1. Scope of Policy</a>
              <a href="#privacy-2" className="hover:text-[#173F7A] hover:underline">2. Information We Collect</a>
              <a href="#privacy-3" className="hover:text-[#173F7A] hover:underline">3. Collection Methods</a>
              <a href="#privacy-4" className="hover:text-[#173F7A] hover:underline">4. Purpose of Processing</a>
              <a href="#privacy-5" className="hover:text-[#173F7A] hover:underline">5. Payment Gateway Processing</a>
              <a href="#privacy-6" className="hover:text-emerald-700 font-bold hover:underline">6. Zero Sale of Data &amp; Sharing</a>
              <a href="#privacy-7" className="hover:text-[#173F7A] hover:underline">7. Mentorship Access Rules</a>
              <a href="#privacy-8" className="hover:text-[#173F7A] hover:underline">8. Children &amp; Minor Privacy</a>
              <a href="#privacy-9" className="hover:text-[#173F7A] hover:underline">9. Cookies &amp; Local Storage</a>
              <a href="#privacy-10" className="hover:text-[#173F7A] hover:underline">10. Data Retention &amp; Deletion</a>
              <a href="#privacy-11" className="hover:text-[#173F7A] hover:underline">11. Security Safeguards</a>
              <a href="#privacy-12" className="hover:text-[#173F7A] hover:underline">12. Breach Incident Response</a>
              <a href="#privacy-13" className="hover:text-[#173F7A] hover:underline">13. User Rights &amp; Access</a>
              <a href="#privacy-14" className="hover:text-[#173F7A] hover:underline">14. External Service Links</a>
              <a href="#privacy-15" className="hover:text-[#173F7A] hover:underline">15. Cloud Infrastructure</a>
              <a href="#privacy-16" className="hover:text-[#173F7A] hover:underline">16. Policy Updates</a>
              <a href="#privacy-17" className="hover:text-[#173F7A] hover:underline">17. Grievance Redressal Desk</a>
            </div>
          </div>

          {/* Privacy Content Body */}
          <div className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-10 border border-[#315C96]/20 shadow-xs space-y-8 text-xs sm:text-sm text-[#202124]/90 leading-relaxed">

            {/* 1. Introduction and Scope */}
            <section id="privacy-1" className="space-y-3 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">1.</span> Introduction and Scope
              </h2>
              <p>
                This Privacy Policy applies to all interactions with EdgeIIT, including website visitors, enrolled students, parents and guardians, prospective applicants submitting inquiries, and users scheduling free mentorship or counseling sessions.
              </p>
              <p>
                EdgeIIT operates in adherence to applicable Indian information technology and personal data protection principles, including the <strong>Information Technology Act, 2000</strong>, the <strong>Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011</strong>, and the principles of the <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong>.
              </p>
            </section>

            {/* 2. Personal Information Collected */}
            <section id="privacy-2" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">2.</span> Categories of Personal Information Collected
              </h2>
              <p>
                To provide authentic cohort tracking, computer-based mock tests, and mentor guidance, we collect only necessary and proportionate categories of information:
              </p>
              <ul className="list-disc pl-5 space-y-2 text-[#202124]/85">
                <li>
                  <strong>A. Student and Account Information:</strong> Student full name, primary mobile telephone number, optional email address, target examination stream (JEE Main &amp; Advanced or NEET UG), academic grade level (Class 11, Class 12, or Dropper), system-assigned unique Student ID, and cryptographically hashed login credentials.
                </li>
                <li>
                  <strong>B. Academic and Performance Analytics:</strong> Mock test submissions, answer choices, numerical responses, question-level time duration metrics, subject and chapter accuracy distributions, assessment scores, and mentor strategy notes recorded to track syllabus completion.
                </li>
                <li>
                  <strong>C. Inquiry and Counseling Information:</strong> Inquirer telephone number, candidate queries submitted via website forms, and scheduled mentorship calendar selections booked through our integrated scheduling tool.
                </li>
                <li>
                  <strong>D. Payment and Transaction Records:</strong> Order ID, payment transaction identifier, payment status (Paid, Pending, or Refunded), date/time of transaction, enrolled batch name, and coupon code applied.
                  <div className="p-3 my-1.5 rounded-xl bg-[#F8F4EE] border border-[#E5CBA9]/60 text-xs text-slate-800">
                    <strong>Payment Card Security Notice:</strong> EdgeIIT does <strong>not</strong> collect, view, process, or store complete debit/credit card numbers, expiry dates, CVVs, net banking passwords, or UPI PINs. All financial credential processing is performed exclusively by our PCI-DSS certified payment gateway, Razorpay.
                  </div>
                </li>
                <li>
                  <strong>E. Technical and Device Information:</strong> Internet Protocol (IP) address, browser family, device operating system, viewport dimensions, and session security timestamps collected automatically for authentication verification, abuse detection, and platform diagnostics.
                </li>
              </ul>
            </section>

            {/* 3. How Information Is Collected */}
            <section id="privacy-3" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">3.</span> How Information Is Collected
              </h2>
              <p>
                Information is collected through direct and automated operational channels:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-[#202124]/85">
                <li>Directly from you or your parent/guardian during program inquiries or batch checkout.</li>
                <li>During authenticated Student Portal registration when onboarding credentials are created.</li>
                <li>Automatically through the online examination engine as you navigate question papers, submit responses, and track test timers.</li>
                <li>Directly through verified server-to-server webhook notifications from Razorpay upon successful fee payment.</li>
                <li>Through appointment scheduling interactions conducted via Calendly.</li>
              </ul>
            </section>

            {/* 4. Purpose of Processing */}
            <section id="privacy-4" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">4.</span> Purpose of Processing Personal Data
              </h2>
              <p>
                We process your data strictly for legitimate educational, operational, and statutory purposes:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/20 shadow-xs space-y-1">
                  <span className="font-bold text-xs uppercase tracking-wider text-[#173F7A] block">
                    Educational Delivery
                  </span>
                  <p className="text-xs text-slate-700">
                    Enabling access to 10 Full-Syllabus Mock Tests with Rank &amp; Percentile Predictor (plus published batch AITS papers where applicable), chapter-wise mind maps, question bank solutions, and mentor check-ins.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/20 shadow-xs space-y-1">
                  <span className="font-bold text-xs uppercase tracking-wider text-[#173F7A] block">
                    Diagnostic Learning Analytics
                  </span>
                  <p className="text-xs text-slate-700">
                    Generating granular scorecards, accuracy percentages, and speed breakdowns to help mentors tailor personal study schedules.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/20 shadow-xs space-y-1">
                  <span className="font-bold text-xs uppercase tracking-wider text-[#173F7A] block">
                    Security &amp; Examination Integrity
                  </span>
                  <p className="text-xs text-slate-700">
                    Enforcing individual Student ID authentication, detecting credential sharing, and preventing automated scraping.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/20 shadow-xs space-y-1">
                  <span className="font-bold text-xs uppercase tracking-wider text-[#173F7A] block">
                    Statutory &amp; Financial Compliance
                  </span>
                  <p className="text-xs text-slate-700">
                    Verifying payment orders, maintaining transaction ledgers, issuing invoices, and addressing consumer grievances.
                  </p>
                </div>
              </div>
              <p className="text-xs text-[#202124]/75 pt-1">
                * Service Communications: Enrolled students receive critical operational messages (login credentials, test window alerts, and schedule confirmations). We do not send unsolicited commercial spam or share your contact info with third-party marketing brokers.
              </p>
            </section>

            {/* 5. Payment Gateway Processing */}
            <section id="privacy-5" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">5.</span> Payment Gateway Processing
              </h2>
              <p>
                Course fee transactions on EdgeIIT are processed via <strong>Razorpay Software Private Limited</strong> (&ldquo;Razorpay&rdquo;), a Reserve Bank of India (RBI) authorized payment aggregator certified under the Payment Card Industry Data Security Standard (PCI-DSS Level 1).
              </p>
              <ul className="list-disc pl-5 space-y-1 text-[#202124]/85">
                <li>When completing payment, your financial credentials are typed directly into Razorpay&apos;s encrypted modal window.</li>
                <li>Razorpay processes payments in accordance with its independent privacy policy and security protocols.</li>
                <li>EdgeIIT receives only cryptographic confirmation tokens, order references, and payment verification statuses necessary to activate student course enrollment.</li>
              </ul>
            </section>

            {/* 6. Sharing of Information */}
            <section id="privacy-6" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">6.</span> Information Sharing Policy: Zero Sale of Data
              </h2>
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Strict Data Monetization Prohibition</span>
                </div>
                <p className="text-xs leading-relaxed font-semibold">
                  EdgeIIT does not sell, rent, monetize, trade, or distribute student or parent personal data to external advertisers, coaching aggregators, or commercial marketing agencies under any circumstances.
                </p>
              </div>
              <p>
                Information is shared strictly on a need-to-know basis with vetted infrastructure vendors necessary to operate our digital platform:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/85">
                <li><strong>Cloud Infrastructure &amp; Hosting:</strong> Vercel Inc. (cloud serverless execution and edge network delivery).</li>
                <li><strong>Database &amp; Secure Storage:</strong> Supabase Inc. (managed PostgreSQL database with Row Level Security, scrypt password hashing, and storage for batch posters/images).</li>
                <li><strong>Payment Aggregator:</strong> Razorpay Software Private Limited (processing online fee transactions).</li>
                <li><strong>Counselling Scheduling:</strong> Calendly LLC (appointment scheduling for introductory academic guidance).</li>
                <li><strong>Legal &amp; Regulatory Authorities:</strong> We may disclose data when legally required by a valid subpoena, court order, or governmental directive under applicable Indian law, or to defend against fraud and platform attacks.</li>
              </ul>
            </section>

            {/* 7. Student Data and Mentorship Access */}
            <section id="privacy-7" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">7.</span> Student Data and Mentorship Access
              </h2>
              <p>
                Access to a student&apos;s academic performance records (mock test attempts, chapter-wise accuracy, time logs, and scorecard breakdowns) is restricted strictly to assigned IITian mentors and authorized academic administrators.
              </p>
              <p>
                Mentors access performance analytics exclusively for academic coaching purposes—such as identifying concept weak spots, designing personalized weekly study roadmaps, and reviewing time allocation during test simulations.
              </p>
            </section>

            {/* 8. Children and Parental/Guardian Consent */}
            <section id="privacy-8" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">8.</span> Children and Parental/Guardian Consent
              </h2>
              <p>
                Because EdgeIIT provides test preparation for school students (Classes 11 and 12), many of our enrolled students are minors under eighteen (18) years of age.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/85">
                <li><strong>Parental Involvement:</strong> We require that enrollment, financial fee payments, and terms acceptance be supervised and approved by a parent or legal guardian.</li>
                <li><strong>Protection Against Behavioral Tracking:</strong> In alignment with children&apos;s data protection principles under the DPDP Act, EdgeIIT does not track, profile, or conduct behavioral advertising targeted at minor students.</li>
                <li><strong>Parental Inquiries &amp; Deletion:</strong> Parents and legal guardians possess the right to inspect their child&apos;s registered profile, review academic analytics, or request correction or account deletion by writing to <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#173F7A] font-semibold underline">{CONTACT_EMAIL}</a> with proof of guardianship.</li>
              </ul>
            </section>

            {/* 9. Cookies and Local Storage Technologies */}
            <section id="privacy-9" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">9.</span> Cookies and Local Storage Technologies
              </h2>
              <p>
                EdgeIIT uses minimal, privacy-respecting first-party cookies and browser local storage technologies:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/85">
                <li><strong>Essential Authentication Cookies:</strong> Secure, HTTP-only session cookies (such as <code>student_session</code> and <code>admin_session</code>) utilized strictly to maintain authenticated login state, verify access tokens, and protect against cross-site request forgery.</li>
                <li><strong>Functional Local Storage:</strong> Storing active CBT test countdowns, answered question states, and temporary draft responses locally on the student&apos;s device to safeguard test progress in case of intermittent network drops.</li>
                <li><strong>No Advertising Pixels:</strong> We do not deploy third-party advertising tracking pixels (such as social media conversion trackers or invasive ad-tech beacons) across our platform.</li>
              </ul>
            </section>

            {/* 10. Data Retention and Deletion */}
            <section id="privacy-10" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">10.</span> Data Retention and Deletion
              </h2>
              <p>
                We retain personal information only for as long as reasonably necessary to fulfill the educational, operational, and statutory legal purposes for which it was collected:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/85">
                <li><strong>Active Course Data:</strong> Student credentials, mock test scorecards, and mentorship notes are retained for the active duration of the purchased batch validity, plus an academic archival period (up to two years post-exam cycle) to support repeat attempt consultations where relevant.</li>
                <li><strong>Financial &amp; Invoicing Records:</strong> Order references, payment amounts, and transaction logs are retained for the mandatory statutory period (up to 8 years) required by Indian income tax, GST, and corporate accounting laws.</li>
                <li><strong>Deletion Fulfillment:</strong> When an account deletion request is verified, EdgeIIT securely purges or anonymizes active portal credentials and test responses, preserving only legally mandated financial transaction logs.</li>
              </ul>
            </section>

            {/* 11. Security Safeguards */}
            <section id="privacy-11" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">11.</span> Technical and Organizational Security Safeguards
              </h2>
              <p>
                We implement robust security controls designed to protect personal and academic information from unauthorized access, accidental alteration, or disclosure:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/85">
                <li><strong>Transport Layer Security:</strong> All digital communications between your device and EdgeIIT servers are encrypted in transit using standard TLS/HTTPS cryptographic protocols.</li>
                <li><strong>Cryptographic Password Hashing:</strong> Student and administrator passwords are secured using salted, compute-intensive cryptographic hashing (scrypt / PBKDF2). Plaintext passwords are never recorded in database tables.</li>
                <li><strong>Database Isolation:</strong> PostgreSQL Row Level Security (RLS) policies enforce strict tenant isolation, ensuring students can view only their own test submissions and scores.</li>
                <li><strong>Role-Based Administrative Access:</strong> Administrative functions are restricted through cryptographic HMAC session signing, isolating restricted Test Manager duties from student personal records.</li>
              </ul>
              <p className="text-xs text-[#202124]/75">
                While we apply commercially reasonable security procedures, no electronic storage or internet transmission can be guaranteed to be completely impenetrable. Users are urged to maintain confidentiality over their credentials.
              </p>
            </section>

            {/* 12. Data Breach and Incident Handling */}
            <section id="privacy-12" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">12.</span> Data Breach and Incident Handling
              </h2>
              <p>
                In the event of a verified security incident affecting student personal data, EdgeIIT maintains an incident response protocol to promptly investigate, contain, and mitigate the issue.
              </p>
              <p>
                Where required by applicable cybersecurity directives (such as the CERT-In directions under Section 70B of the Information Technology Act, 2000), EdgeIIT will notify relevant statutory authorities and affected users without undue delay, outlining the nature of the event and recommended remedial steps.
              </p>
            </section>

            {/* 13. User Rights and Privacy Requests */}
            <section id="privacy-13" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">13.</span> User Rights and Privacy Requests
              </h2>
              <p>
                Subject to applicable statutory requirements and identity verification, students and their authorized parents/guardians possess the following rights:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/85">
                <li><strong>Right of Access:</strong> Request a summary of the personal and academic data held by EdgeIIT in connection with your account.</li>
                <li><strong>Right of Correction:</strong> Request updates to inaccurate, incomplete, or outdated contact details.</li>
                <li><strong>Right of Erasure:</strong> Request the deletion or anonymization of your student account data, subject to mandatory accounting retention rules.</li>
                <li><strong>Right to Withdraw Consent:</strong> Withdraw consent for non-essential communications at any time.</li>
              </ul>
              <p className="text-xs text-[#202124]/75">
                To exercise any of these rights, contact our privacy desk at <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#173F7A] font-semibold underline">{CONTACT_EMAIL}</a> with your registered Student ID and mobile number.
              </p>
            </section>

            {/* 14. Third-Party Links and External Services */}
            <section id="privacy-14" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">14.</span> Third-Party Links and External Services
              </h2>
              <p>
                Our website may contain links to external web resources—such as official National Testing Agency (NTA) notification portals, Calendly booking pages, or Razorpay checkout gateways.
              </p>
              <p>
                EdgeIIT does not govern and is not responsible for the independent privacy practices, cookies, or content of third-party platforms. We encourage users to review the privacy notices of external websites upon departure.
              </p>
            </section>

            {/* 15. Cross-Border Processing and Cloud Infrastructure */}
            <section id="privacy-15" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">15.</span> Cross-Border Processing and Cloud Infrastructure
              </h2>
              <p>
                While EdgeIIT primarily serves students located within the Republic of India, our cloud hosting and database systems (Vercel and Supabase) operate across globally distributed, enterprise-grade cloud data centers adhering to international security standards (such as ISO 27001 and SOC 2).
              </p>
              <p>
                By using our digital platform, you acknowledge that technical telemetry and encrypted data may be processed through these secure cloud environments in compliance with applicable cross-border data transfer safeguards.
              </p>
            </section>

            {/* 16. Updates to this Privacy Policy */}
            <section id="privacy-16" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">16.</span> Updates to this Privacy Policy
              </h2>
              <p>
                We may modify or update this Privacy Policy from time to time to accommodate platform advancements, new testing features, or statutory legal developments.
              </p>
              <p>
                Any changes will be published directly on this page with an updated &ldquo;Effective Date&rdquo;. We recommend reviewing this document periodically to stay informed regarding our data protection measures.
              </p>
            </section>

            {/* 17. Contact and Privacy Grievances */}
            <section id="privacy-17" className="space-y-4 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">17.</span> Privacy Contact and Grievance Redressal Desk
              </h2>
              <p>
                If you have questions, feedback, or concerns regarding your privacy, personal information, or this Policy, please contact our dedicated Privacy Desk:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                <div className="p-4 rounded-2xl bg-[#F8F4EE] border border-[#315C96]/30 flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-white text-[#173F7A] shadow-xs">
                    <Phone className="w-5 h-5 text-[#315C96]" />
                  </div>
                  <div>
                    <span className="text-xs text-[#202124]/70 font-medium block">Privacy &amp; Student Help Desk</span>
                    <a
                      href="tel:+917836829289"
                      className="text-sm font-bold text-[#173F7A] hover:text-[#315C96] transition-colors"
                    >
                      {CONTACT_PHONE}
                    </a>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F8F4EE] border border-[#315C96]/30 flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-white text-[#173F7A] shadow-xs">
                    <Mail className="w-5 h-5 text-[#315C96]" />
                  </div>
                  <div>
                    <span className="text-xs text-[#202124]/70 font-medium block">Official Privacy Inquiries Email</span>
                    <a
                      href={`mailto:${CONTACT_EMAIL}`}
                      className="text-sm font-bold text-[#173F7A] hover:text-[#315C96] transition-colors"
                    >
                      {CONTACT_EMAIL}
                    </a>
                  </div>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/20 space-y-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-[#173F7A] block">
                  Statutory Redressal Standards
                </span>
                <ul className="list-disc pl-5 space-y-1 text-slate-700">
                  <li><strong>Acknowledgement:</strong> Privacy inquiries and grievances sent to <code className="text-[#173F7A] font-bold">{CONTACT_EMAIL}</code> with subject line &ldquo;Privacy Grievance — [Student ID / Phone]&rdquo; are acknowledged within <strong>48 hours</strong> with a traceable ticket reference.</li>
                  <li><strong>Resolution Window:</strong> Inquiries are reviewed and redressed within <strong>one (1) month</strong> (30 calendar days) from receipt, in accordance with applicable consumer protection and data protection rules.</li>
                  <li><strong>Operational Oversight:</strong> Official platform operator details, grievance officer appointments, and data protection management records are administered by the executive management of EdgeIIT.</li>
                </ul>
              </div>
            </section>

          </div>

          {/* Navigation to Terms & Home */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
            <Link
              href="/terms-and-conditions"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 hover:border-[#173F7A] text-[#173F7A] font-semibold text-xs sm:text-sm transition-all shadow-xs"
            >
              <FileText className="w-4 h-4 text-[#315C96]" />
              <span>Read Terms &amp; Conditions</span>
            </Link>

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

      {/* Footer */}
      <footer className="bg-[#0C1E38] text-slate-400 py-8 border-t border-[#315C96]/30 text-xs">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-6 text-center sm:text-left">
            <span>&copy; {new Date().getFullYear()} EdgeIIT. All rights reserved.</span>
            <span className="hidden sm:inline text-slate-600">|</span>
            <span>Independent JEE &amp; NEET Academic Preparation Platform</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/privacy-policy" className="text-white font-semibold underline">
              Privacy Policy
            </Link>
            <Link href="/terms-and-conditions" className="hover:text-white transition-colors">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
