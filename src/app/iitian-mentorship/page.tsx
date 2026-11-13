import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Compass,
  GraduationCap,
  Users,
  CheckCircle2,
  Calendar,
  ArrowRight,
  ArrowLeft,
  MessageSquare,
  HelpCircle,
} from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";
import Footer from "@/components/Footer";
import { BOOKING_URL, SITE_URL } from "@/data/config";

export const metadata: Metadata = {
  title: "1-on-1 IITian Mentorship — Guidance from IIT Delhi Alumni | EdgeIIT",
  description:
    "Get 1-on-1 personalized academic mentorship for JEE and NEET from IIT Delhi alumni. Clear backlogs, optimize study discipline, and build exam-day clarity.",
  alternates: {
    canonical: `${SITE_URL}/iitian-mentorship`,
  },
  openGraph: {
    title: "1-on-1 IITian Mentorship for JEE & NEET | EdgeIIT",
    description:
      "Direct personalized academic mentorship from IIT Delhi alumni. Weekly roadmaps, backlog elimination, and score improvement plans. One-time enrollment fee of ₹999.",
    url: `${SITE_URL}/iitian-mentorship`,
    siteName: "EdgeIIT",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/concept-discussion.jpg`,
        width: 1200,
        height: 630,
        alt: "EdgeIIT 1-on-1 IITian Mentorship",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "1-on-1 IITian Mentorship for JEE & NEET | EdgeIIT",
    description:
      "Direct personalized academic mentorship from IIT Delhi alumni. Weekly roadmaps, backlog elimination, and score improvement plans.",
    images: [`${SITE_URL}/images/concept-discussion.jpg`],
  },
};

const pageSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/iitian-mentorship/#webpage`,
      url: `${SITE_URL}/iitian-mentorship`,
      name: "IITian Mentorship | EdgeIIT",
      description:
        "Personalized academic mentorship from IIT Delhi alumni for JEE and NEET aspirants on EdgeIIT.",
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
          name: "IITian Mentorship",
          item: `${SITE_URL}/iitian-mentorship`,
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Who are the mentors at EdgeIIT?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "All academic mentors at EdgeIIT are verified alumni or graduates from top Indian Institutes of Technology, notably IIT Delhi. They have achieved top percentiles in JEE Advanced and offer firsthand guidance on study methodology, question practice, and exam strategy.",
          },
        },
        {
          "@type": "Question",
          name: "How does an IITian mentor help me during preparation?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Your mentor analyzes your weekly study hours, helps you clear pending backlogs without derailing your ongoing coaching syllabus, reviews mock test scorecards to diagnose accuracy issues, and provides emotional support to eliminate exam anxiety.",
          },
        },
        {
          "@type": "Question",
          name: "Can I book a counselling session before enrolling?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. EdgeIIT provides free 1-on-1 video counselling sessions with an IITian mentor via Calendly, allowing parents and students to discuss their current preparation status and get personalized study advice.",
          },
        },
      ],
    },
  ],
};

export default function IitianMentorshipPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#202124] antialiased">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema) }}
      />

      {/* Header */}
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
              className="px-4 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white text-xs font-bold transition-all shadow-sm"
            >
              Book Free Call
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative py-16 sm:py-24 bg-gradient-to-b from-[#E5CBA9]/60 via-[#F1E4D2]/70 to-[#FFFDF9] border-b border-[#315C96]/15">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#173F7A] animate-pulse" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#173F7A]">
              1-ON-1 IITIAN ACADEMIC MENTORSHIP
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
            Stop Studying in the Dark. <br className="hidden sm:block" />
            <span className="text-[#315C96]">Get an IITian Mentor in Your Corner</span>
          </h1>

          <p className="text-base sm:text-lg text-[#202124] max-w-3xl mx-auto leading-relaxed">
            Every competitive exam aspirant faces self-doubt, syllabus backlogs, and test anxiety. EdgeIIT pairs you 1:1 with verified IITian mentors (including top IIT Kharagpur graduates) for 100+ hours every month, providing personalized daily schedules, mock error analysis, and continuous habit accountability.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/batches"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-sm shadow-md transition-all"
            >
              <span>Explore Mentorship Batches</span>
              <ArrowRight className="w-4 h-4 text-[#E5CBA9]" />
            </Link>
            <a
              href="/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
              download="EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FFFDF9] hover:bg-[#F1E4D2] text-[#173F7A] font-bold text-sm border border-[#315C96]/40 transition-all shadow-xs"
            >
              <Calendar className="w-4 h-4 text-[#315C96]" />
              <span>Download Weekly Planner (PDF)</span>
            </a>
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#F1E4D2] hover:bg-[#E5CBA9] text-[#173F7A] font-bold text-sm border border-[#315C96]/30 transition-all"
            >
              <Calendar className="w-4 h-4 text-[#315C96]" />
              <span>Book Free Strategy Call</span>
            </a>
          </div>
        </div>
      </section>

      {/* Pillars of Mentorship */}
      <section className="py-16 sm:py-20 bg-[#FFFDF9]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96]">
              MENTORSHIP FRAMEWORK
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A]">
              What Your IITian Mentor Does for You
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <Compass className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">Weekly Study Roadmaps</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Break the enormous JEE/NEET syllabus into manageable daily and weekly targets tailored to your school and coaching commitments.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <MessageSquare className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">Backlog Elimination</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Build a systematic recovery plan for chapters you missed or couldn&apos;t practice adequately, ensuring gaps don&apos;t compound before exams.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <GraduationCap className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">Mock Test Post-Mortem</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Review every test attempt together to diagnose whether errors were conceptual, calculation mistakes, or poor time management under pressure.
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

