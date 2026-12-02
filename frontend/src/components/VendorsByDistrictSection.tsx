"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface KeralaDistrictItem {
  slug: string;
  name: string;
  subtitle: string;
  image: string;
}

export const KERALA_DISTRICTS: KeralaDistrictItem[] = [
  {
    slug: "ernakulam",
    name: "Ernakulam",
    subtitle: "Kochi & Fort Kochi",
    image: "/images/districts/ernakulam.jpg",
  },
  {
    slug: "thiruvananthapuram",
    name: "Thiruvananthapuram",
    subtitle: "Trivandrum & Kovalam",
    image: "/images/districts/thiruvananthapuram.jpg",
  },
  {
    slug: "thrissur",
    name: "Thrissur",
    subtitle: "Cultural Capital",
    image: "/images/districts/thrissur.jpg",
  },
  {
    slug: "kozhikode",
    name: "Kozhikode",
    subtitle: "Calicut & Malabar",
    image: "/images/districts/kozhikode.jpg",
  },
  {
    slug: "alappuzha",
    name: "Alappuzha",
    subtitle: "Backwaters & Houseboats",
    image: "/images/districts/alappuzha.jpg",
  },
  {
    slug: "kottayam",
    name: "Kottayam",
    subtitle: "Kumarakom Lakefront",
    image: "/images/districts/kottayam.jpg",
  },
  {
    slug: "kannur",
    name: "Kannur",
    subtitle: "Coastal Heritage",
    image: "/images/districts/kannur.jpg",
  },
  {
    slug: "kollam",
    name: "Kollam",
    subtitle: "Ashtamudi Backwaters",
    image: "/images/districts/kollam.jpg",
  },
  {
    slug: "palakkad",
    name: "Palakkad",
    subtitle: "Palakkad Fort & Palms",
    image: "/images/districts/palakkad.jpg",
  },
  {
    slug: "malappuram",
    name: "Malappuram",
    subtitle: "Nilambur & Hills",
    image: "/images/districts/malappuram.jpg",
  },
  {
    slug: "wayanad",
    name: "Wayanad",
    subtitle: "Misty Hill Retreats",
    image: "/images/districts/wayanad.jpg",
  },
  {
    slug: "idukki",
    name: "Idukki",
    subtitle: "Munnar Tea Estates",
    image: "/images/districts/idukki.jpg",
  },
  {
    slug: "pathanamthitta",
    name: "Pathanamthitta",
    subtitle: "Gavi & Scenic Valleys",
    image: "/images/districts/pathanamthitta.jpg",
  },
  {
    slug: "kasaragod",
    name: "Kasaragod",
    subtitle: "Bekal Fort Coast",
    image: "/images/districts/kasaragod.jpg",
  },
];

export function VendorsByDistrictSection() {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollByAmount = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(280, Math.round(el.clientWidth * 0.72));
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  return (
    <section
      className="pt-4 pb-6 md:pt-6 md:pb-8"
      aria-labelledby="vendors-by-district-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center mb-5 md:mb-7">
          <h2
            id="vendors-by-district-heading"
            className="text-2xl md:text-3xl font-bold text-[#1C1C17] font-display tracking-tight"
          >
            Vendors by District
          </h2>
          <p className="text-xs sm:text-sm text-[#494740] mt-1.5">
            Book top wedding vendors across Kerala’s 14 districts
          </p>
        </div>

        {/* Circular District Carousel */}
        <div className="relative">
          {/* Desktop / Laptop Left Scroll Button */}
          <button
            type="button"
            onClick={() => scrollByAmount("left")}
            aria-label="Scroll districts left"
            className="hidden md:flex items-center justify-center w-10 h-10 rounded-full bg-[#1C1C17]/85 hover:bg-[#0F4C3A] text-white shadow-lg border border-white/20 backdrop-blur-xs absolute -left-2 lg:-left-3 top-[60px] lg:top-[70px] -translate-y-1/2 z-10 transition-all cursor-pointer active:scale-95"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Scrollable Row (Flush snap scroll on mobile, spaced carousel on laptop) */}
          <div
            ref={scrollRef}
            className="-mx-4 px-4 sm:mx-0 sm:px-2 flex items-start gap-4 sm:gap-5 lg:gap-7 overflow-x-auto scroll-smooth snap-x snap-mandatory hide-scrollbar py-2"
          >
            {KERALA_DISTRICTS.map((district) => (
              <Link
                key={district.slug}
                href={`/vendors?district=${encodeURIComponent(district.name)}`}
                className="group flex flex-col items-center shrink-0 w-[96px] sm:w-[116px] md:w-[126px] lg:w-[144px] snap-start"
              >
                <div className="w-[88px] h-[88px] sm:w-[108px] sm:h-[108px] md:w-[120px] md:h-[120px] lg:w-[140px] lg:h-[140px] rounded-full overflow-hidden bg-[#E9EFE5] ring-2 ring-[#C6A568]/25 group-hover:ring-[#0F4C3A] shadow-md group-hover:shadow-xl transition-all duration-300">
                  <img
                    src={district.image}
                    alt={`${district.name}, Kerala`}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>
                <span className="mt-2.5 sm:mt-3 text-xs sm:text-sm font-bold text-[#1C1C17] group-hover:text-[#0F4C3A] text-center leading-tight tracking-tight transition-colors">
                  {district.name}
                </span>
              </Link>
            ))}
          </div>

          {/* Desktop / Laptop Right Scroll Button */}
          <button
            type="button"
            onClick={() => scrollByAmount("right")}
            aria-label="Scroll districts right"
            className="hidden md:flex items-center justify-center w-10 h-10 rounded-full bg-[#1C1C17]/85 hover:bg-[#0F4C3A] text-white shadow-lg border border-white/20 backdrop-blur-xs absolute -right-2 lg:-right-3 top-[60px] lg:top-[70px] -translate-y-1/2 z-10 transition-all cursor-pointer active:scale-95"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile quick arrows + View All */}
        <div className="mt-3 flex items-center justify-center gap-3 md:hidden">
          <button
            type="button"
            onClick={() => scrollByAmount("left")}
            aria-label="Previous districts"
            className="w-8 h-8 rounded-full bg-white border border-[#D8D4C5] text-[#1C1C17] flex items-center justify-center shadow-2xs active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-medium text-[#6E6A5F]">
            Swipe to explore all 14 Kerala districts
          </span>
          <button
            type="button"
            onClick={() => scrollByAmount("right")}
            aria-label="Next districts"
            className="w-8 h-8 rounded-full bg-white border border-[#D8D4C5] text-[#1C1C17] flex items-center justify-center shadow-2xs active:scale-95"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
