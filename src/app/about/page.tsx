import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  HeartHandshake,
  Sparkles,
  BookOpen,
  GraduationCap,
  Layers,
  BarChart3,
  CheckCircle2,
  Phone,
  Mail,
  Globe,
  ArrowRight,
  Calendar,
} from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";
import Footer from "@/components/Footer";
import ScrollObserver from "@/components/ScrollObserver";
import { BOOKING_URL, CONTACT_EMAIL, CONTACT_PHONE, SITE_URL } from "@/data/config";

export const metadata: Metadata = {
  title: "About EdgeIIT | Premier JEE & NEET Exam Preparation & IITian Mentorship",
  description:
    "Learn about EdgeIIT — a premier JEE and NEET preparation platform offering exam-focused mock tests, chapter-wise mind maps and 1-on-1 mentorship from verified IITian mentors.",
  alternates: {
    canonical: `${SITE_URL}/about`,
  },
  openGraph: {
    title: "About EdgeIIT | JEE & NEET Preparation Platform",
    description:
      "EdgeIIT provides structured JEE and NEET preparation featuring 100+ hours with an IITian mentor every month, full-syllabus CBT mock tests, and visual mind maps.",
    url: `${SITE_URL}/about`,
    siteName: "EdgeIIT",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/hero-student.jpg`,
        width: 1200,
        height: 630,
        alt: "About EdgeIIT — Academic Mentorship for JEE & NEET",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "About EdgeIIT | JEE & NEET Preparation Platform",
    description:
      "EdgeIIT provides structured JEE and NEET preparation featuring 100+ hours with an IITian mentor every month, full-syllabus CBT mock tests, and visual mind maps.",
    images: [`${SITE_URL}/images/hero-student.jpg`],
  },
};

const aboutPageSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "AboutPage",
      "@id": `${SITE_URL}/about/#webpage`,
      url: `${SITE_URL}/about`,
      name: "About EdgeIIT | Premier JEE & NEET Exam Preparation & IITian Mentorship",
      description:
        "Learn about EdgeIIT — an education platform offering 1-on-1 IITian mentorship, CBT mock tests, and chapter mind maps for JEE and NEET aspirants.",
      isPartOf: {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "EdgeIIT",
      },
      about: {
        "@type": "EducationalOrganization",
        "@id": `${SITE_URL}/#organization`,
        name: "EdgeIIT",
        legalName: "EdgeIIT",
        alternateName: ["Edge IIT"],
        url: SITE_URL,
        logo: `${SITE_URL}/images/logo.png`,
        slogan: "Learn with an IITian, Excel like an IITian",
        disambiguatingDescription:
          "EdgeIIT is the official brand of the JEE and NEET preparation platform available at edgeiit.in. It is an independent educational platform and is not the same as similarly named tutoring profiles, teachers or unrelated businesses.",
        email: CONTACT_EMAIL,
        telephone: CONTACT_PHONE,
      },
      inLanguage: "en-IN",
    },
  ],
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#202124] antialiased selection:bg-[#E5CBA9] selection:text-[#173F7A]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutPageSchema) }}
      />

      {/* Top Header / Navigation */}
      <header className="sticky top-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#315C96]/20 py-3 sm:py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center py-1">
            <ScoreGradeLogo variant="header" />
          </Link>
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/#programs"
              className="text-xs sm:text-sm font-semibold text-[#173F7A] hover:text-[#315C96] transition-colors"
            >
              Programs
            </Link>
            <Link
              href="/#faq"
              className="text-xs sm:text-sm font-semibold text-[#173F7A] hover:text-[#315C96] transition-colors"
            >
              FAQ
            </Link>
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-full bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] text-xs font-bold transition-all"
            >
              Free Counselling
            </a>
          </div>
        </div>
      </header>

      <ScrollObserver />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-14 sm:py-20 bg-gradient-to-b from-[#F1E4D2]/60 to-[#FFFDF9] border-b border-[#315C96]/15">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-[#173F7A]" />
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#173F7A]">
                ABOUT EDGEIIT — OFFICIAL OVERVIEW
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
              About EdgeIIT — Mentorship, Rigor &amp; Structure for JEE &amp; NEET
            </h1>
            <p className="text-sm sm:text-base md:text-lg text-[#202124] max-w-2xl mx-auto leading-relaxed">
              EdgeIIT (also known as Edge IIT) is a premier engineering and medical entrance preparation platform built on 1-on-1 mentorship from IITians, exam-pattern mock tests, and visual revision tools.
            </p>
          </div>
        </section>

        {/* Section 1: What is EdgeIIT & The Problem We Solve */}
        <section className="py-12 sm:py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 reveal-on-scroll">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
                WHAT IS EDGEIIT?
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
                Built on Empathy for the Preparation Journey
              </h2>
              <p className="text-xs sm:text-sm md:text-base text-[#202124] leading-relaxed">
                Competitive exam preparation for JEE (Main &amp; Advanced) and NEET is rarely limited by access to study materials. For most aspirants, the biggest hurdle is the feeling of backlogs, irregular daily study schedules, and the uncertainty of what to prioritize next.
              </p>
              <p className="text-xs sm:text-sm md:text-base text-[#202124]/90 leading-relaxed">
                EdgeIIT bridges this gap by pairing students directly with IITian mentors who have successfully navigated the exact same exam syllabus. Our mentors provide honest, realistic roadmaps rather than exaggerated claims.
              </p>
            </div>
            <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-[#173F7A] text-white">
                  <ShieldCheck className="w-5 h-5 text-[#E5CBA9]" />
                </div>
                <h3 className="font-bold text-base text-[#173F7A]">The EdgeIIT Philosophy</h3>
              </div>
              <ul className="space-y-2.5 text-xs sm:text-sm text-[#202124]/85">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span><strong>Structure over chaos:</strong> 24-hour test windows and scheduled checkpoints build discipline.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span><strong>1-on-1 human guidance:</strong> Mentors who listen to individual backlog challenges.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span><strong>Transparent excellence:</strong> Grounded preparation without artificial score or rank claims.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section: Official Brand Identity & Disambiguation */}
        <section className="py-10 sm:py-14 bg-white border-y border-[#315C96]/15 reveal-on-scroll stagger-1">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="p-6 sm:p-8 rounded-3xl bg-[#F1E4D2]/30 border-2 border-[#173F7A]/20 shadow-sm space-y-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-[#173F7A] text-[#FFFDF9]">
                  <ShieldCheck className="w-5 h-5 text-[#E5CBA9]" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#315C96] block">
                    OFFICIAL BRAND IDENTITY &amp; DISAMBIGUATION
                  </span>
                  <h3 className="font-extrabold text-lg sm:text-xl text-[#173F7A]">
                    Independent Education Platform Notice
                  </h3>
                </div>
              </div>

              <blockquote className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] border-l-4 border-[#173F7A] text-sm sm:text-base font-medium text-[#173F7A] leading-relaxed shadow-xs">
                &ldquo;EdgeIIT is the official brand of the JEE and NEET preparation platform available at edgeiit.in. It is an independent educational platform and is not the same as similarly named tutoring profiles, teachers or unrelated businesses.&rdquo;
              </blockquote>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div className="space-y-1.5 p-3.5 rounded-xl bg-[#FFFDF9] border border-[#315C96]/15">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#173F7A]">Official Domain Only</h4>
                  <p className="text-xs text-[#202124]/80 leading-relaxed">
                    EdgeIIT operates exclusively from <strong>https://edgeiit.in</strong>. We do not operate via third-party tutoring platforms, unverified social profiles, or unofficial web mirrors.
                  </p>
                </div>
                <div className="space-y-1.5 p-3.5 rounded-xl bg-[#FFFDF9] border border-[#315C96]/15">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#173F7A]">Distinct Entity</h4>
                  <p className="text-xs text-[#202124]/80 leading-relaxed">
                    EdgeIIT is not affiliated with similarly named private tutoring profiles (such as &ldquo;IITians Edge&rdquo; on Superprof or unrelated tutoring centres).
                  </p>
                </div>
                <div className="space-y-1.5 p-3.5 rounded-xl bg-[#FFFDF9] border border-[#315C96]/15">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#173F7A]">Institutional Independence</h4>
                  <p className="text-xs text-[#202124]/80 leading-relaxed">
                    EdgeIIT is an independent mentorship platform guided by verified IIT alumni. It is not an official branch of the Indian Institutes of Technology or the NTA.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Who Its Courses Are Intended For */}
        <section className="py-12 sm:py-16 bg-[#F1E4D2]/25 border-y border-[#315C96]/15 reveal-on-scroll stagger-2">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
                WHO IS EDGEIIT FOR?
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
                Tailored Cohorts for Every Preparation Stage
              </h2>
              <p className="text-xs sm:text-sm text-[#202124]/80">
                Programs are structured around the specific syllabus scope and academic rhythm of each student group.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-5 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/20 shadow-xs space-y-2">
                <span className="text-xs font-bold text-[#173F7A] bg-[#F1E4D2] px-2.5 py-1 rounded-full inline-block">
                  Class 11 Batches
                </span>
                <h3 className="font-bold text-base text-[#173F7A]">Foundation &amp; Rigor</h3>
                <p className="text-xs text-[#202124]/80 leading-relaxed">
                  For students starting JEE or NEET preparation who need to build strong conceptual fundamentals and early study discipline.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/20 shadow-xs space-y-2">
                <span className="text-xs font-bold text-[#173F7A] bg-[#F1E4D2] px-2.5 py-1 rounded-full inline-block">
                  Class 12 Batches
                </span>
                <h3 className="font-bold text-base text-[#173F7A]">Boards &amp; Entrance Synergy</h3>
                <p className="text-xs text-[#202124]/80 leading-relaxed">
                  For Class 12 students balancing board exam requirements with high-speed JEE or NEET revision and full-syllabus tests.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/20 shadow-xs space-y-2">
                <span className="text-xs font-bold text-[#173F7A] bg-[#F1E4D2] px-2.5 py-1 rounded-full inline-block">
                  Dropper Batches
                </span>
                <h3 className="font-bold text-base text-[#173F7A]">Targeted Mastery &amp; Revision</h3>
                <p className="text-xs text-[#202124]/80 leading-relaxed">
                  For repeat aspirants focused on eliminating previous attempt mistakes, fixing weak sub-topics, and sharpening test speed.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Core Offerings */}
        <section className="py-12 sm:py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
              OUR CORE OFFERINGS
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
              Three Pillars of EdgeIIT Preparation
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/25 shadow-sm space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#F1E4D2] text-[#173F7A] flex items-center justify-center font-bold">
                <GraduationCap className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-[#173F7A]">1-on-1 IITian Mentorship</h3>
              <p className="text-xs text-[#202124]/80 leading-relaxed">
                100+ hours with an IITian mentor every month. Our mentors graduated from premier IITs and provide individual backlog reviews and strategy advice.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/25 shadow-sm space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#F1E4D2] text-[#173F7A] flex items-center justify-center font-bold">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-[#173F7A]">CBT Mock Test Series</h3>
              <p className="text-xs text-[#202124]/80 leading-relaxed">
                Computer-based tests modeled after authentic NTA interface standards, featuring scheduled 24-hour windows, instant result analysis, and time distribution metrics.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/25 shadow-sm space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#F1E4D2] text-[#173F7A] flex items-center justify-center font-bold">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-[#173F7A]">Chapter-Wise Mind Maps</h3>
              <p className="text-xs text-[#202124]/80 leading-relaxed">
                Visual memory aids and concept summaries condensing complex derivations across Physics, Chemistry, and Mathematics/Biology for rapid exam revision.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4: Admissions & Official Contact Information */}
        <section className="py-12 sm:py-16 bg-[#F1E4D2]/40 border-t border-[#315C96]/15">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 text-center">
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
              How to Enroll &amp; Official Contact Information
            </h2>
            <p className="text-xs sm:text-sm md:text-base text-[#202124]/85 max-w-2xl mx-auto leading-relaxed">
              Enrollments are open directly through this official portal. To ensure testing integrity and dedicated mentor attention, accounts are provisioned upon confirmed enrollment with a designated Student ID.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-left">
              <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#315C96]/20">
                <Globe className="w-4 h-4 text-[#315C96] mb-1" />
                <h4 className="font-bold text-xs text-[#173F7A]">Official Domain</h4>
                <p className="text-xs text-[#202124]/80 mt-0.5">https://edgeiit.in</p>
              </div>

              <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#315C96]/20">
                <Phone className="w-4 h-4 text-[#315C96] mb-1" />
                <h4 className="font-bold text-xs text-[#173F7A]">Admissions Phone</h4>
                <a href={`tel:${CONTACT_PHONE}`} className="text-xs text-[#173F7A] hover:underline font-semibold mt-0.5 block">
                  {CONTACT_PHONE}
                </a>
              </div>

              <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#315C96]/20">
                <Mail className="w-4 h-4 text-[#315C96] mb-1" />
                <h4 className="font-bold text-xs text-[#173F7A]">Academic Office</h4>
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-xs text-[#173F7A] hover:underline font-semibold mt-0.5 block">
                  {CONTACT_EMAIL}
                </a>
              </div>
            </div>

            <div className="pt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/#programs"
                className="px-6 py-3 rounded-full bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] text-xs sm:text-sm font-bold transition-all shadow-sm flex items-center gap-2"
              >
                <span>Explore Batches &amp; Enroll</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={BOOKING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 rounded-full bg-[#FFFDF9] hover:bg-[#F1E4D2] text-[#173F7A] border border-[#315C96]/30 text-xs sm:text-sm font-bold transition-all flex items-center gap-2"
              >
                <Calendar className="w-4 h-4 text-[#315C96]" />
                <span>Book Free Consultation</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

