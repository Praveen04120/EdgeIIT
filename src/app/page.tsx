"use client";

import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import FreeCounsellingBanner from "@/components/FreeCounsellingBanner";
import IntroSection from "@/components/IntroSection";
import FeaturePreviews from "@/components/FeaturePreviews";
import DetailedFeatures from "@/components/DetailedFeatures";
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
import DraggableCounsellingWidget from "@/components/DraggableCounsellingWidget";
import FloatingActionBar from "@/components/FloatingActionBar";
import ScrollObserver from "@/components/ScrollObserver";

export default function Home() {
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState("");
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const handleOpenInquiry = (programName?: string) => {
    if (
      programName &&
      programName !== "Program Inquiry" &&
      programName !== "General Enrollment Journey"
    ) {
      setSelectedProgram(programName);
    } else {
      setSelectedProgram("");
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
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#202124] antialiased relative selection:bg-[#E5CBA9] selection:text-[#173F7A]">
      <ScrollObserver />

      {/* SECTION A — Header and navigation */}
      <Navbar
        onOpenLogin={() => setLoginModalOpen(true)}
        onOpenInquiry={() => handleOpenInquiry()}
      />

      <main className="flex-1">
        {/* SECTION B — Hero section */}
        <Hero
          onExplorePrograms={handleScrollToPrograms}
          onTalkToTeam={() => handleOpenInquiry("General Guidance Inquiry")}
        />

        {/* Prominent Free Counselling Callout Banner */}
        <FreeCounsellingBanner />

        {/* SECTION C — Short introduction */}
        <IntroSection />

        {/* SECTION F — Three key feature previews */}
        <FeaturePreviews />

        {/* SECTION G — Three detailed feature sections */}
        <DetailedFeatures />

        {/* SECTION H — Programs and course categories */}
        <ProgramsSection onEnquire={handleOpenInquiry} />

        {/* SECTION I — Mentorship and student support */}
        <MentorshipSection />

        {/* SECTION J — Why EdgeIIT */}
        <WhyScoreGrade />

        {/* SECTION K — How It Works */}
        <HowItWorks onStartInquiry={() => handleOpenInquiry()} />

        {/* SECTION L — Original visual showcase */}
        <VisualShowcase />

        {/* SECTION M — Student and parent perspective */}
        <PerspectiveSection />

        {/* SECTION N — About EdgeIIT */}
        <AboutSection />

        {/* SECTION O — FAQ accordion */}
        <FaqSection />

        {/* SECTION P — Final call to action */}
        <FinalCta
          onExplorePrograms={handleScrollToPrograms}
          onContactTeam={() => handleOpenInquiry("General Guidance Inquiry")}
        />
      </main>

      {/* SECTION Q — Footer */}
      <Footer
        onOpenLogin={() => setLoginModalOpen(true)}
        onOpenInquiry={handleOpenInquiry}
      />

      {/* Interactive Modals and Floating Elements */}
      <InquiryModal
        isOpen={inquiryModalOpen}
        onClose={() => setInquiryModalOpen(false)}
        initialProgram={selectedProgram}
      />

      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onOpenInquiry={() => handleOpenInquiry("General Guidance Inquiry")}
      />

      {/* Floating Quick Navigation Bar */}
      <FloatingActionBar
        onOpenInquiry={handleOpenInquiry}
        onExplorePrograms={handleScrollToPrograms}
      />

      {/* Single Consistent Floating Counselling Widget */}
      <DraggableCounsellingWidget />
    </div>
  );
}
