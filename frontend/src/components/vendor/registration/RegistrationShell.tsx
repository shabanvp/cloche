"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  BookOpenText,
  Check,
  ChevronDown,
  Home,
  Image as ImageIcon,
  LogOut,
  MapPin,
  Menu,
  Search,
  Users,
  X,
} from "lucide-react";
import {
  REGISTRATION_STEPS,
  type RegistrationStepNumber,
} from "@/lib/vendorRegistrationConfig";
import { logout } from "@/app/actions/auth";

interface RegistrationShellProps {
  currentStep: RegistrationStepNumber;
  maxReachedStep: RegistrationStepNumber;
  isSubmitted: boolean;
  userEmail?: string | null;
  onSelectStep: (step: RegistrationStepNumber) => void;
  children: ReactNode;
}

export function RegistrationShell({
  currentStep,
  maxReachedStep,
  isSubmitted,
  userEmail,
  onSelectStep,
  children,
}: RegistrationShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [vendorsDropdownOpen, setVendorsDropdownOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {}
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("cloche_partner_logged_in");
        sessionStorage.removeItem("cloche_partner_token");
      } catch {}
      window.location.href = "/vendor/login";
    }
  };

  return (
    <div className="max-lg:fixed max-lg:inset-0 max-lg:w-full max-lg:h-dvh max-lg:overflow-hidden max-lg:overscroll-none max-lg:flex max-lg:flex-col lg:relative lg:min-h-screen w-full lg:overflow-x-hidden bg-white text-[#111827] font-sans">
      {/* Mobile-only compact panels, typography, and buttons across all registration steps (Desktop lg+ untouched) */}
      <style>{`
        @media (max-width: 1023px) {
          [data-reg-form-card="true"] .p-6,
          [data-reg-submitted-card="true"] .p-6 {
            padding: 0.75rem !important;
          }
          [data-reg-form-card="true"] .p-5,
          [data-reg-submitted-card="true"] .p-5 {
            padding: 0.6875rem !important;
          }
          [data-reg-form-card="true"] .p-4,
          [data-reg-submitted-card="true"] .p-4 {
            padding: 0.625rem !important;
          }
          [data-reg-submitted-card="true"] {
            padding: 1.25rem 0.9rem !important;
          }
          [data-reg-form-card="true"] .space-y-6 > :not(:last-child),
          [data-reg-submitted-card="true"] .space-y-6 > :not(:last-child) {
            margin-bottom: 0.75rem !important;
          }
          [data-reg-form-card="true"] .space-y-5 > :not(:last-child),
          [data-reg-submitted-card="true"] .space-y-5 > :not(:last-child) {
            margin-bottom: 0.625rem !important;
          }
          [data-reg-form-card="true"] .space-y-4 > :not(:last-child),
          [data-reg-submitted-card="true"] .space-y-4 > :not(:last-child) {
            margin-bottom: 0.5rem !important;
          }
          [data-reg-form-card="true"] h1,
          [data-reg-form-card="true"] h2,
          [data-reg-submitted-card="true"] h1,
          [data-reg-submitted-card="true"] h2 {
            font-size: 1.125rem !important;
            line-height: 1.3 !important;
          }
          [data-reg-form-card="true"] h3,
          [data-reg-submitted-card="true"] h3 {
            font-size: 0.9rem !important;
            line-height: 1.3 !important;
          }
          [data-reg-form-card="true"] p,
          [data-reg-form-card="true"] label,
          [data-reg-submitted-card="true"] p {
            font-size: 0.75rem !important;
            line-height: 1.4 !important;
          }
          [data-reg-form-card="true"] input:not([type="checkbox"]):not([type="radio"]),
          [data-reg-form-card="true"] select,
          [data-reg-form-card="true"] textarea {
            font-size: 12.5px !important;
            padding-top: 0.45rem !important;
            padding-bottom: 0.45rem !important;
          }
          [data-reg-form-card="true"] button,
          [data-reg-submitted-card="true"] button,
          [data-reg-submitted-card="true"] a {
            min-height: 34px !important;
            padding: 0.38rem 0.85rem !important;
            font-size: 11.5px !important;
          }
          [data-reg-form-card="true"] [data-reg-actions="true"] {
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 0.5rem !important;
            padding-top: 0.75rem !important;
          }
        }
      `}</style>
      {/* Original CLOCHE Wedding Collage + Crisp White Center Neutralization (No Beige) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/images/vendor-registration-bg.jpg')",
          filter: "brightness(1.06) saturate(0.68)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_68%_70%_at_50%_52%,rgba(255,255,255,0.94)_0%,rgba(255,255,255,0.44)_58%,rgba(255,255,255,0.08)_100%)]"
      />
      {/* Corner Royal Green & Gold Wedding Filigree Framing */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed top-16 left-0 z-0 h-44 w-44 opacity-80"
        viewBox="0 0 180 180"
      >
        <path d="M0 160 Q45 105 90 100 Q50 130 0 180 Z" fill="#0F4C45" opacity="0.12" />
        <path d="M0 95 Q52 60 84 68 Q45 96 0 128 Z" fill="#0F4C45" opacity="0.10" />
        <path d="M0 10 C60 50 96 108 118 166" fill="none" stroke="#C8A96A" strokeWidth="1.3" opacity="0.55" />
      </svg>
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 right-0 z-0 h-44 w-44 opacity-85"
        viewBox="0 0 180 180"
      >
        <path d="M55 180 C95 128 135 104 180 96 V180 Z" fill="#0F4C45" opacity="0.88" />
        <path d="M35 180 C82 118 128 92 180 80" fill="none" stroke="#C8A96A" strokeWidth="1.6" opacity="0.82" />
        <circle cx="88" cy="138" r="14" fill="none" stroke="#C8A96A" strokeWidth="1.5" opacity="0.6" />
        <circle cx="106" cy="142" r="14" fill="none" stroke="#C8A96A" strokeWidth="1.5" opacity="0.7" />
      </svg>

      {/* Top Header: Homepage Mobile Header (< lg) + Existing Desktop Header (lg+) */}
      <header className="relative z-30 shrink-0 w-full bg-[#0F4C45] text-white shadow-md lg:border-b lg:border-[#C8A96A]/40 lg:bg-white/95 lg:text-[#111827] lg:shadow-none lg:backdrop-blur-md">
        {/* Mobile Homepage Header (< lg) */}
        <div className="flex lg:hidden items-center justify-between px-4 py-2.5">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <div className="relative flex items-center justify-center w-11 h-10">
              <img
                src="/logo.png"
                alt="Cloche Logo"
                className="w-full h-full object-contain scale-[1.75] drop-shadow-sm origin-center"
              />
            </div>
            <span className="block font-display text-[20px] font-bold tracking-wide mt-0.5 text-white">
              Cloche
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="text-white hover:text-[#C8A96A] transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        {/* Desktop Header (lg+ untouched) */}
        <div className="hidden lg:flex mx-auto max-w-[1260px] items-center justify-between px-10 py-3.5">
          {/* Exact Original CLOCHE Logo & Brand Mark */}
          <Link href="/" className="flex flex-col items-center text-center group shrink-0">
            <img
              src="/logo.png"
              alt="CLOCHE"
              className="h-8 w-auto object-contain -mb-0.5"
            />
            <span className="font-display text-[27px] font-bold tracking-[0.06em] text-[#0F4C45] leading-none">
              CLOCHE
            </span>
            <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-[0.34em] text-[#C8A96A]">
              PLAN • BOOK • CELEBRATE
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-8 text-[14px] font-medium text-[#1F2937]">
            <Link href="/" className="transition-colors hover:text-[#0F4C45]">
              Home
            </Link>
            <div className="relative">
              <button
                type="button"
                onClick={() => setVendorsDropdownOpen((prev) => !prev)}
                onBlur={() => setTimeout(() => setVendorsDropdownOpen(false), 180)}
                className="flex items-center gap-1 transition-colors hover:text-[#0F4C45]"
              >
                <span>Vendors</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {vendorsDropdownOpen && (
                <div className="absolute left-0 top-full mt-2 w-52 rounded-2xl border border-[#E5E7EB] bg-white p-2 shadow-xl z-40">
                  {[
                    { label: "All Vendors", href: "/vendors" },
                    { label: "Photographers", href: "/photographers" },
                    { label: "Wedding Venues", href: "/venues" },
                    { label: "Makeup Artists", href: "/makeup" },
                    { label: "Decor & Planning", href: "/decor-planning" },
                    { label: "Caterers", href: "/catering" },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="block rounded-xl px-3 py-2 text-[13px] font-medium text-[#1F2937] hover:bg-[#F3F4F6] hover:text-[#0F4C45]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <Link href="/about" className="transition-colors hover:text-[#0F4C45]">
              About Us
            </Link>
            <Link href="/contact" className="transition-colors hover:text-[#0F4C45]">
              Contact
            </Link>
          </nav>

          {/* Desktop Right Controls */}
          <div className="hidden lg:flex items-center gap-3.5">
            <Link
              href="/search"
              aria-label="Search vendors"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#1F2937] transition-colors hover:bg-[#0F4C45]/10 hover:text-[#0F4C45]"
            >
              <Search className="h-4 w-4" />
            </Link>
            <span className="h-5 w-px bg-[#E5E7EB]" aria-hidden="true" />
            {userEmail ? (
              <div className="flex items-center gap-2">
                <span className="max-w-[175px] truncate rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#0F4C45]">
                  {userEmail}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C45] px-5 py-2 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#0B3B2D]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="rounded-full bg-[#0F4C45] px-6 py-2 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#0B3B2D]"
              >
                Login / Sign Up
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden touch-none overscroll-none">
            <div
              className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative ml-auto flex h-full w-72 flex-col bg-white p-5 shadow-2xl border-l border-[#E5E7EB]">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                <span className="font-display text-xl font-bold text-[#0F4C45]">CLOCHE</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg p-1.5 text-[#374151] hover:bg-[#F3F4F6]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {userEmail && (
                <div className="mt-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-xs text-[#0F4C45] font-medium truncate">
                  Signed in: {userEmail}
                </div>
              )}
              <nav className="mt-4 flex flex-col gap-1.5 text-sm font-medium text-[#1F2937]">
                <Link href="/" className="rounded-xl px-3 py-2.5 hover:bg-[#F3F4F6]" onClick={() => setMobileMenuOpen(false)}>
                  Home
                </Link>
                <Link href="/vendors" className="rounded-xl px-3 py-2.5 hover:bg-[#F3F4F6]" onClick={() => setMobileMenuOpen(false)}>
                  Vendors
                </Link>
                <Link href="/about" className="rounded-xl px-3 py-2.5 hover:bg-[#F3F4F6]" onClick={() => setMobileMenuOpen(false)}>
                  About Us
                </Link>
                <Link href="/contact" className="rounded-xl px-3 py-2.5 hover:bg-[#F3F4F6]" onClick={() => setMobileMenuOpen(false)}>
                  Contact
                </Link>
              </nav>
              <div className="mt-auto pt-4 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F4C45] py-3 text-sm font-semibold text-white"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Middle Scrollable Container on Mobile (< lg), Native Page on Desktop (lg+) */}
      <div
        data-reg-main-scroll="true"
        className="max-lg:flex-1 max-lg:min-h-0 max-lg:overflow-y-auto max-lg:overflow-x-hidden max-lg:overscroll-contain lg:contents"
      >
      <main
        className={`relative z-10 mx-auto max-w-[1220px] px-3 pb-6 pt-3 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12 ${
          isSubmitted ? "max-lg:min-h-full max-lg:flex max-lg:flex-col max-lg:justify-center" : ""
        }`}
      >
        {!isSubmitted && (
          <>
            {/* Mobile / Tablet 7-Step Horizontal Progress Indicator (Always shows 1–7 simultaneously) */}
            <section
              aria-label="Vendor Registration Progress"
              className="mb-2.5 rounded-xl border border-[#E5E7EB] bg-white/95 px-2 py-2 shadow-xs backdrop-blur-sm sm:rounded-2xl sm:py-3 lg:hidden"
            >
              <div className="mb-1.5 text-center text-[11px] font-semibold tracking-wide text-[#1F2937] sm:mb-2.5 sm:text-[12px]">
                Step {currentStep} of 7
              </div>
              <div className="relative">
                {/* Connecting horizontal line behind circles */}
                <div
                  aria-hidden="true"
                  className="absolute left-[7%] right-[7%] top-[14px] h-[2px] bg-[#E5E7EB]"
                />
                <div
                  aria-hidden="true"
                  className="absolute left-[7%] top-[14px] h-[2px] bg-[#0F4C45] transition-all duration-300"
                  style={{ width: `${((currentStep - 1) / 6) * 86}%` }}
                />

                <ol className="relative z-10 grid grid-cols-7 gap-0.5">
                  {REGISTRATION_STEPS.map((st) => {
                    const isActive = st.number === currentStep;
                    const isCompleted = st.number < currentStep;
                    const canNavigate = st.number <= maxReachedStep;

                    return (
                      <li key={st.key} className="flex flex-col items-center min-w-0">
                        <button
                          type="button"
                          disabled={!canNavigate}
                          onClick={() => canNavigate && onSelectStep(st.number)}
                          aria-current={isActive ? "step" : undefined}
                          aria-label={`Step ${st.number}: ${st.label}`}
                          title={`Step ${st.number}: ${st.label}`}
                          className="group flex w-full flex-col items-center focus:outline-none disabled:cursor-default"
                        >
                          <span
                            className={`relative flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold transition-all sm:h-8 sm:w-8 sm:text-[12px] ${
                              isActive
                                ? "bg-[#0F4C45] text-white shadow-[0_3px_10px_rgba(15,76,69,0.32)] ring-2 ring-[#0F4C45]/25"
                                : isCompleted
                                  ? "border-2 border-[#0F4C45] bg-[#0F4C45]/10 text-[#0F4C45]"
                                  : "border border-[#D1D5DB] bg-white text-[#4B5563]"
                            }`}
                          >
                            <span>{st.number}</span>
                            {isCompleted && (
                              <span
                                aria-hidden="true"
                                className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0F4C45] text-white ring-1 ring-white"
                              >
                                <Check className="h-2.5 w-2.5 stroke-[3]" />
                              </span>
                            )}
                          </span>
                          <span
                            className={`mt-1.5 block w-full text-center text-[9px] leading-[1.12] sm:text-[10.5px] ${
                              isActive
                                ? "font-bold text-[#0F4C45]"
                                : isCompleted
                                  ? "font-semibold text-[#0F4C45]"
                                  : "font-medium text-[#4B5563]"
                            }`}
                          >
                            {st.mobileLabel}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </section>

            {/* Desktop Heading Banner */}
            <div className="mb-6 hidden lg:block">
              <h1 className="font-display text-[36px] font-bold tracking-tight text-[#0F4C45] leading-tight">
                Create Your Vendor Profile
              </h1>
              <p className="mt-1 text-[15px] text-[#374151]">
                Join Cloche and showcase your business to couples
              </p>
            </div>
          </>
        )}

        {/* Layout Body */}
        {isSubmitted ? (
          <div className="mx-auto w-full flex min-h-full lg:min-h-[calc(100vh-140px)] max-w-[780px] items-center justify-center py-4 lg:py-6">
            {children}
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:gap-5 lg:flex-row lg:items-start lg:gap-8">
            {/* Desktop Left Vertical 7-Step Progress Sidebar (Always shows 1–7 simultaneously) */}
            <aside
              aria-label="Registration Steps"
              className="hidden lg:block w-[255px] shrink-0 rounded-3xl border border-[#C8A96A]/45 bg-white/95 p-4 backdrop-blur-md shadow-[0_8px_28px_rgba(15,76,69,0.07)]"
            >
              <nav aria-label="Vendor Registration Progress">
                <ol className="relative space-y-2.5">
                  <div
                    aria-hidden="true"
                    className="absolute bottom-5 left-[19px] top-5 w-[2px] bg-[#E5E7EB]"
                  />
                  {REGISTRATION_STEPS.map((st) => {
                    const isActive = st.number === currentStep;
                    const isCompleted = st.number < currentStep;
                    const canNavigate = st.number <= maxReachedStep;

                    return (
                      <li key={st.key} className="relative z-10">
                        <button
                          type="button"
                          disabled={!canNavigate}
                          onClick={() => canNavigate && onSelectStep(st.number)}
                          aria-current={isActive ? "step" : undefined}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-full px-2.5 py-2 text-left transition-all ${
                            isActive
                              ? "bg-[#0F4C45] text-white shadow-[0_6px_16px_rgba(15,76,69,0.26)]"
                              : canNavigate
                                ? "hover:bg-[#F3F4F6] text-[#1F2937]"
                                : "text-[#6B7280] opacity-90 cursor-default"
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span
                              className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold transition-all ${
                                isActive
                                  ? "border border-[#C8A96A] bg-[#0F4C45] text-white"
                                  : isCompleted
                                    ? "bg-[#0F4C45] text-white"
                                    : "border border-[#D1D5DB] bg-white text-[#4B5563]"
                              }`}
                            >
                              {st.number}
                            </span>
                            <span
                              className={`truncate text-[13.5px] ${
                                isActive
                                  ? "font-semibold text-white"
                                  : isCompleted
                                    ? "font-semibold text-[#0F4C45]"
                                    : "font-medium text-[#374151]"
                              }`}
                            >
                              {st.sidebarLabel}
                            </span>
                          </span>

                          {isCompleted && (
                            <span
                              aria-label="Completed"
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0F4C45]/10 text-[#0F4C45]"
                            >
                              <Check className="h-3 w-3 stroke-[2.75]" />
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </aside>

            {/* Right Main Form Card */}
            <section
              data-reg-form-card="true"
              className="flex-1 min-w-0 rounded-2xl border border-[#C8A96A]/45 bg-white p-3.5 shadow-[0_18px_48px_rgba(15,76,69,0.08)] backdrop-blur-md sm:p-6 lg:rounded-[26px] lg:p-9"
            >
              {children}
            </section>
          </div>
        )}
      </main>
      </div>

      {/* Fixed Mobile Homepage Footer (< lg) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden shrink-0 z-30 flex h-[64px] items-center justify-around bg-[#0F4C45] px-2 pb-[max(7px,env(safe-area-inset-bottom))] pt-2 text-white shadow-[0_-8px_24px_rgba(0,0,0,0.16)]"
      >
        {[
          { label: "Home", href: "/", icon: Home, highlight: true },
          { label: "Venues", href: "/venues", icon: MapPin, highlight: false },
          { label: "Vendors", href: "/vendors", icon: Users, highlight: false },
          { label: "Photos", href: "/inspiration", icon: ImageIcon, highlight: false },
          { label: "Blogs", href: "/blogs", icon: BookOpenText, highlight: false },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[10px] font-medium uppercase leading-none transition-colors ${
                item.highlight ? "text-[#D4B66E]" : "text-white hover:text-[#D4B66E]"
              }`}
            >
              <Icon className="h-[22px] w-[22px]" strokeWidth={2} />
              <span className="truncate text-[10px] leading-none">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
