"use client";

import React from "react";
import { BookOpen, CreditCard, UserCheck, GraduationCap, ArrowRight, Sparkles } from "lucide-react";

export default function HowItWorks() {
  const steps = [
    {
      num: "01",
      icon: BookOpen,
      stepTitle: "STEP 1",
      title: "CHOOSE YOUR PROGRAM",
      description:
        "Explore the available JEE/NEET programs and select the course/batch that suits your preparation.",
    },
    {
      num: "02",
      icon: CreditCard,
      stepTitle: "STEP 2",
      title: "MAKE YOUR PAYMENT",
      description:
        "Apply an available coupon code if you have one and complete your payment securely through Razorpay. If the course is fully discounted, complete the free enrollment process.",
    },
    {
      num: "03",
      icon: UserCheck,
      stepTitle: "STEP 3",
      title: "ENTER YOUR DETAILS",
      description:
        "After successful purchase, enter your basic details, including student name and mobile number.",
    },
    {
      num: "04",
      icon: GraduationCap,
      stepTitle: "STEP 4",
      title: "GET YOUR STUDENT ID AND START LEARNING",
      description:
        "Receive your unique Student ID and password, log in to the EdgeIIT Student Portal, and access your purchased course and learning resources.",
    },
  ];

  return (
    <section id="how-it-works" className="py-16 sm:py-20 md:py-28 bg-[#FFFDF9] border-b border-[#315C96]/20 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12 space-y-3 sm:space-y-4 reveal-on-scroll">
          <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
            TRANSPARENT ENROLLMENT JOURNEY
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A]">
            How It Works
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-[#202124] leading-relaxed font-normal">
            A simple, structured progression designed to keep your preparation organized from day one.
          </p>

          {/* Visual Sequence Banner */}
          <div className="pt-2 sm:pt-4">
            <div className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/25 text-[11px] sm:text-xs font-bold text-[#173F7A] shadow-xs">
              <span className="whitespace-nowrap">Choose Program</span>
              <ArrowRight className="w-3 h-3 text-[#315C96] flex-shrink-0" />
              <span className="whitespace-nowrap">Complete Payment</span>
              <ArrowRight className="w-3 h-3 text-[#315C96] flex-shrink-0" />
              <span className="whitespace-nowrap">Enter Student Details</span>
              <ArrowRight className="w-3 h-3 text-[#315C96] flex-shrink-0" />
              <span className="text-[#102A54] font-extrabold whitespace-nowrap">Get Student ID & Access Course</span>
            </div>
          </div>
        </div>

        {/* 4-Step Process Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 relative">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className={`bg-[#F1E4D2]/60 rounded-2xl p-5 sm:p-6 border border-[#315C96]/20 shadow-xs relative flex flex-col justify-between hover:border-[#315C96] hover:shadow-soft transition-all duration-300 reveal-on-scroll stagger-${idx + 1}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl font-extrabold font-display text-[#173F7A]">
                      {step.num}
                    </span>
                    <div className="p-2.5 rounded-xl bg-[#FFFDF9] text-[#173F7A] border border-[#315C96]/25 shadow-xs">
                      <Icon className="w-5 h-5 text-[#315C96]" />
                    </div>
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#315C96] block mb-1">
                    {step.stepTitle}
                  </span>

                  <h3 className="text-sm sm:text-base font-bold text-[#173F7A] mb-2 leading-snug">
                    {step.title}
                  </h3>

                  <p className="text-xs text-[#202124]/85 leading-relaxed">
                    {step.description}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-[#315C96]/15 text-[10px] font-bold uppercase tracking-wider text-[#315C96]">
                  Step {idx + 1} of 4
                </div>
              </div>
            );
          })}
        </div>

        {/* Informative Note on Enrollment Security */}
        <div className="mt-10 sm:mt-12 bg-[#F1E4D2] border border-[#315C96]/30 rounded-2xl p-5 sm:p-6 text-center max-w-3xl mx-auto space-y-3 shadow-xs">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#173F7A] uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-[#315C96]" />
            <span>Instant Access Guarantee</span>
          </div>
          <p className="text-xs sm:text-sm text-[#202124] leading-relaxed">
            Your unique Student ID and credentials are generated immediately upon completing your purchase details, unlocking your CBT test series and IITian mentorship.
          </p>
          <div>
            <a
              href="#programs"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#173F7A] hover:text-[#315C96] hover:underline min-h-[44px]"
            >
              <span>Explore Available JEE & NEET Programs</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>

      </div>
    </section>
  );
}
