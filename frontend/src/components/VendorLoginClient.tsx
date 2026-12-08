"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { login } from "@/app/actions/auth";
import { clearActiveVendorIdentity } from "@/lib/vendorStore";

export function VendorLoginClient() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("registered") === "true" || params.get("status") === "registered") {
        setSuccessMsg("Registration successful! Your vendor account is active. Log in below to access your portal.");
      }
      const emailParam = params.get("email");
      if (emailParam) {
        setEmailInput(emailParam);
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg("");

    // Clear any stale cached identity before authenticating new user
    clearActiveVendorIdentity();

    const formData = new FormData(e.currentTarget);
    formData.append("role", "vendor");

    const res = await login(formData);

    setIsSubmitting(false);

    if (res?.error) {
      setErrorMsg(res.error);
    } else {
      window.location.href = (res as any)?.redirectTo || "/vendor/dashboard";
    }
  };

  return (
    <main
      data-vendor-login-page="true"
      className="relative flex-1 min-h-0 w-full bg-white overflow-x-hidden overflow-y-auto overscroll-contain font-sans flex flex-col"
    >
      {/* Scoped scroll lock & full remaining height fill strictly when vendor login page is mounted */}
      <style>{`
        html:has([data-vendor-login-page="true"]),
        body:has([data-vendor-login-page="true"]) {
          height: 100dvh !important;
          max-height: 100dvh !important;
          overflow: hidden !important;
          overscroll-behavior: none !important;
          background-color: #FFFFFF !important;
        }
        body:has([data-vendor-login-page="true"]) .min-h-screen:has([data-vendor-login-page="true"]) {
          min-height: calc(100dvh - 60px) !important;
          background-color: #FFFFFF !important;
          display: flex !important;
          flex-direction: column !important;
          width: 100% !important;
        }
        @media (min-width: 768px) {
          body:has([data-vendor-login-page="true"]) .min-h-screen:has([data-vendor-login-page="true"]) {
            min-height: calc(100dvh - 125px) !important;
          }
        }
        body:has([data-vendor-login-page="true"]) .min-h-screen:has([data-vendor-login-page="true"]) > main {
          flex: 1 1 auto !important;
          display: flex !important;
          flex-direction: column !important;
          width: 100% !important;
        }
        main[data-vendor-login-page="true"] {
          flex: 1 1 auto !important;
          display: flex !important;
          flex-direction: column !important;
          width: 100% !important;
        }
      `}</style>
      {/* Decorative Royal Green & Gold Wedding Graphics over Clean White Background (Non-Interactive) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 1440 860"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="clocheVendorLoginGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#C8A96A" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#C8A96A" stopOpacity="0.22" />
          </linearGradient>
          <linearGradient id="clocheVendorLoginArch" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0F4C45" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Wedding Mandap Arch Framing Editorial Side */}
        <path
          d="M90 860V320C90 190 195 95 320 95C445 95 550 190 550 320V860"
          fill="none"
          stroke="url(#clocheVendorLoginGold)"
          strokeWidth="1.5"
        />
        <path
          d="M135 860V345C135 235 218 148 320 148C422 148 505 235 505 345V860"
          fill="url(#clocheVendorLoginArch)"
          stroke="url(#clocheVendorLoginGold)"
          strokeWidth="1.2"
        />
        {/* Mandap Arch Floral Lotus Crest */}
        <g transform="translate(320,95)" fill="none" stroke="#C8A96A" strokeWidth="1.2" opacity="0.65">
          <path d="M0-22 C6-10 6 0 0 8 C-6 0 -6-10 0-22Z" fill="#C8A96A" fillOpacity="0.18" />
          <path d="M-2-8 C-14-14 -20-6 -12 4 C-6 2 -2-2 -2-8Z" fill="#0F4C45" fillOpacity="0.12" />
          <path d="M2-8 C14-14 20-6 12 4 C6 2 2-2 2-8Z" fill="#0F4C45" fillOpacity="0.12" />
        </g>

        {/* Hanging Wedding Bell Ornament */}
        <g transform="translate(612, 0)" fill="none" stroke="#C8A96A" strokeLinecap="round" strokeLinejoin="round" opacity="0.72">
          <line x1="0" y1="0" x2="0" y2="96" strokeWidth="1.4" />
          <circle cx="0" cy="102" r="5" strokeWidth="1.4" />
          <path d="M0 108 C-18 112 -24 134 -28 158 C-30 166 -35 170 -38 174 H38 C35 170 30 166 28 158 C24 134 18 112 0 108Z" fill="#FFFFFF" strokeWidth="1.6" />
          <path d="M-22 158 H22" strokeWidth="1" opacity="0.75" />
          <circle cx="0" cy="180" r="4.5" fill="#C8A96A" fillOpacity="0.45" strokeWidth="1.3" />
        </g>

        {/* Top-Left Botanical Wedding Leaves */}
        <g fill="#0F4C45" opacity="0.14">
          <path d="M-10 120 Q45 140 85 185 Q38 190 -10 150 Z" />
          <path d="M12 75 Q68 95 96 142 Q52 142 12 105 Z" />
          <path d="M40 28 Q90 60 112 108 Q68 104 40 60 Z" />
          <path d="M-8 178 Q42 195 72 238 Q30 238 -8 205 Z" />
        </g>
        <path d="M-20 40 Q70 140 125 265" fill="none" stroke="#C8A96A" strokeWidth="1.3" opacity="0.52" />

        {/* Top-Right Botanical Floral Silhouette & Gold Concentric Rings */}
        <circle cx="1220" cy="230" r="240" fill="none" stroke="url(#clocheVendorLoginGold)" strokeWidth="1.2" />
        <circle cx="1220" cy="230" r="190" fill="none" stroke="url(#clocheVendorLoginGold)" strokeWidth="0.8" />
        <g fill="#0F4C45" opacity="0.12">
          <path d="M1455 95 Q1390 118 1350 168 Q1405 172 1455 128 Z" />
          <path d="M1440 42 Q1375 70 1345 118 Q1396 118 1440 72 Z" />
          <path d="M1452 152 Q1398 175 1372 218 Q1418 220 1452 182 Z" />
        </g>

        {/* Interlocking Gold Wedding Rings + Floral Sprig (Lower-Left) */}
        <g transform="translate(175, 738)">
          <circle cx="-22" cy="0" r="34" fill="none" stroke="#C8A96A" strokeWidth="3.2" opacity="0.62" />
          <circle cx="24" cy="6" r="34" fill="none" stroke="#C8A96A" strokeWidth="3.2" opacity="0.72" />
          <polygon points="24,-34 30,-26 24,-20 18,-26" fill="#0F4C45" opacity="0.7" stroke="#C8A96A" strokeWidth="1" />
          <path d="M-76 26 Q-45 4 -14 26 Q-45 38 -76 26 Z" fill="#0F4C45" opacity="0.16" />
          <path d="M62 28 Q92 8 118 28 Q90 40 62 28 Z" fill="#0F4C45" opacity="0.14" />
        </g>

        {/* Sweeping Gold Ribbons & Royal Green Corner Drape */}
        <path
          d="M-40 690C240 610 560 720 980 655C1210 620 1350 560 1480 510"
          fill="none"
          stroke="url(#clocheVendorLoginGold)"
          strokeWidth="1.4"
        />
        <path
          d="M-20 735C290 665 610 770 1040 705C1260 670 1380 620 1480 580"
          fill="none"
          stroke="url(#clocheVendorLoginGold)"
          strokeWidth="0.9"
        />
        <path d="M1175 860C1255 775 1350 740 1440 725V860Z" fill="#0F4C45" opacity="0.95" />
        <path
          d="M1140 860C1235 760 1335 720 1440 702"
          fill="none"
          stroke="#C8A96A"
          strokeWidth="1.8"
          opacity="0.78"
        />
      </svg>

      {/* Mobile-Visible Top-Corner Wedding Botanical & Bell Flourishes (Behind Form) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 h-28 w-28 lg:hidden opacity-75"
        viewBox="0 0 120 120"
      >
        <g fill="none" stroke="#C8A96A" strokeLinecap="round" strokeLinejoin="round">
          <line x1="78" y1="0" x2="78" y2="26" strokeWidth="1.2" />
          <path d="M78 28 C68 31 64 43 62 56 H94 C92 43 88 31 78 28Z" fill="#FFFFFF" strokeWidth="1.3" />
          <circle cx="78" cy="60" r="2.6" fill="#C8A96A" />
        </g>
        <path d="M120 12 Q88 26 78 52 Q105 52 120 30 Z" fill="#0F4C45" opacity="0.14" />
        <path d="M120 42 Q94 56 88 78 Q110 78 120 58 Z" fill="#0F4C45" opacity="0.12" />
      </svg>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-24 w-32 lg:hidden opacity-80"
        viewBox="0 0 140 100"
      >
        <circle cx="34" cy="70" r="14" fill="none" stroke="#C8A96A" strokeWidth="1.8" opacity="0.65" />
        <circle cx="52" cy="72" r="14" fill="none" stroke="#C8A96A" strokeWidth="1.8" opacity="0.75" />
        <path d="M0 100 C24 76 58 72 95 100 Z" fill="#0F4C45" opacity="0.14" />
      </svg>

      <div className="my-auto relative z-10 w-full max-w-[1120px] mx-auto px-4 py-3 sm:px-6 lg:px-12 lg:py-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,456px)] gap-3 sm:gap-5 lg:gap-14 items-center">
        {/* Editorial Intro Column */}
        <div className="text-center flex flex-col items-center max-w-[460px] mx-auto">
          <div className="lg:hidden mb-1.5 flex flex-col items-center text-[#0F4C45]">
            <svg className="w-6 h-6 text-[#C8A96A] mb-0.5" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
              <path d="M16 3c3 4 3 9 0 13-3-4-3-9 0-13z" />
              <path d="M15 17C11 14 6 14 4 17c2 4 7 5 11 2z" opacity=".9" />
              <path d="M17 17c4-3 9-3 11 0-2 4-7 5-11 2z" opacity=".9" />
              <path d="M15.2 19h1.6v8h-1.6z" />
            </svg>
            <span className="font-serif text-[30px] leading-none font-bold tracking-tight">Cloche</span>
            <span className="text-[9.5px] font-medium uppercase tracking-[0.4em] text-[#C8A96A] mt-1 pl-[0.4em]">
              PARTNER
            </span>
          </div>

          <div className="inline-flex items-center justify-center gap-2.5 text-[#C8A96A] my-1 lg:my-2" aria-hidden="true">
            <span className="w-14 h-px bg-gradient-to-r from-transparent via-[#C8A96A]/65 to-transparent" />
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 0.5L10.1 5.9L15.5 8L10.1 10.1L8 15.5L5.9 10.1L0.5 8L5.9 5.9Z" />
            </svg>
            <span className="w-14 h-px bg-gradient-to-r from-transparent via-[#C8A96A]/65 to-transparent" />
          </div>

          <h1 className="font-serif text-[28px] sm:text-[36px] lg:text-[52px] leading-[1.08] font-bold text-[#0F4C45] tracking-[-0.01em]">
            Welcome Back
          </h1>

          <div className="text-[#C8A96A] my-1 lg:my-2.5" aria-hidden="true">
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 0.5L10.1 5.9L15.5 8L10.1 10.1L8 15.5L5.9 10.1L0.5 8L5.9 5.9Z" />
            </svg>
          </div>

          <p className="text-[12.5px] sm:text-[14.5px] lg:text-[16px] text-[#4B5563] leading-snug lg:leading-relaxed max-w-[36ch]">
            Log in to manage your vendor profile, services, leads, and business dashboard.
          </p>

          <div className="hidden lg:block w-28 h-px mt-5 bg-gradient-to-r from-transparent via-[#C8A96A]/65 to-transparent" aria-hidden="true" />
        </div>

        {/* Clean Elevated Login Card */}
        <form
          className="w-full max-w-[440px] lg:max-w-[456px] mx-auto bg-white rounded-[20px] lg:rounded-[24px] border border-[#C8A96A]/45 p-4 sm:p-7 lg:p-8 shadow-[0_14px_38px_rgba(15,76,69,0.08)]"
          onSubmit={handleSubmit}
        >
          {successMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#0F4C45]/5 border border-[#0F4C45]/20 text-[#0F4C45] text-xs sm:text-sm font-medium">
              {successMsg}
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
              {errorMsg}
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="vendor-login-email"
                className="text-[11px] font-semibold text-[#4B5563] uppercase tracking-[0.14em] block"
              >
                Email Address
              </label>
              <div className="flex items-center gap-2.5 h-[52px] rounded-xl border border-[#E5E7EB] bg-white px-3.5 focus-within:border-[#0F4C45] focus-within:bg-white focus-within:ring-3 focus-within:ring-[#0F4C45]/10 transition-all">
                <Mail className="w-[17px] h-[17px] text-[#6B7280] shrink-0" />
                <input
                  id="vendor-login-email"
                  name="email"
                  required
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full h-full bg-transparent text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none text-base lg:text-[14.5px]"
                  placeholder="vendor@example.com"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="vendor-login-password"
                className="text-[11px] font-semibold text-[#4B5563] uppercase tracking-[0.14em] block"
              >
                Password
              </label>
              <div className="flex items-center gap-2.5 h-[52px] rounded-xl border border-[#E5E7EB] bg-white px-3.5 focus-within:border-[#0F4C45] focus-within:bg-white focus-within:ring-3 focus-within:ring-[#0F4C45]/10 transition-all">
                <Lock className="w-[17px] h-[17px] text-[#6B7280] shrink-0" />
                <input
                  id="vendor-login-password"
                  name="password"
                  required
                  type={showPassword ? "text" : "password"}
                  className="w-full h-full bg-transparent text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none text-base lg:text-[14.5px]"
                  placeholder="Password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#0F4C45] hover:bg-[#0F4C45]/5 transition-colors cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex justify-end pt-1">
                <Link
                  href="/forgot-password?role=vendor"
                  className="text-xs text-[#0F4C45] font-semibold underline underline-offset-3 hover:text-[#0B3B2D]"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="relative w-full h-[52px] bg-[#0F4C45] text-white rounded-xl font-semibold text-[15px] hover:bg-[#0B3B2D] active:scale-[0.99] transition-all shadow-[0_8px_20px_rgba(15,76,69,0.18)] tracking-wide disabled:opacity-50 mt-2 cursor-pointer flex items-center justify-center"
            >
              <span>{isSubmitting ? "Logging in..." : "Log In"}</span>
              <ArrowRight className="w-[18px] h-[18px] absolute right-4" />
            </button>

            <div className="pt-4 mt-2 border-t border-[#E5E7EB] text-center space-y-2.5">
              <p className="text-xs text-[#4B5563]">
                Are you a new vendor partner?{" "}
                <a href="/partner?tab=register" className="text-[#0F4C45] font-bold underline underline-offset-3">
                  Register Business
                </a>
              </p>
              <p className="text-xs text-[#67665D]">
                Are you a customer?{" "}
                <Link href="/login" className="text-[#0F4C45] font-bold underline underline-offset-3">
                  Customer Login
                </Link>
              </p>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
