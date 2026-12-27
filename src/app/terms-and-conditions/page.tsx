import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  FileText,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  Phone,
  BookOpen,
  Mail,
  Award,
  Lock,
  Sparkles,
  HelpCircle,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";
import { SITE_URL, CONTACT_EMAIL, CONTACT_PHONE } from "@/data/config";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description:
    "Official Terms and Conditions for EdgeIIT. Student enrollment, non-refundable fee policy, CBT mock tests, IITian mentorship guidelines, and platform terms.",
  alternates: {
    canonical: `${SITE_URL}/terms-and-conditions`,
  },
  openGraph: {
    title: "Terms and Conditions | EdgeIIT",
    description:
      "Official Terms and Conditions for EdgeIIT. Student enrollment, non-refundable fee policy, CBT mock tests, IITian mentorship guidelines, and platform terms.",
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
              <FileText className="w-3.5 h-3.5 text-[#315C96]" />
              <span>Legal Terms &amp; Conditions</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-[#173F7A] tracking-tight">
              Terms &amp; Conditions
            </h1>
            <p className="text-xs sm:text-sm text-[#202124]/70">
              Effective Date: November 2026 &middot; Production Release
            </p>
            <div className="pt-2 text-xs sm:text-sm text-[#202124]/90 leading-relaxed border-t border-[#315C96]/15">
              Welcome to EdgeIIT (&ldquo;EdgeIIT&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;), accessible via{" "}
              <a href={SITE_URL} className="text-[#173F7A] font-semibold underline">
                https://edgeiit.in
              </a>
              . Please review these Terms and Conditions (&ldquo;Terms&rdquo;) carefully before browsing our platform, submitting an academic inquiry, scheduling a mentorship session, or purchasing an enrollment. By accessing or using EdgeIIT, or by affirmatively checking the acceptance box during checkout, you agree to be legally bound by these Terms.
            </div>
          </div>

          {/* Table of Contents / Quick Jump */}
          <div className="bg-[#FFFDF9] rounded-2xl p-5 sm:p-6 border border-[#315C96]/15 shadow-xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#173F7A] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#315C96]" />
              <span>Contents Overview</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs text-[#202124]/80">
              <a href="#section-1" className="hover:text-[#173F7A] hover:underline">1. Introduction &amp; Acceptance</a>
              <a href="#section-2" className="hover:text-[#173F7A] hover:underline">2. About EdgeIIT &amp; Scope</a>
              <a href="#section-3" className="hover:text-[#173F7A] hover:underline">3. Eligibility &amp; Minor Policy</a>
              <a href="#section-4" className="hover:text-[#173F7A] hover:underline">4. Enrollment &amp; Verification</a>
              <a href="#section-5" className="hover:text-[#173F7A] hover:underline">5. Fees &amp; Payment Processing</a>
              <a href="#section-6" className="hover:text-rose-700 font-bold hover:underline">6. Non-Refundable Fee Policy</a>
              <a href="#section-7" className="hover:text-[#173F7A] hover:underline">7. Exceptional Refund Cases</a>
              <a href="#section-8" className="hover:text-[#173F7A] hover:underline">8. Performance Merit Offers</a>
              <a href="#section-9" className="hover:text-[#173F7A] hover:underline">9. Course Validity &amp; Access</a>
              <a href="#section-10" className="hover:text-[#173F7A] hover:underline">10. Student Accounts &amp; Security</a>
              <a href="#section-11" className="hover:text-[#173F7A] hover:underline">11. Mock Tests &amp; Analytics</a>
              <a href="#section-12" className="hover:text-[#173F7A] hover:underline">12. IITian Mentorship Guidelines</a>
              <a href="#section-13" className="hover:text-[#173F7A] hover:underline">13. Intellectual Property</a>
              <a href="#section-14" className="hover:text-[#173F7A] hover:underline">14. Acceptable Use Policy</a>
              <a href="#section-15" className="hover:text-[#173F7A] hover:underline">15. Service Availability</a>
              <a href="#section-16" className="hover:text-[#173F7A] hover:underline">16. Third-Party Integrations</a>
              <a href="#section-17" className="hover:text-[#173F7A] hover:underline">17. Academic Disclaimer</a>
              <a href="#section-18" className="hover:text-[#173F7A] hover:underline">18. Limitation of Liability</a>
              <a href="#section-19" className="hover:text-[#173F7A] hover:underline">19. Changes to Terms</a>
              <a href="#section-20" className="hover:text-[#173F7A] hover:underline">20. Grievance Redressal</a>
              <a href="#section-21" className="hover:text-[#173F7A] hover:underline">21. Governing Law</a>
              <a href="#section-22" className="hover:text-[#173F7A] hover:underline">22. General Provisions</a>
            </div>
          </div>

          {/* Terms Content Body */}
          <div className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-10 border border-[#315C96]/20 shadow-xs space-y-8 text-xs sm:text-sm text-[#202124]/90 leading-relaxed">

            {/* 1. Introduction and Acceptance */}
            <section id="section-1" className="space-y-3 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">1.</span> Introduction and Acceptance
              </h2>
              <p>
                These Terms govern your access to and use of the EdgeIIT website, student portal, computer-based mock testing environment, question bank, chapter-wise visual mind maps, and academic mentorship services.
              </p>
              <p>
                These Terms apply to website visitors, prospective applicants, enrolled students, parents, legal guardians, and any other individuals accessing our digital platforms.
              </p>
              <p>
                <strong>Affirmative Acceptance:</strong> While general website browsing is governed by basic acceptable use rules, access to paid batch programs, mock examinations, and mentorship requires an explicit affirmative purchase acceptance (e.g., checking the dedicated terms confirmation box during checkout). Browsing the public website does not by itself impose paid course obligations.
              </p>
            </section>

            {/* 2. About EdgeIIT and Scope of Services */}
            <section id="section-2" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">2.</span> About EdgeIIT and Scope of Services
              </h2>
              <p>
                EdgeIIT is an independent digital educational platform designed to assist students preparing for national competitive engineering and medical entrance examinations, specifically the <strong>Joint Entrance Examination (JEE Main &amp; Advanced)</strong> and the <strong>National Eligibility cum Entrance Test (NEET UG)</strong>.
              </p>
              <div className="p-4 rounded-2xl bg-[#F8F4EE] border border-[#E5CBA9]/60 text-slate-800 space-y-1.5">
                <span className="font-bold text-xs uppercase tracking-wider text-[#173F7A] block">
                  Important Clarification on Institutional Independence
                </span>
                <p className="text-xs text-slate-700 leading-relaxed">
                  EdgeIIT is an entirely independent educational enterprise. EdgeIIT is <strong>not</strong> an official unit of, affiliated with, endorsed by, or operated by the Indian Institutes of Technology (IITs), the National Testing Agency (NTA), the Medical Counselling Committee (MCC), the Central Board of Secondary Education (CBSE), or any government ministry. Academic mentors associated with EdgeIIT are independent graduates or alumni from premier IITs who share their personal study frameworks and academic guidance.
                </p>
              </div>
              <p>
                The services delivered through EdgeIIT include:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/85">
                <li>10 Full-Syllabus Mock Tests with Rank &amp; Percentile Predictor (plus published batch AITS papers where applicable) replicating official examination interfaces, timer, and scoring patterns.</li>
                <li>Curated Question Bank containing questions with detailed rationales and solutions.</li>
                <li>Chapter-wise visual Mind Maps designed for rapid conceptual retention and revision.</li>
                <li>Personalized 1-on-1 IITian academic mentorship and counseling from verified IITians (advertised as 100+ hours every month across the cohort where applicable).</li>
                <li>Student Portal access featuring individualized performance analytics, chapter-level accuracy metrics, and time-allocation diagnostics.</li>
              </ul>
              <p className="text-xs text-[#202124]/75">
                Specific mock test schedules, syllabus milestones, and access validity periods depend on the exact batch purchased (e.g., Class 11, Class 12, or Dropper).
              </p>
            </section>

            {/* 3. Eligibility and Parent/Guardian Responsibility */}
            <section id="section-3" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">3.</span> Eligibility and Parent/Guardian Responsibility
              </h2>
              <p>
                EdgeIIT primarily serves students enrolled in secondary school (Class 11 and Class 12) and repeat aspirants, many of whom are under the age of eighteen (18) years (&ldquo;Minors&rdquo;).
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/85">
                <li><strong>Truthful Information:</strong> All users must provide authentic, accurate, and current contact details during inquiry, booking, or enrollment.</li>
                <li><strong>Parental Supervision:</strong> For students below 18 years of age, a parent or legal guardian must review and approve enrollment, course fee payment, and these Terms.</li>
                <li><strong>Verifiable Consent:</strong> By purchasing an enrollment for a minor, the parent/guardian confirms their consent to the student&apos;s use of the platform and accepts responsibility for compliance with these Terms.</li>
                <li><strong>Guardian Inquiries:</strong> Parents and legal guardians may contact EdgeIIT regarding their child&apos;s academic progress, account, or information, subject to identity verification.</li>
              </ul>
            </section>

            {/* 4. Program Information and Enrollment */}
            <section id="section-4" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">4.</span> Program Information and Enrollment
              </h2>
              <p>
                To maintain authenticated cohort tracking and exam security, enrollment in EdgeIIT courses is governed by structured stages:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/85">
                <li><strong>Inquiry / Booking vs. Enrolled Student:</strong> Submitting a website inquiry form or booking a free introductory counselling session does not constitute confirmed course enrollment. Enrollment is activated only upon confirmed payment authorization and server verification.</li>
                <li><strong>Credential Issuance:</strong> Upon verified payment, the student is issued a unique Student ID and credentials granting access to the authenticated Student Portal.</li>
                <li><strong>Access Activation:</strong> Course access and included benefits begin immediately upon credential generation and continue through the designated batch validity period.</li>
              </ul>
            </section>

            {/* 5. Fees, Pricing and Payment Processing */}
            <section id="section-5" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">5.</span> Fees, Pricing and Payment Processing
              </h2>
              <ul className="list-disc pl-5 space-y-2 text-[#202124]/85">
                <li><strong>Transparent Pricing:</strong> Program fees are published clearly on our batch cards and confirmed within the checkout modal prior to payment. The amount displayed at final checkout is the binding amount payable.</li>
                <li><strong>Taxes Included:</strong> Published course fees are inclusive of all applicable statutory taxes and digital access charges.</li>
                <li><strong>Authorized Gateway:</strong> Online payments are processed securely through our integrated payment partner, <strong>Razorpay Software Private Limited</strong>. Supported payment methods include UPI (Google Pay, PhonePe, Paytm, BHIM), Net Banking, Debit/Credit Cards, and RBI-approved digital wallets.</li>
                <li><strong>Strict Server-Side Validation:</strong> Payment confirmation requires automated cryptographic signature verification and server-side webhook validation. Manual payment screenshots or unverified client messages alone do not constitute confirmed enrollment.</li>
                <li><strong>No Storage of Banking Credentials:</strong> EdgeIIT never receives, stores, or processes complete debit/credit card numbers, CVVs, net banking credentials, or UPI PINs. All payment credential handling is performed independently by the PCI-DSS certified payment gateway.</li>
              </ul>
            </section>

            {/* 6. IMPORTANT — Non-Refundable Course Fees */}
            <section id="section-6" className="space-y-4 pt-6 border-t-2 border-[#173F7A]/30 scroll-mt-24">
              <div className="p-6 rounded-3xl bg-gradient-to-br from-[#FFFDF9] via-[#F8F4EE] to-[#F1E4D2]/60 border-2 border-[#173F7A]/30 shadow-md space-y-3">
                <div className="flex items-center gap-2 text-rose-700 font-bold text-xs uppercase tracking-wider">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>Important Commercial Policy Notice</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A]">
                  6. Course Fee and Refund Policy
                </h2>
                <div className="text-xs sm:text-sm text-slate-800 leading-relaxed space-y-2 pt-1 font-medium">
                  <p>
                    &ldquo;EdgeIIT programs are structured educational services that provide access to digital learning resources, mock assessments, academic support, and other batch-specific benefits. Once a course purchase has been successfully completed and the student&apos;s enrollment or access has been activated, the fee paid is non-refundable and non-transferable as a standard policy.
                  </p>
                  <p>
                    Students and parents are therefore encouraged to review the selected batch, course duration, eligibility, included services, and access conditions carefully before completing payment.
                  </p>
                  <p>
                    A change of mind, non-utilisation of available resources, failure to attend a mentorship session, personal scheduling difficulties, change in examination plans, or dissatisfaction arising solely from individual academic outcomes does not ordinarily create an entitlement to a refund.
                  </p>
                  <p>
                    This policy is subject to applicable consumer-protection laws and does not exclude any refund, remedy, or other right that cannot legally be excluded.&rdquo;
                  </p>
                </div>
              </div>
            </section>

            {/* 7. Statutory and Exceptional Refund Situations */}
            <section id="section-7" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">7.</span> Statutory and Exceptional Refund Situations
              </h2>
              <p>
                EdgeIIT does not make unlawful &ldquo;no refund under any circumstances&rdquo; claims. The standard non-refundable rule does not override:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/85">
                <li><strong>Duplicate Billing:</strong> Confirmed duplicate transactions where a user was billed more than once for the same batch on the same student record due to a payment gateway glitch. Verified excess charges are refunded back to the original payment source.</li>
                <li><strong>EdgeIIT Service Failure:</strong> Instances where payment was successfully debited but EdgeIIT was unable to provide course access due to a persistent server failure on our part, and the issue could not be resolved within a reasonable operational timeframe.</li>
                <li><strong>Mandatory Statutory Remedies:</strong> Remedies or refunds explicitly required by applicable Indian consumer protection regulations that cannot contractually be excluded.</li>
                <li><strong>Performance Promotional Commitments:</strong> Legitimate claims arising under separately advertised, active performance-based refund commitments described in Section 8.</li>
              </ul>
              <p className="text-xs text-[#202124]/75">
                All exceptional refund requests are reviewed based on authenticated payment gateway transaction logs, service records, and applicable legal standards.
              </p>
            </section>

            {/* 8. EdgeIIT Performance-Based Promotional Offers */}
            <section id="section-8" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">8.</span> EdgeIIT Performance-Based Promotional Offers
              </h2>
              <p>
                EdgeIIT has published specific conditional, performance-based refund commitments for designated eligible batches. The general non-refundable policy does not cancel or invalidate these explicit commitments:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="p-4 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs space-y-2">
                  <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wide text-[#173F7A]">
                    <Award className="w-4 h-4 text-[#E5CBA9]" />
                    <span>JEE Merit Commitment</span>
                  </div>
                  <div className="text-base font-bold text-[#173F7A]">
                    Score Above 97.00 Percentile
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    Eligible JEE batch students who score above 97.00 percentile in official JEE Main are entitled to a 100% course fee refund, plus complimentary JEE Advanced test series access and mentorship.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs space-y-2">
                  <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wide text-[#173F7A]">
                    <Award className="w-4 h-4 text-[#E5CBA9]" />
                    <span>NEET Merit Commitment</span>
                  </div>
                  <div className="text-base font-bold text-[#173F7A]">
                    AIR Under 50,000 in NEET UG
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    Eligible NEET batch students who secure an All-India Rank (AIR) strictly under 50,000 in official NEET UG are entitled to a 100% course fee refund upon verified documentation.
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#F8F4EE] border border-[#E5CBA9]/50 space-y-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-[#173F7A] block">
                  Mandatory Verification Conditions
                </span>
                <ol className="list-decimal pl-5 space-y-1 text-slate-700">
                  <li>The student must have attempted all six (6) scheduled CBT mock tests on the EdgeIIT testing engine prior to the official exam date.</li>
                  <li>The student must have attended scheduled 1:1 mentorship check-ins and adhered to assigned study roadmaps.</li>
                  <li>The student must submit their official NTA scorecard and admit card matching their registered EdgeIIT enrollment name within thirty (30) calendar days of official result declaration.</li>
                </ol>
                <p className="text-[11px] text-slate-500 pt-1">
                  * Performance offers are strictly merit-based promotional incentives for active participants and do not constitute an open, unconditional cancellation window.
                </p>
              </div>
            </section>

            {/* 9. Access Duration and Course Validity */}
            <section id="section-9" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">9.</span> Access Duration and Course Validity
              </h2>
              <p>
                Access to digital resources, mock assessments, and mentor sessions is granted for the specific validity period assigned to the purchased batch (e.g., Valid till April 2027 for Class 11 JEE, or through the completion of the target examination attempt).
              </p>
              <p>
                EdgeIIT does not offer perpetual or lifetime access. Upon expiration of the designated course validity period, portal access will automatically conclude unless an explicit extension is agreed upon in writing.
              </p>
            </section>

            {/* 10. Student Accounts and Security */}
            <section id="section-10" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">10.</span> Student Accounts and Security
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/85">
                <li><strong>Individual Non-Transferable License:</strong> Each Student ID and password is for the exclusive personal use of the registered student. Account pooling, credential sharing, group viewing, or resale is strictly prohibited.</li>
                <li><strong>Confidentiality:</strong> Students and guardians must keep login credentials secure. EdgeIIT implements salted cryptographic password hashing; our personnel cannot retrieve or view plaintext passwords.</li>
                <li><strong>Suspected Breach:</strong> If you suspect unauthorized access to your account, you must immediately notify our support desk at <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#173F7A] font-semibold underline">{CONTACT_EMAIL}</a>.</li>
                <li><strong>Proportionate Measures:</strong> In cases of verified credential sharing or account misuse, EdgeIIT reserves the right to suspend portal access or reset credentials to preserve cohort integrity.</li>
              </ul>
            </section>

            {/* 11. Mock Tests and Academic Resources */}
            <section id="section-11" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">11.</span> Mock Tests and Academic Resources
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/85">
                <li><strong>Diagnostic Intent:</strong> Mock tests simulate actual NTA examination conditions, timings, marking schemes (+4 / -1), and interface nuances to build exam temperament and time management.</li>
                <li><strong>Independent Attempts:</strong> Students must attempt assessments independently. Our testing engine incorporates window-focus tracking and integrity checks to ensure authentic evaluation.</li>
                <li><strong>Prohibition on Extraction:</strong> Copying, screenshotting, downloading, scraping, or redistributing questions, diagrams, solutions, or mind maps is strictly prohibited.</li>
                <li><strong>Indicative Analytics:</strong> Scorecards, accuracy breakdowns, and percentile predictions are analytical simulations designed to guide revision. They do not constitute official NTA results or guarantees of performance in the official entrance examinations.</li>
              </ul>
            </section>

            {/* 12. Mentorship and Academic Guidance */}
            <section id="section-12" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">12.</span> Mentorship and Academic Guidance
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-[#202124]/85">
                <li><strong>Cohort Guidance Metric:</strong> Published mentorship metrics (such as 100+ hours monthly) represent the collective guidance provided to enrolled batches through regular 1:1 strategy calls, personalized timetable planning, error log review, and asynchronous academic guidance.</li>
                <li><strong>Punctuality &amp; Rescheduling:</strong> Students must attend scheduled mentorship sessions promptly. Rescheduling requests should be submitted at least twenty-four (24) hours in advance via our booking portal or support helpline.</li>
                <li><strong>Professional Boundary:</strong> Mentorship focuses strictly on academic roadmaps, concept review, and study habit accountability. Mentors do not guarantee exam scores, college cutoffs, or admission placement.</li>
              </ul>
            </section>

            {/* 13. Intellectual Property Rights */}
            <section id="section-13" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">13.</span> Intellectual Property Rights
              </h2>
              <p>
                All proprietary content on EdgeIIT—including but not limited to the brand logo, trade dress, website layout, question papers, question bank items, visual mind maps, answer explanations, code, and interface designs—is the exclusive intellectual property of EdgeIIT and is protected under the Copyright Act, 1957, the Trade Marks Act, 1999, and applicable international intellectual property laws.
              </p>
              <p>
                Enrolled students receive a limited, revocable, personal, non-exclusive, non-transferable license to access study materials solely for their own non-commercial exam preparation during the active course validity.
              </p>
              <p className="text-xs text-rose-800 font-medium">
                Strictly Prohibited: Uploading materials to social media platforms, Telegram channels, YouTube, course-sharing drives, or commercial tutoring portals, as well as decompiling, scraping, or creating derivative works. Violators will face immediate termination of access and civil or criminal legal remedies.
              </p>
            </section>

            {/* 14. Acceptable Use and Platform Integrity */}
            <section id="section-14" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">14.</span> Acceptable Use and Platform Integrity
              </h2>
              <p>
                Users agree not to engage in prohibited activities, including:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-[#202124]/85">
                <li>Attempting to bypass authentication or access restricted administrative or student modules.</li>
                <li>Deploying automated crawlers, bots, or scrapers against any portion of the website.</li>
                <li>Introducing viruses, malicious scripts, or conducting denial-of-service attempts.</li>
                <li>Engaging in abusive, defamatory, or harassing conduct toward mentors, staff, or fellow students.</li>
                <li>Manipulating payment parameters, referral coupons, or registration tokens.</li>
              </ul>
              <p className="text-xs text-[#202124]/75">
                Any suspension or termination for platform misuse will be proportionate, documented, and handled fairly in accordance with applicable Indian laws.
              </p>
            </section>

            {/* 15. Service Availability and Technical Support */}
            <section id="section-15" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">15.</span> Service Availability and Technical Support
              </h2>
              <p>
                We strive for high system reliability and platform uptime. However, services may occasionally experience temporary interruptions due to scheduled infrastructure maintenance, telecommunications outages, or security updates.
              </p>
              <p>
                In the event of an unexpected platform outage during an active mock test window, EdgeIIT will make reasonable efforts to reschedule the test window or allow affected students to re-attempt the assessment without penalty.
              </p>
            </section>

            {/* 16. Third-Party Integrations and External Links */}
            <section id="section-16" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">16.</span> Third-Party Integrations and External Links
              </h2>
              <p>
                EdgeIIT integrates with trusted third-party service providers to deliver seamless educational services:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-[#202124]/85">
                <li><strong>Razorpay:</strong> Secure payment gateway processing.</li>
                <li><strong>Supabase:</strong> Cloud database, authentication services, and asset storage.</li>
                <li><strong>Vercel:</strong> Global cloud hosting and edge content delivery network.</li>
                <li><strong>Calendly:</strong> Introductory mentorship and counselling appointment scheduling.</li>
              </ul>
              <p className="text-xs text-[#202124]/75">
                While we vet our infrastructure partners carefully, external services are governed by their respective independent terms and privacy statements. EdgeIIT is not liable for independent network interruptions caused by external platforms beyond our reasonable operational control.
              </p>
            </section>

            {/* 17. Academic Outcome Disclaimer */}
            <section id="section-17" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">17.</span> Academic Outcome Disclaimer
              </h2>
              <div className="p-4 rounded-2xl bg-[#F8F4EE] border border-[#315C96]/20 space-y-2">
                <div className="flex items-center gap-2 text-[#173F7A] font-bold text-xs uppercase tracking-wide">
                  <ShieldCheck className="w-4 h-4 text-[#315C96]" />
                  <span>Transparent Educational Notice</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  JEE and NEET are intensely competitive national examinations with evolving question difficulty, fluctuating percentile cutoffs, and immense candidate volume. While EdgeIIT provides experienced mentorship, precise CBT mock tests, and structured revision mind maps, actual examination results fundamentally depend on individual student dedication, cognitive retention, health, and exam-day performance. EdgeIIT makes no representation or guarantee that enrollment will ensure admission into any specific IIT, NIT, AIIMS, or government medical college.
                </p>
              </div>
            </section>

            {/* 18. Limitation of Liability */}
            <section id="section-18" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">18.</span> Limitation of Liability
              </h2>
              <p>
                To the maximum extent permitted under applicable Indian law, EdgeIIT, its founders, mentors, and operational team shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or loss of profits, data, or academic opportunities resulting from the use or inability to use our services.
              </p>
              <p>
                In any circumstance, EdgeIIT&apos;s aggregate liability for verified direct damages shall strictly be limited to the total course fee amount actually paid by the student for the specific enrolled batch. Nothing in these Terms shall limit or exclude any liability that cannot legally be limited under the Consumer Protection Act, 2019.
              </p>
            </section>

            {/* 19. Modifications to Services and Terms */}
            <section id="section-19" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">19.</span> Modifications to Services and Terms
              </h2>
              <p>
                EdgeIIT may periodically update platform features, testing schedules, or these Terms to reflect curriculum revisions, technical enhancements, or statutory legal requirements.
              </p>
              <p>
                Substantial updates will be accompanied by an updated &ldquo;Effective Date&rdquo; on this page. We will not unilaterally or retrospectively reduce confirmed contractual entitlements for active paid enrollments without reasonable advance communication.
              </p>
            </section>

            {/* 20. Grievance Redressal and Contact Details */}
            <section id="section-20" className="space-y-4 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">20.</span> Grievance Redressal and Consumer Protection Disclosures
              </h2>
              <p>
                In accordance with the <strong>Consumer Protection (E-Commerce) Rules, 2020</strong>, EdgeIIT maintains a structured, traceable grievance redressal mechanism for prompt resolution of student and parent concerns:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                <div className="p-4 rounded-2xl bg-[#F8F4EE] border border-[#315C96]/30 flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-white text-[#173F7A] shadow-xs">
                    <Phone className="w-5 h-5 text-[#315C96]" />
                  </div>
                  <div>
                    <span className="text-xs text-[#202124]/70 font-medium block">Admissions &amp; Student Help Desk</span>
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
                    <span className="text-xs text-[#202124]/70 font-medium block">Official Grievance Desk Email</span>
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
                  Statutory Grievance Redressal Timelines
                </span>
                <ul className="list-disc pl-5 space-y-1 text-slate-700">
                  <li><strong>Acknowledgement:</strong> Every grievance submitted via email to <code className="text-[#173F7A] font-bold">{CONTACT_EMAIL}</code> with subject line &ldquo;Grievance Redressal — [Order ID / Student ID]&rdquo; is acknowledged within <strong>48 hours</strong> with a unique tracking reference.</li>
                  <li><strong>Resolution:</strong> The grievance will be investigated and redressed within <strong>30 days</strong> (one month) from the date of receipt.</li>
                  <li><strong>Operating Entity:</strong> The official platform operator details, designated grievance officer contact, and correspondence records are maintained by the executive management of EdgeIIT.</li>
                </ul>
              </div>
            </section>

            {/* 21. Governing Law and Dispute Resolution */}
            <section id="section-21" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">21.</span> Governing Law and Dispute Resolution
              </h2>
              <p>
                These Terms and any contractual disputes arising out of or related to your use of EdgeIIT shall be governed by and construed in accordance with the <strong>laws of the Republic of India</strong>.
              </p>
              <p>
                In the event of any disagreement, the parties agree to first attempt resolution through good-faith mutual consultation. If unresolved, disputes shall be subject to the jurisdiction of competent courts in India, without depriving consumers of their statutory remedies before consumer dispute redressal commissions under the Consumer Protection Act, 2019.
              </p>
            </section>

            {/* 22. General Provisions and Severability */}
            <section id="section-22" className="space-y-3 pt-6 border-t border-[#315C96]/15 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] flex items-center gap-2">
                <span className="text-[#315C96]">22.</span> General Provisions and Severability
              </h2>
              <p>
                If any provision of these Terms is determined by a court of competent jurisdiction to be invalid, unlawful, or unenforceable, such provision shall be severed, and the remaining provisions shall continue in full force and effect.
              </p>
              <p>
                Failure by EdgeIIT to exercise or enforce any right or provision of these Terms shall not constitute a waiver of such right or provision. Provisions relating to intellectual property, limitation of liability, disclaimers, and dispute resolution shall survive course expiration or account closure.
              </p>
            </section>

          </div>

          {/* Navigation to Privacy Policy & Home */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
            <Link
              href="/privacy-policy"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 hover:border-[#173F7A] text-[#173F7A] font-semibold text-xs sm:text-sm transition-all shadow-xs"
            >
              <ShieldCheck className="w-4 h-4 text-[#315C96]" />
              <span>Read EdgeIIT Privacy Policy</span>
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
            <Link href="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms-and-conditions" className="text-white font-semibold underline">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
