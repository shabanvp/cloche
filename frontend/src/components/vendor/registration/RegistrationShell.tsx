"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Check, ChevronDown, LogOut, Menu, Search, X } from "lucide-react";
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
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#F7F2E7] text-[#24211C] font-sans">
      {/* Original CLOCHE Wedding Background Collage + Soft Ivory Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/images/vendor-registration-bg.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(180deg,rgba(250,246,236,0.44)_0%,rgba(250,246,236,0.22)_38%,rgba(250,246,236,0.40)_100%)]"
      />

      {/* Top Header */}
      <header className="relative z-30 w-full border-b border-[#E7DEC9]/60 bg-[#FAF6EC]/72 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1260px] items-center justify-between px-4 py-2.5 sm:px-6 lg:px-10 lg:py-3.5">
          {/* Exact Original CLOCHE Logo & Brand Mark */}
          <Link href="/" className="flex flex-col items-center text-center group shrink-0">
            <img
              src="/logo.png"
              alt="CLOCHE"
              className="h-6 w-auto object-contain sm:h-7 lg:h-8 -mb-0.5"
            />
            <span className="font-display text-[20px] font-bold tracking-[0.06em] text-[#0F4D3D] leading-none sm:text-[24px] lg:text-[27px]">
              CLOCHE
            </span>
            <span className="mt-0.5 text-[7px] font-semibold uppercase tracking-[0.34em] text-[#9A7A44] sm:text-[8px]">
              PLAN • BOOK • CELEBRATE
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-8 text-[14px] font-medium text-[#2A2620]">
            <Link href="/" className="transition-colors hover:text-[#0F4D3D]">
              Home
            </Link>
            <div className="relative">
              <button
                type="button"
                onClick={() => setVendorsDropdownOpen((prev) => !prev)}
                onBlur={() => setTimeout(() => setVendorsDropdownOpen(false), 180)}
                className="flex items-center gap-1 transition-colors hover:text-[#0F4D3D]"
              >
                <span>Vendors</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {vendorsDropdownOpen && (
                <div className="absolute left-0 top-full mt-2 w-52 rounded-2xl border border-[#E4DAC4] bg-[#FCF9F1] p-2 shadow-xl z-40">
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
                      className="block rounded-xl px-3 py-2 text-[13px] font-medium text-[#2D2922] hover:bg-[#EDF3EE] hover:text-[#0F4D3D]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <Link href="/about" className="transition-colors hover:text-[#0F4D3D]">
              About Us
            </Link>
            <Link href="/contact" className="transition-colors hover:text-[#0F4D3D]">
              Contact
            </Link>
          </nav>

          {/* Desktop Right Controls */}
          <div className="hidden lg:flex items-center gap-3.5">
            <Link
              href="/search"
              aria-label="Search vendors"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#2D2922] transition-colors hover:bg-[#0F4D3D]/10 hover:text-[#0F4D3D]"
            >
              <Search className="h-4 w-4" />
            </Link>
            <span className="h-5 w-px bg-[#DDD3BE]" aria-hidden="true" />
            {userEmail ? (
              <div className="flex items-center gap-2">
                <span className="max-w-[175px] truncate rounded-full border border-[#D7CBB2] bg-[#FAF6EC] px-3.5 py-1.5 text-[12px] font-medium text-[#0F4D3D]">
                  {userEmail}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4D3D] px-5 py-2 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#0B3A2E]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="rounded-full bg-[#0F4D3D] px-6 py-2 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#0B3A2E]"
              >
                Login / Sign Up
              </Link>
            )}
          </div>

          {/* Mobile Hamburger Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="flex lg:hidden h-10 w-10 items-center justify-center rounded-xl text-[#0F4D3D] hover:bg-[#0F4D3D]/10"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative ml-auto flex h-full w-72 flex-col bg-[#FCF9F1] p-5 shadow-2xl border-l border-[#E4DAC4]">
              <div className="flex items-center justify-between border-b border-[#E8DFCB] pb-3">
                <span className="font-display text-xl font-bold text-[#0F4D3D]">CLOCHE</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg p-1.5 text-[#3D372E] hover:bg-[#EFE8D7]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {userEmail && (
                <div className="mt-3 rounded-xl border border-[#E2D8C1] bg-[#F5F0E3] px-3 py-2 text-xs text-[#0F4D3D] font-medium truncate">
                  Signed in: {userEmail}
                </div>
              )}
              <nav className="mt-4 flex flex-col gap-1.5 text-sm font-medium text-[#2A2620]">
                <Link href="/" className="rounded-xl px-3 py-2.5 hover:bg-[#EFE8D7]" onClick={() => setMobileMenuOpen(false)}>
                  Home
                </Link>
                <Link href="/vendors" className="rounded-xl px-3 py-2.5 hover:bg-[#EFE8D7]" onClick={() => setMobileMenuOpen(false)}>
                  Vendors
                </Link>
                <Link href="/about" className="rounded-xl px-3 py-2.5 hover:bg-[#EFE8D7]" onClick={() => setMobileMenuOpen(false)}>
                  About Us
                </Link>
                <Link href="/contact" className="rounded-xl px-3 py-2.5 hover:bg-[#EFE8D7]" onClick={() => setMobileMenuOpen(false)}>
                  Contact
                </Link>
              </nav>
              <div className="mt-auto pt-4 border-t border-[#E8DFCB]">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F4D3D] py-3 text-sm font-semibold text-white"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Centered Container */}
      <main className="relative z-10 mx-auto max-w-[1220px] px-3.5 pb-12 pt-4 sm:px-6 lg:px-10 lg:pt-8">
        {!isSubmitted && (
          <>
            {/* Mobile / Tablet 7-Step Horizontal Progress Indicator (Always shows 1–7 simultaneously) */}
            <section
              aria-label="Vendor Registration Progress"
              className="mb-4 rounded-2xl border border-[#E7DFCD]/80 bg-[#FCF8EE]/88 px-2 py-3 shadow-xs backdrop-blur-sm lg:hidden"
            >
              <div className="mb-2.5 text-center text-[12px] font-semibold tracking-wide text-[#2F2B24]">
                Step {currentStep} of 7
              </div>
              <div className="relative">
                {/* Connecting horizontal line behind circles */}
                <div
                  aria-hidden="true"
                  className="absolute left-[7%] right-[7%] top-[14px] h-[2px] bg-[#DDD4C1]"
                />
                <div
                  aria-hidden="true"
                  className="absolute left-[7%] top-[14px] h-[2px] bg-[#0F4D3D] transition-all duration-300"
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
                                ? "bg-[#0F4D3D] text-white shadow-[0_3px_10px_rgba(15,77,61,0.32)] ring-2 ring-[#0F4D3D]/25"
                                : isCompleted
                                  ? "border-2 border-[#0F4D3D] bg-[#E8F2EC] text-[#0F4D3D]"
                                  : "border border-[#CEC3AE] bg-white text-[#5B554B]"
                            }`}
                          >
                            <span>{st.number}</span>
                            {isCompleted && (
                              <span
                                aria-hidden="true"
                                className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0F4D3D] text-white ring-1 ring-white"
                              >
                                <Check className="h-2.5 w-2.5 stroke-[3]" />
                              </span>
                            )}
                          </span>
                          <span
                            className={`mt-1.5 block w-full text-center text-[9px] leading-[1.12] sm:text-[10.5px] ${
                              isActive
                                ? "font-bold text-[#0F4D3D]"
                                : isCompleted
                                  ? "font-semibold text-[#1E4A3C]"
                                  : "font-medium text-[#5D574C]"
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
              <h1 className="font-display text-[36px] font-bold tracking-tight text-[#0F4D3D] leading-tight">
                Create Your Vendor Profile
              </h1>
              <p className="mt-1 text-[15px] text-[#353029]">
                Join Cloche and showcase your business to couples
              </p>
            </div>
          </>
        )}

        {/* Layout Body */}
        {isSubmitted ? (
          <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-[780px] items-center justify-center py-6">
            {children}
          </div>
        ) : (
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
            {/* Desktop Left Vertical 7-Step Progress Sidebar (Always shows 1–7 simultaneously) */}
            <aside
              aria-label="Registration Steps"
              className="hidden lg:block w-[255px] shrink-0 rounded-3xl border border-[#E7DFCD]/75 bg-[#FAF5EA]/72 p-4 backdrop-blur-md shadow-[0_8px_28px_rgba(32,27,20,0.06)]"
            >
              <nav aria-label="Vendor Registration Progress">
                <ol className="relative space-y-2.5">
                  <div
                    aria-hidden="true"
                    className="absolute bottom-5 left-[19px] top-5 w-[2px] bg-[#DDD4C1]"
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
                              ? "bg-[#0F4D3D] text-white shadow-[0_6px_16px_rgba(15,77,61,0.26)]"
                              : canNavigate
                                ? "hover:bg-[#EFE8D7]/80 text-[#26221C]"
                                : "text-[#4D473E] opacity-90 cursor-default"
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span
                              className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold transition-all ${
                                isActive
                                  ? "border border-white/80 bg-[#0F4D3D] text-white"
                                  : isCompleted
                                    ? "bg-[#0F4D3D] text-white"
                                    : "border border-[#CFC5B1] bg-white text-[#4A443B]"
                              }`}
                            >
                              {st.number}
                            </span>
                            <span
                              className={`truncate text-[13.5px] ${
                                isActive
                                  ? "font-semibold text-white"
                                  : isCompleted
                                    ? "font-semibold text-[#0F4D3D]"
                                    : "font-medium text-[#353029]"
                              }`}
                            >
                              {st.sidebarLabel}
                            </span>
                          </span>

                          {isCompleted && (
                            <span
                              aria-label="Completed"
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#DCECE2] text-[#0F4D3D]"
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
            <section className="flex-1 min-w-0 rounded-[26px] border border-[#E7DEC8] bg-[#FCF9F0]/94 p-5 shadow-[0_18px_48px_rgba(32,27,20,0.10)] backdrop-blur-md sm:p-7 lg:p-9">
              {children}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
