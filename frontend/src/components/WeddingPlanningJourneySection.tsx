"use client";

import React from "react";
import Link from "next/link";
import {
  Search,
  Columns2,
  CalendarCheck,
  Heart,
  ArrowRight,
  ChevronRight,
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
          {/* Intro Header Panel (Top banner on mobile, curved left panel on desktop) */}
          <div className="bg-[#E9EFE5] border-b border-[#DCE4D7] lg:border-b-0 px-5 py-4 sm:px-7 sm:py-5 lg:w-[270px] xl:w-[295px] lg:shrink-0 lg:rounded-r-[44px] flex flex-col justify-center text-left">
            <h2
              id="wedding-journey-heading"
              className="font-display text-lg sm:text-2xl lg:text-[25px] font-bold text-[#0F4C3A] leading-tight"
            >
              Your Wedding
              <br className="hidden lg:inline" /> Planning Journey
            </h2>
            <p className="mt-1 text-xs sm:text-[13px] text-[#3B4A42] leading-snug max-w-md">
              Plan, book and celebrate — all in a few simple steps.
            </p>
          </div>

          {/* Mobile & Tablet Stepper List (< lg) */}
          <div className="divide-y divide-[#E7E5D8] lg:hidden">
            {JOURNEY_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <Link
                  key={step.number}
                  href={step.href}
                  className="group flex items-center gap-3.5 px-4 py-3.5 sm:px-6 hover:bg-[#EFEFE4] active:bg-[#EAEAD9] transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-[#FBE5B6] border border-[#EFE0B8] flex items-center justify-center text-[#1C1C17] shadow-2xs shrink-0 group-hover:bg-[#F7DA99] transition-colors">
                    <Icon className="w-4.5 h-4.5 stroke-[1.85]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-[#1C1C17] group-hover:text-[#0F4C3A] transition-colors">
                      {step.number}. {step.title}
                    </h3>
                    <p className="text-xs text-[#494740] leading-snug truncate">
                      {step.description}
                    </p>
                  </div>
                  <ChevronRight
                    aria-hidden="true"
                    className="w-4 h-4 text-[#8C8A7B] shrink-0 group-hover:text-[#0F4C3A] group-hover:translate-x-0.5 transition-all"
                  />
                </Link>
              );
            })}
          </div>

          {/* Laptop / Desktop Horizontal 4-Step Flow (>= lg) */}
          <div className="hidden lg:flex flex-1 px-7 py-6 items-center justify-between gap-2">
            {JOURNEY_STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <React.Fragment key={step.number}>
                  <Link
                    href={step.href}
                    className="group flex flex-col items-center text-center flex-1 px-1 transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="w-12 h-12 rounded-full bg-[#FBE5B6] border border-[#EFE0B8] flex items-center justify-center text-[#1C1C17] shadow-2xs group-hover:bg-[#F7DA99] transition-colors">
                      <Icon className="w-5 h-5 stroke-[1.75]" />
                    </div>
                    <h3 className="mt-2.5 text-sm font-bold text-[#1C1C17] group-hover:text-[#0F4C3A] transition-colors">
                      {step.number}. {step.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#494740] leading-snug max-w-[165px]">
                      {step.description}
                    </p>
                  </Link>

                  {idx < JOURNEY_STEPS.length - 1 && (
                    <ArrowRight
                      aria-hidden="true"
                      className="w-4 h-4 text-[#B5B3A4] shrink-0"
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
