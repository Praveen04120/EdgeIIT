import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Compass,
  Target,
  Layers,
  BarChart3,
  CheckCircle2,
  Calendar,
  ArrowRight,
  BookOpen,
  ArrowLeft,
  Sparkles,
  HelpCircle,
} from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";
import Footer from "@/components/Footer";
import { BOOKING_URL, CONTACT_EMAIL, CONTACT_PHONE, SITE_URL } from "@/data/config";

export const metadata: Metadata = {
  title: "JEE Preparation — Crack JEE Main & Advanced with IITian Mentorship",
  description:
    "Prepare for JEE Main and JEE Advanced with EdgeIIT. 1-on-1 mentorship from IIT Delhi alumni, authentic NTA-pattern CBT mock test series, and chapter-wise mind maps.",
  alternates: {
    canonical: `${SITE_URL}/jee-preparation`,
  },
  openGraph: {
    title: "JEE Preparation with IITian Mentors | EdgeIIT",
    description:
      "Structured JEE Main and Advanced preparation with 1-on-1 IITian mentorship, full-syllabus CBT mock tests, and visual mind maps. One-time enrollment fee of ₹999.",
    url: `${SITE_URL}/jee-preparation`,
    siteName: "EdgeIIT",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/hero-student.jpg`,
        width: 1200,
        height: 630,
        alt: "EdgeIIT JEE Preparation & IITian Mentorship",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "JEE Preparation with IITian Mentors | EdgeIIT",
    description:
      "Structured JEE Main and Advanced preparation with 1-on-1 IITian mentorship, full-syllabus CBT mock tests, and visual mind maps.",
    images: [`${SITE_URL}/images/hero-student.jpg`],
  },
};

const pageSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/jee-preparation/#webpage`,
      url: `${SITE_URL}/jee-preparation`,
      name: "JEE Preparation with IITian Mentorship | EdgeIIT",
      description:
        "Structured JEE Main and Advanced preparation with 1-on-1 IITian mentorship, authentic NTA-pattern mock tests, and chapter-wise visual mind maps.",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#organization` },
      inLanguage: "en-IN",
    },
    {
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
          name: "JEE Preparation",
          item: `${SITE_URL}/jee-preparation`,
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "How does EdgeIIT help students prepare for JEE Main and Advanced?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "EdgeIIT pairs every student with an IITian mentor (IIT Delhi alumni) who provides weekly study roadmaps, backlog-clearing plans, and exam strategy sessions. Students also get access to an authentic NTA-pattern CBT mock test series with instant scorecards, and chapter-wise visual mind maps.",
          },
        },
        {
          "@type": "Question",
          name: "Who are the mentors at EdgeIIT?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "All academic mentors at EdgeIIT are verified alumni or graduates from premier Indian Institutes of Technology, notably IIT Delhi. They have achieved top ranks in JEE Advanced and provide firsthand guidance on problem-solving speed, accuracy, and examination temperament.",
          },
        },
        {
          "@type": "Question",
          name: "What JEE batches are currently available on EdgeIIT?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "EdgeIIT offers three specialized JEE batches: Class 11 Foundation & Rigor Batch (optimized for 2028), Class 12 Boards & JEE Synergy Batch (optimized for 2027), and the Dropper Focused Revision Batch (optimized for 2027). All programs feature a one-time enrollment fee of ₹999 with access valid through April 2027.",
          },
        },
        {
          "@type": "Question",
          name: "How do students access the CBT mock test engine?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Upon enrollment, students receive a verified Student ID and secure login credentials to the EdgeIIT Student Portal, where full-length CBT mock tests matching the latest NTA JEE Main pattern can be attempted with an interactive question palette and automated evaluation.",
          },
        },
      ],
    },
  ],
};

export default function JeePreparationPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#202124] antialiased">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema) }}
      />

      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#315C96]/20 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link href="/" title="EdgeIIT Home" aria-label="EdgeIIT Home">
            <ScoreGradeLogo variant="header" />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#173F7A] hover:text-[#315C96]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white text-xs font-bold transition-all shadow-sm"
            >
              <Calendar className="w-3.5 h-3.5 text-[#E5CBA9]" />
              <span>Book Free Counselling</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-16 sm:py-24 bg-gradient-to-b from-[#E5CBA9]/60 via-[#F1E4D2]/70 to-[#FFFDF9] border-b border-[#315C96]/15">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#173F7A] animate-pulse" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#173F7A]">
              EDGEIIT JEE PREPARATION PLATFORM
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
            Crack JEE Main & Advanced with <br className="hidden sm:block" />
            <span className="text-[#315C96]">IITian Mentors in Your Corner</span>
          </h1>

          <p className="text-base sm:text-lg text-[#202124] max-w-3xl mx-auto leading-relaxed">
            EdgeIIT combines 100+ hours 1:1 mentorship from verified IITian mentors (including top IIT Kharagpur graduates) with 6 authentic NTA-pattern CBT mock tests, chapter-wise visual mind maps, and a 100% money-back guarantee (Score &gt;97%ile or 100% refund).
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/batches"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-sm shadow-md transition-all"
            >
              <span>Explore JEE Batches</span>
              <ArrowRight className="w-4 h-4 text-[#E5CBA9]" />
            </Link>
            <a
              href="/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
              download="EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FFFDF9] hover:bg-[#F1E4D2] text-[#173F7A] font-bold text-sm border border-[#315C96]/40 transition-all shadow-xs"
            >
              <Calendar className="w-4 h-4 text-[#315C96]" />
              <span>Download Weekly Schedule</span>
            </a>
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FFFDF9] hover:bg-[#F1E4D2] text-[#173F7A] font-bold text-sm border border-[#315C96]/40 transition-all"
            >
              <Calendar className="w-4 h-4 text-[#315C96]" />
              <span>Book 1-on-1 Counselling</span>
            </a>
          </div>
        </div>
      </section>

      {/* Main Content: 4 Core Pillars */}
      <section className="py-16 sm:py-20 bg-[#FFFDF9]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96]">
              METHODOLOGY
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A]">
              Why JEE Aspirants Succeed with EdgeIIT
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Conquering JEE requires more than generic video lectures; it demands personalized feedback, rigorous mock testing, and cognitive discipline.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            <div className="p-6 sm:p-8 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#173F7A]">
                100+ Hours with an IITian Every Month
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                Connect directly with verified mentors who graduated from premier IITs (including IIT Delhi). Your mentor audits your study schedule, helps prioritize backlogs, designs custom preparation milestones, and guides your exam strategy.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#173F7A]">
                NTA-Standard JEE CBT Mock Test Engine
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                Practice in an authentic CBT examination environment matching the exact JEE Main interface. 75 questions across Physics, Chemistry, and Mathematics with NTA marking scheme (+4 / -1) and anti-cheating window tracking.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#173F7A]">
                Chapter-Wise Visual Mind Maps
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                Retain high-density JEE chapters with curated visual mind maps. Connect complex reaction mechanisms in Organic Chemistry, electrodynamics formulas, and coordinate geometry theorems without revision fatigue.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#173F7A]">
                Estimated Percentile &amp; Rank Projections
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                Receive instant post-exam analytics featuring calibrated statistical percentile and overall All India Rank estimates derived from 5-year empirical JEE Main shift trends, subject breakdown, and step-by-step solutions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* JEE Batches Overview */}
      <section className="py-16 bg-[#F1E4D2]/30 border-y border-[#315C96]/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
              Choose Your JEE Batch
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              All batches include full IITian mentorship, CBT mock test series with percentile and rank predictions, and chapter-wise mind maps for a one-time enrollment fee of ₹999 (discounted from ₹1,499).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-[#315C96]/20 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#173F7A]/10 text-[#173F7A] text-xs font-bold uppercase tracking-wider inline-block">
                    Class 11 Aspirants
                  </span>
                  <span className="text-[10px] font-bold text-[#173F7A] bg-[#E5CBA9]/30 px-2 py-0.5 rounded-md">
                    Optimized for 2028
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#173F7A]">
                  Class 11 Foundation &amp; Rigor
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Build unbreakable fundamentals in Mechanics, Chemical Bonding, and Algebra with early exam-pattern habit formation.
                </p>
                <div className="pt-2">
                  <div className="text-2xl font-black text-[#173F7A]">
                    ₹999 <span className="text-xs font-normal text-slate-500 line-through">₹1,499</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    One-time enrollment · Expires: April 2027
                  </span>
                </div>
              </div>
              <Link
                href="/#jee-11"
                className="mt-6 w-full py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white text-xs font-bold text-center block transition-all"
              >
                Enroll in Class 11 Batch
              </Link>
            </div>

            <div className="p-6 rounded-3xl bg-[#FFFDF9] border-2 border-[#173F7A] shadow-md flex flex-col justify-between relative">
              <div className="absolute -top-3 right-6 px-3 py-0.5 rounded-full bg-[#173F7A] text-[#E5CBA9] text-[10px] font-black tracking-widest uppercase">
                POPULAR
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#173F7A]/10 text-[#173F7A] text-xs font-bold uppercase tracking-wider inline-block">
                    Class 12 Aspirants
                  </span>
                  <span className="text-[10px] font-bold text-[#173F7A] bg-[#E5CBA9]/30 px-2 py-0.5 rounded-md">
                    Optimized for 2027
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#173F7A]">
                  Class 12 Boards &amp; JEE Synergy
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Balance high-weightage CBSE/State Board preparation alongside rigorous JEE Main full-syllabus test practice.
                </p>
                <div className="pt-2">
                  <div className="text-2xl font-black text-[#173F7A]">
                    ₹999 <span className="text-xs font-normal text-slate-500 line-through">₹1,499</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    One-time enrollment · Expires: April 2027
                  </span>
                </div>
              </div>
              <Link
                href="/#jee-12"
                className="mt-6 w-full py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white text-xs font-bold text-center block transition-all"
              >
                Enroll in Class 12 Batch
              </Link>
            </div>

            <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-[#315C96]/20 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#173F7A]/10 text-[#173F7A] text-xs font-bold uppercase tracking-wider inline-block">
                    Dropper / Repeat
                  </span>
                  <span className="text-[10px] font-bold text-[#173F7A] bg-[#E5CBA9]/30 px-2 py-0.5 rounded-md">
                    Optimized for 2027
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#173F7A]">
                  Dropper Focused Revision
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Targeted backlog elimination, high-frequency full-length mock tests, and time-management strategy for your repeat attempt.
                </p>
                <div className="pt-2">
                  <div className="text-2xl font-black text-[#173F7A]">
                    ₹999 <span className="text-xs font-normal text-slate-500 line-through">₹1,499</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    One-time enrollment · Expires: April 2027
                  </span>
                </div>
              </div>
              <Link
                href="/#jee-dropper"
                className="mt-6 w-full py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white text-xs font-bold text-center block transition-all"
              >
                Enroll in Dropper Batch
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="py-16 sm:py-20 bg-[#FFFDF9]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <HelpCircle className="w-8 h-8 mx-auto text-[#173F7A]" />
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
              Frequently Asked Questions about EdgeIIT JEE
            </h2>
          </div>

          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20">
              <h3 className="text-sm sm:text-base font-bold text-[#173F7A] mb-2">
                How does 1-on-1 IITian mentorship work?
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                After enrolling, your assigned IITian mentor connects with you to assess your current syllabus completion, previous test scores, and daily study routine. You receive weekly personalized study plans, backlog prioritization, and direct guidance on mastering difficult concepts.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20">
              <h3 className="text-sm sm:text-base font-bold text-[#173F7A] mb-2">
                Is the mock test interface similar to NTA JEE Main?
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Yes. EdgeIIT provides an authentic Computer-Based Test (CBT) engine styled directly after the official NTA JEE Main interface, complete with a question palette (Answered, Not Answered, Marked for Review), subject tabs, countdown timer, negative-marking evaluation, and estimated percentile &amp; overall rank prediction.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20">
              <h3 className="text-sm sm:text-base font-bold text-[#173F7A] mb-2">
                What is the course fee structure and access period?
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                EdgeIIT programs feature a transparent, one-time enrollment fee of ₹999 (discounted from ₹1,499) with full access valid through April 2027. There are no recurring monthly subscription charges or hidden fees.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}

