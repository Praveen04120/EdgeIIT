"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Monitor, BookOpen, Users, Compass } from "lucide-react";

export default function VisualShowcase() {
  const [activeTab, setActiveTab] = useState(0);

  const showcaseItems = [
    {
      id: "mock-test",
      title: "Assessment Environment Preview",
      category: "Computer-Based Testing",
      image: "/images/mock-test-preview.jpg",
      caption: "Illustrative design preview of the ScoreGrade mock test interface with question palette, timer, and chapter progress indicators.",
      disclaimer: "Design demonstration. Active test engine accessible via student portal during scheduled 24-hr windows.",
      icon: Monitor,
    },
    {
      id: "mind-maps",
      title: "Visual Chapter Mind Maps",
      category: "Concept Architecture",
      image: "/images/visual-study-notes.jpg",
      caption: "Curated chapter mind maps organizing formulas, core derivations, and relational concepts for rapid revision.",
      disclaimer: "Included for all enrolled students across Physics, Chemistry, and Mathematics/Biology chapters.",
      icon: BookOpen,
    },
    {
      id: "mentorship",
      title: "Mentor Strategy Sessions",
      category: "Mentorship from an IITian",
      image: "/images/mentor-study-plan.jpg",
      caption: "Collaborative roadmap planning with an IITian mentor to navigate backlogs and exam-day psychology.",
      disclaimer: "Delivered through scheduled 1-on-1 mentor sessions and portal strategy requests.",
      icon: Users,
    },
    {
      id: "focused-study",
      title: "Disciplined Study Routine",
      category: "Study Environment",
      image: "/images/student-study.jpg",
      caption: "Structured preparation materials designed to reduce cognitive overwhelm and foster steady day-to-day progress.",
      disclaimer: "Designed to support daily study discipline and consistent self-study rhythms.",
      icon: Compass,
    },
  ];

  return (
    <section className="py-10 sm:py-14 md:py-16 lg:py-16 bg-[#F1E4D2] border-b border-[#315C96]/20 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-6 sm:mb-8 space-y-2 sm:space-y-2.5 reveal-on-scroll">
          <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
            VISUAL SHOWCASE
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A]">
            Inside the ScoreGrade Experience
          </h2>
          <p className="text-xs sm:text-sm md:text-base text-[#202124] leading-relaxed font-normal">
            Take a closer look at the resources, visual revision tools, and guided learning environment
            supporting our students.
          </p>

          {/* Category Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pt-2 sm:pt-3">
            {showcaseItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(idx)}
                  className={`px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all min-h-[34px] sm:min-h-[38px] ${
                    activeTab === idx
                      ? "bg-[#173F7A] text-[#FFFDF9] shadow-sm border border-[#315C96]"
                      : "bg-[#FFFDF9] text-[#202124]/80 border border-[#315C96]/20 hover:border-[#315C96]/60"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.category}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured Visual Showcase Card */}
        <div className="bg-[#FFFDF9] rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-6 shadow-card border border-[#315C96]/25 max-w-4xl mx-auto reveal-on-scroll stagger-1">
          <div className="relative aspect-[4/3] max-h-[480px] w-full rounded-xl sm:rounded-2xl overflow-hidden mb-3.5 sm:mb-4 bg-[#F1E4D2]/40 border border-[#315C96]/20 flex items-center justify-center">
            <Image
              src={showcaseItems[activeTab].image}
              alt={showcaseItems[activeTab].title}
              fill
              priority
              className="object-contain object-center transition-all duration-500"
              sizes="(max-width: 1024px) 100vw, 900px"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 pt-2 border-t border-[#315C96]/15">
            <div>
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#315C96] block">
                {showcaseItems[activeTab].category}
              </span>
              <h3 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] mt-0.5">
                {showcaseItems[activeTab].title}
              </h3>
              <p className="text-xs sm:text-sm text-[#202124] mt-1 max-w-2xl leading-relaxed">
                {showcaseItems[activeTab].caption}
              </p>
            </div>

            <div className="bg-[#F1E4D2]/60 border border-[#315C96]/20 rounded-xl p-3 text-[11px] text-[#202124]/80 max-w-xs sm:text-right">
              <span className="font-bold text-[#173F7A] block mb-0.5">Note:</span>
              {showcaseItems[activeTab].disclaimer}
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
