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
      className="relative flex-1 min-h-0 w-full bg-[#FAF8F2] overflow-x-hidden overflow-y-auto overscroll-contain font-sans flex flex-col"
    >
      {/* Scoped scroll lock & full remaining height fill strictly when vendor login page is mounted */}
      <style>{`
        html:has([data-vendor-login-page="true"]),
        body:has([data-vendor-login-page="true"]) {
          height: 100dvh !important;
          max-height: 100dvh !important;
          overflow: hidden !important;
          overscroll-behavior: none !important;
          background-color: #FAF8F2 !important;
        }
        body:has([data-vendor-login-page="true"]) .min-h-screen:has([data-vendor-login-page="true"]) {
          min-height: calc(100dvh - 60px) !important;
          background-color: #FAF8F2 !important;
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
      {/* Purely decorative subtle architectural & champagne-gold geometry (non-interactive) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 1440 860"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="clocheVendorLoginGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#C49A45" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#C49A45" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="clocheVendorLoginIvory" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EFE7D6" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#FAF8F2" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M90 860V320C90 190 195 95 320 95C445 95 550 190 550 320V860"
          fill="none"
          stroke="url(#clocheVendorLoginGold)"
          strokeWidth="1.2"
        />
        <path
          d="M135 860V345C135 235 218 148 320 148C422 148 505 235 505 345V860"
          fill="url(#clocheVendorLoginIvory)"
          stroke="url(#clocheVendorLoginGold)"
          strokeWidth="0.9"
        />
        <path
          d="M-40 690C240 610 560 720 980 655C1210 620 1350 560 1480 510"
          fill="none"
          stroke="url(#clocheVendorLoginGold)"
          strokeWidth="1.2"
        />
        <circle
          cx="1220"
          cy="230"
          r="240"
          fill="none"
          stroke="url(#clocheVendorLoginGold)"
          strokeWidth="1"
        />
        <path d="M1175 860C1255 775 1350 740 1440 725V860Z" fill="#0F4C45" opacity="0.92" />
        <path
          d="M1140 860C1235 760 1335 720 1440 702"
          fill="none"
          stroke="#C49A45"
          strokeWidth="1.3"
          opacity="0.55"
        />
      </svg>

      <div className="my-auto relative z-10 w-full max-w-[1120px] mx-auto px-4 py-3 sm:px-6 lg:px-12 lg:py-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,456px)] gap-3 sm:gap-5 lg:gap-14 items-center">
        {/* Editorial Intro Column */}
        <div className="text-center flex flex-col items-center max-w-[460px] mx-auto">
          <div className="lg:hidden mb-1.5 flex flex-col items-center text-[#0F4C45]">
            <svg className="w-6 h-6 text-[#C49A45] mb-0.5" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
              <path d="M16 3c3 4 3 9 0 13-3-4-3-9 0-13z" />
              <path d="M15 17C11 14 6 14 4 17c2 4 7 5 11 2z" opacity=".9" />
              <path d="M17 17c4-3 9-3 11 0-2 4-7 5-11 2z" opacity=".9" />
              <path d="M15.2 19h1.6v8h-1.6z" />
            </svg>
            <span className="font-serif text-[30px] leading-none font-bold tracking-tight">Cloche</span>
            <span className="text-[9.5px] font-medium uppercase tracking-[0.4em] text-[#9A762A] mt-1 pl-[0.4em]">
              PARTNER
            </span>
          </div>

          <div className="inline-flex items-center justify-center gap-2.5 text-[#C49A45] my-1 lg:my-2" aria-hidden="true">
            <span className="w-14 h-px bg-gradient-to-r from-transparent via-[#C49A45]/65 to-transparent" />
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 0.5L10.1 5.9L15.5 8L10.1 10.1L8 15.5L5.9 10.1L0.5 8L5.9 5.9Z" />
            </svg>
            <span className="w-14 h-px bg-gradient-to-r from-transparent via-[#C49A45]/65 to-transparent" />
          </div>

          <h1 className="font-serif text-[28px] sm:text-[36px] lg:text-[52px] leading-[1.08] font-bold text-[#0F4C45] tracking-[-0.01em]">
            Welcome Back
          </h1>

          <div className="text-[#C49A45] my-1 lg:my-2.5" aria-hidden="true">
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 0.5L10.1 5.9L15.5 8L10.1 10.1L8 15.5L5.9 10.1L0.5 8L5.9 5.9Z" />
            </svg>
          </div>

          <p className="text-[12.5px] sm:text-[14.5px] lg:text-[16px] text-[#5A625D] leading-snug lg:leading-relaxed max-w-[36ch]">
            Log in to manage your vendor profile, services, leads, and business dashboard.
          </p>

          <div className="hidden lg:block w-28 h-px mt-5 bg-gradient-to-r from-transparent via-[#C49A45]/65 to-transparent" aria-hidden="true" />
        </div>

        {/* Clean Elevated Login Card */}
        <form
          className="w-full max-w-[440px] lg:max-w-[456px] mx-auto bg-white/95 backdrop-blur-sm rounded-[20px] lg:rounded-[24px] border border-[#C49A45]/30 p-4 sm:p-7 lg:p-8 shadow-[0_14px_38px_rgba(15,76,69,0.07)]"
          onSubmit={handleSubmit}
        >
          {successMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#EAF1ED] border border-[#0F4C45]/20 text-[#0F4C45] text-xs sm:text-sm font-medium">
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
                className="text-[11px] font-semibold text-[#5A625D] uppercase tracking-[0.14em] block"
              >
                Email Address
              </label>
              <div className="flex items-center gap-2.5 h-[52px] rounded-xl border border-[#E4DEC8] bg-[#FFFEFA] px-3.5 focus-within:border-[#0F4C45] focus-within:bg-white focus-within:ring-3 focus-within:ring-[#0F4C45]/10 transition-all">
                <Mail className="w-[17px] h-[17px] text-[#6D746F] shrink-0" />
                <input
                  id="vendor-login-email"
                  name="email"
                  required
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full h-full bg-transparent text-[#1D2825] placeholder:text-[#8F8E84] focus:outline-none text-base lg:text-[14.5px]"
                  placeholder="vendor@example.com"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="vendor-login-password"
                className="text-[11px] font-semibold text-[#5A625D] uppercase tracking-[0.14em] block"
              >
                Password
              </label>
              <div className="flex items-center gap-2.5 h-[52px] rounded-xl border border-[#E4DEC8] bg-[#FFFEFA] px-3.5 focus-within:border-[#0F4C45] focus-within:bg-white focus-within:ring-3 focus-within:ring-[#0F4C45]/10 transition-all">
                <Lock className="w-[17px] h-[17px] text-[#6D746F] shrink-0" />
                <input
                  id="vendor-login-password"
                  name="password"
                  required
                  type={showPassword ? "text" : "password"}
                  className="w-full h-full bg-transparent text-[#1D2825] placeholder:text-[#8F8E84] focus:outline-none text-base lg:text-[14.5px]"
                  placeholder="Password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-[#6E716A] hover:text-[#0F4C45] hover:bg-[#0F4C45]/5 transition-colors cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex justify-end pt-1">
                <Link
                  href="/forgot-password?role=vendor"
                  className="text-xs text-[#0F4C45] font-semibold underline underline-offset-3 hover:text-[#0C3D38]"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="relative w-full h-[52px] bg-[#0F4C45] text-white rounded-xl font-semibold text-[15px] hover:bg-[#0C3D38] active:scale-[0.99] transition-all shadow-[0_8px_20px_rgba(15,76,69,0.18)] tracking-wide disabled:opacity-50 mt-2 cursor-pointer flex items-center justify-center"
            >
              <span>{isSubmitting ? "Logging in..." : "Log In"}</span>
              <ArrowRight className="w-[18px] h-[18px] absolute right-4" />
            </button>

            <div className="pt-4 mt-2 border-t border-[#C49A45]/20 text-center space-y-2.5">
              <p className="text-xs text-[#67665D]">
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
