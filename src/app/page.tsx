"use client";

import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import IntroSection from "@/components/IntroSection";
import FeaturePreviews from "@/components/FeaturePreviews";
import DetailedFeatures from "@/components/DetailedFeatures";
import CtaBand from "@/components/CtaBand";
import ProgramsSection from "@/components/ProgramsSection";
import MentorshipSection from "@/components/MentorshipSection";
import WhyScoreGrade from "@/components/WhyScoreGrade";
import HowItWorks from "@/components/HowItWorks";
import VisualShowcase from "@/components/VisualShowcase";
import PerspectiveSection from "@/components/PerspectiveSection";
import AboutSection from "@/components/AboutSection";
import FaqSection from "@/components/FaqSection";
import FinalCta from "@/components/FinalCta";
import Footer from "@/components/Footer";
import InquiryModal from "@/components/InquiryModal";
import LoginModal from "@/components/LoginModal";
import FloatingActionBar from "@/components/FloatingActionBar";

export default function Home() {
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState("JEE — Class 11");
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const handleOpenInquiry = (programName?: string) => {
    if (programName) {
      setSelectedProgram(programName);
    }
    setInquiryModalOpen(true);
  };

  const handleScrollToPrograms = () => {
    const el = document.getElementById("programs");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-800 antialiased relative">
      {/* SECTION A — Header and navigation */}
      <Navbar
        onOpenLogin={() => setLoginModalOpen(true)}
        onOpenInquiry={() => handleOpenInquiry("School Partnership Inquiry")}
      />

      <main className="flex-1">
        {/* SECTION B — Hero section */}
        <Hero
          onExplorePrograms={handleScrollToPrograms}
          onTalkToTeam={() => handleOpenInquiry("General Guidance Inquiry")}
        />

        {/* SECTION C — Short introduction */}
        <IntroSection />

        {/* SECTION D — Three key feature previews */}
        <FeaturePreviews />

        {/* SECTION E — Three detailed feature sections */}
        <DetailedFeatures onEnquire={handleOpenInquiry} />

        {/* SECTION F — Primary call-to-action band */}
        <CtaBand onExplorePrograms={handleScrollToPrograms} />

        {/* SECTION G — Programs and course categories */}
        <ProgramsSection onEnquire={handleOpenInquiry} />

        {/* SECTION H — Mentorship and student support */}
        <MentorshipSection />

        {/* SECTION I — Why ScoreGrade */}
        <WhyScoreGrade />

        {/* SECTION J — How It Works */}
        <HowItWorks onStartInquiry={() => handleOpenInquiry("General Enrollment Journey")} />

        {/* SECTION K — Original visual showcase */}
        <VisualShowcase />

        {/* SECTION L — Student and parent perspective */}
        <PerspectiveSection />

        {/* SECTION M — About ScoreGrade */}
        <AboutSection />

        {/* SECTION N — FAQ accordion */}
        <FaqSection />

        {/* SECTION O — Final call to action */}
        <FinalCta
          onExplorePrograms={handleScrollToPrograms}
          onContactTeam={() => handleOpenInquiry("Admissions Desk Inquiry")}
        />
      </main>

      {/* SECTION P — Footer */}
      <Footer
        onOpenLogin={() => setLoginModalOpen(true)}
        onOpenInquiry={handleOpenInquiry}
      />

      {/* Interactive Modals and Floating Action Bar */}
      <InquiryModal
        isOpen={inquiryModalOpen}
        onClose={() => setInquiryModalOpen(false)}
        initialProgram={selectedProgram}
      />

      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onOpenInquiry={() => handleOpenInquiry("School Partnership Enrollment")}
      />

      <FloatingActionBar
        onOpenInquiry={handleOpenInquiry}
        onExplorePrograms={handleScrollToPrograms}
      />
    </div>
  );
}
