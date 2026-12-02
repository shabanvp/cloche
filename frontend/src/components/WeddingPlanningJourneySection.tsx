"use client";

import React from "react";
import Link from "next/link";
import {
  Search,
  Columns2,
  CalendarCheck,
  Heart,
  ArrowRight,
} from "lucide-react";

interface JourneyStep {
  number: string;
  title: string;
  description: string;
  icon: React.ElementType;
  href: string;
}

const JOURNEY_STEPS: JourneyStep[] = [
  {
    number: "1",
    title: "Explore",
    description: "Discover vendors and venues",
    icon: Search,
    href: "/vendors",
  },
  {
    number: "2",
    title: "Compare",
    description: "Check profiles, packages & reviews",
    icon: Columns2,
    href: "/venues",
  },
  {
    number: "3",
    title: "Book",
    description: "Connect and finalize easily",
    icon: CalendarCheck,
    href: "/user/dashboard/checklist",
  },
  {
    number: "4",
    title: "Celebrate",
    description: "Bring your dream wedding to life",
    icon: Heart,
    href: "/real-weddings",
  },
];

export function WeddingPlanningJourneySection() {
  return (
    <section
      className="pt-3 pb-6 md:pt-4 md:pb-8"
      aria-labelledby="wedding-journey-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E3E2D5] bg-[#F5F5ED] shadow-xs overflow-hidden flex flex-col lg:flex-row lg:items-stretch">
          {/* Left Sage Intro Panel */}
          <div className="bg-[#E9EFE5] px-5 py-5 sm:px-7 sm:py-6 lg:w-[270px] xl:w-[295px] lg:shrink-0 lg:rounded-r-[44px] flex flex-col justify-center text-center lg:text-left">
            <h2
              id="wedding-journey-heading"
              className="font-display text-xl sm:text-2xl lg:text-[25px] font-bold text-[#0F4C3A] leading-tight"
            >
              Your Wedding
              <br className="hidden lg:inline" /> Planning Journey
            </h2>
            <p className="mt-1.5 text-xs sm:text-[13px] text-[#3B4A42] leading-snug max-w-md mx-auto lg:mx-0">
              Plan, book and celebrate — all in a few simple steps.
            </p>
          </div>

          {/* Right 4-Step Flow */}
          <div className="flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-7 lg:py-6 grid grid-cols-2 gap-x-4 gap-y-5 sm:gap-x-6 lg:flex lg:items-center lg:justify-between lg:gap-2">
            {JOURNEY_STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <React.Fragment key={step.number}>
                  <Link
                    href={step.href}
                    className="group flex flex-col items-center text-center lg:flex-1 px-1 transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#FBE5B6] border border-[#EFE0B8] flex items-center justify-center text-[#1C1C17] shadow-2xs group-hover:bg-[#F7DA99] transition-colors">
                      <Icon className="w-5 h-5 stroke-[1.75]" />
                    </div>
                    <h3 className="mt-2.5 text-xs sm:text-sm font-bold text-[#1C1C17] group-hover:text-[#0F4C3A] transition-colors">
                      {step.number}. {step.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] sm:text-xs text-[#494740] leading-snug max-w-[165px]">
                      {step.description}
                    </p>
                  </Link>

                  {idx < JOURNEY_STEPS.length - 1 && (
                    <ArrowRight
                      aria-hidden="true"
                      className="hidden lg:block w-4 h-4 text-[#B5B3A4] shrink-0"
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
