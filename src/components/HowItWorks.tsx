"use client";

import React from "react";
import { BookOpen, CheckCircle, KeyRound, MonitorPlay, MessageSquareShare, ArrowRight } from "lucide-react";

interface HowItWorksProps {
  onStartInquiry: () => void;
}

export default function HowItWorks({ onStartInquiry }: HowItWorksProps) {
  const steps = [
    {
      num: "01",
      icon: BookOpen,
      title: "Explore Programs & Inquire",
      description:
        "Review our JEE and NEET program options and submit an inquiry to connect with our academic team.",
    },
    {
      num: "02",
      icon: CheckCircle,
      title: "Confirm Your Batch & Goals",
      description:
        "Select your target exam and category (Class 11, Class 12, or Dropper) and complete your program enrollment.",
    },
    {
      num: "03",
      icon: KeyRound,
      title: "Receive Portal Credentials",
      description:
        "Your unique Student ID and secure password are issued upon enrollment confirmation ahead of your batch start date.",
    },
    {
      num: "04",
      icon: MonitorPlay,
      title: "Access Tests & Mind Maps",
      description:
        "Log in to access your full-syllabus mock tests during active test windows, plus chapter-wise visual mind maps for every subject.",
    },
    {
      num: "05",
      icon: MessageSquareShare,
      title: "Mentorship from an IITian",
      description:
        "Connect with an IITian mentor for backlog prioritization, study schedule building, and 100+ hours of monthly strategic guidance.",
    },
  ];

  return (
    <section id="how-it-works" className="py-16 sm:py-20 md:py-28 bg-[#FFFDF9] border-b border-[#315C96]/20 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-3 sm:space-y-4 reveal-on-scroll">
          <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
            TRANSPARENT ENROLLMENT JOURNEY
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A]">
            How It Works
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-[#202124] leading-relaxed font-normal">
            A simple, structured progression designed to keep your preparation organized from day one.
          </p>
        </div>

        {/* 5-Step Process Timeline Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6 relative">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className={`bg-[#F1E4D2]/60 rounded-2xl p-5 sm:p-6 border border-[#315C96]/20 shadow-xs relative flex flex-col justify-between hover:border-[#315C96] hover:shadow-soft transition-all duration-300 reveal-on-scroll stagger-${(idx % 5) + 1}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl font-extrabold font-display text-[#173F7A]">
                      {step.num}
                    </span>
                    <div className="p-2 rounded-xl bg-[#FFFDF9] text-[#173F7A] border border-[#315C96]/25 shadow-xs">
                      <Icon className="w-5 h-5 text-[#315C96]" />
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-[#173F7A] mb-2 leading-snug">
                    {step.title}
                  </h3>

                  <p className="text-xs text-[#202124]/85 leading-relaxed">
                    {step.description}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-[#315C96]/15 text-[10px] font-bold uppercase tracking-wider text-[#315C96]">
                  Step {idx + 1} of 5
                </div>
              </div>
            );
          })}
        </div>

        {/* Informative Note on Credential Issuance */}
        <div className="mt-10 sm:mt-12 bg-[#F1E4D2] border border-[#315C96]/30 rounded-2xl p-5 sm:p-6 text-center max-w-3xl mx-auto space-y-3 shadow-xs">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#173F7A] uppercase tracking-wider">
            <KeyRound className="w-4 h-4 text-[#315C96]" />
            <span>Enrollment Security Notice</span>
          </div>
          <p className="text-xs sm:text-sm text-[#202124] leading-relaxed">
            Student portal credentials are issued directly upon admission confirmation to maintain testing integrity. There is no open public self-registration.
          </p>
          <div>
            <button
              onClick={onStartInquiry}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#173F7A] hover:text-[#315C96] hover:underline min-h-[44px]"
            >
              <span>Begin a program inquiry</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>
    </section>
  );
}
