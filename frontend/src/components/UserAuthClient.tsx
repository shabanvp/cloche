"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpenText,
  Bookmark,
  Eye,
  EyeOff,
  Heart,
  HelpCircle,
  Home,
  Image as ImageIcon,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Smartphone,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { login, signup } from "@/app/actions/auth";

export type UserAuthMode = "register" | "login";

interface UserAuthClientProps {
  initialMode?: UserAuthMode;
}

const SHARED_AUTH_BG = "/images/user-auth-bg.jpg";
const SHARED_FLORAL_ACCENT = "/images/user-dashboard-floral.jpg";

export function UserAuthClient({ initialMode = "register" }: UserAuthClientProps) {
  const [mode, setMode] = useState<UserAuthMode>(initialMode);
  const [requestedRole, setRequestedRole] = useState<"admin" | "customer">("customer");

  // Registration state
  const [fullName, setFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // UI feedback state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  // Resend verification fallback (preserved from LoginClient)
  const [resendEmail, setResendEmail] = useState("");
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const roleParam = (params.get("role") || "").toLowerCase();
    if (roleParam === "vendor" || roleParam === "partner") {
      window.location.href = "/vendor/login";
      return;
    }
    if (roleParam === "admin") {
      setRequestedRole("admin");
      setMode("login");
    }

    const modeParam = (params.get("mode") || "").toLowerCase();
    if (modeParam === "register" || modeParam === "signup") {
      setMode("register");
    } else if (modeParam === "login") {
      setMode("login");
    }

    if (params.get("registered") === "true") {
      setMode("login");
      setInfoMsg("Registration complete! Please log in to continue.");
    } else if (params.get("logout") === "success") {
      setMode("login");
      setInfoMsg("You have safely logged out of your Cloche account.");
    } else if (params.get("unauthorized") === "true") {
      setMode("login");
      setErrorMsg("Please log in to view your personal wedding dashboard.");
    }
  }, []);

  const switchMode = (nextMode: UserAuthMode) => {
    setMode(nextMode);
    setErrorMsg("");
    setInfoMsg("");
  };

  const resetUserStorageForNewSession = (u: {
    id?: string;
    name?: string;
    email?: string;
    phone?: string;
  }) => {
    if (typeof window === "undefined") return;
    try {
      const prevId = localStorage.getItem("userId") || "";
      if (prevId && u.id && prevId !== u.id) {
        localStorage.removeItem("cloche_wishlist");
        localStorage.removeItem("cloche_user_checklist");
        localStorage.removeItem("cloche_user_budget_items");
        localStorage.removeItem("cloche_user_total_budget");
      }
      localStorage.removeItem("userCity");
      localStorage.removeItem("weddingDate");
      if (u.id) localStorage.setItem("userId", String(u.id));
      if (u.name) localStorage.setItem("userName", String(u.name));
      if (u.email) localStorage.setItem("userEmail", String(u.email).toLowerCase());
      if (u.phone) localStorage.setItem("userPhone", String(u.phone));
    } catch {
      // ignore storage failures
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    if (!fullName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!regEmail.trim()) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.set("name", fullName.trim());
      formData.set("email", regEmail.trim().toLowerCase());
      formData.set("phone", phone.trim());
      formData.set("password", regPassword);
      formData.set("account_type", "user");

      const res = await signup(formData);
      if (!res?.success || res?.error) {
        setErrorMsg(res?.error || "Could not create account. Please try again.");
        setIsSubmitting(false);
        return;
      }

      const userObj = (res.user as any) || {};
      resetUserStorageForNewSession({
        id: userObj.id,
        name: userObj.fullName || userObj.name || fullName.trim(),
        email: userObj.email || regEmail.trim().toLowerCase(),
        phone: userObj.phone || phone.trim(),
      });

      window.location.href = "/user/dashboard";
    } catch {
      setErrorMsg("A connection error occurred while creating your account.");
      setIsSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.set("email", loginEmail.trim().toLowerCase());
      formData.set("password", loginPassword);
      formData.set("role", requestedRole);
      formData.set("rememberMe", String(rememberMe));

      const res = await login(formData);
      if (res && res.success) {
        const userObj = (res.user as any) || {};
        const activeRole = String(userObj.role || requestedRole).toLowerCase();

        resetUserStorageForNewSession({
          id: userObj.id,
          name: userObj.fullName || userObj.name,
          email: userObj.email || loginEmail.trim().toLowerCase(),
          phone: userObj.phone || "",
        });

        if (requestedRole === "admin" || activeRole === "admin" || activeRole === "super_admin") {
          window.location.href = "/admin";
        } else if (activeRole === "vendor" || activeRole === "partner") {
          window.location.href = "/vendor/dashboard";
        } else {
          window.location.href = "/user/dashboard";
        }
        return;
      }

      setErrorMsg(res?.error || "Invalid email or password. Please try again.");
      setIsSubmitting(false);
    } catch {
      setErrorMsg("An unexpected connection error occurred. Please try again.");
      setIsSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!resendEmail) return;
    setIsResending(true);
    setResendStatus(null);
    try {
      const res = await fetch("/api/v1/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resendEmail, role: requestedRole }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setResendStatus(data.message || "Verification link sent! Check your email.");
      } else {
        setResendStatus(data.error?.message || "Failed to resend verification email.");
      }
    } catch {
      setResendStatus("Network error. Please try again.");
    } finally {
      setIsResending(false);
    }
  };

  const inputShellCls =
    "flex min-h-[40px] md:min-h-[44px] items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 transition-colors focus-within:border-[#0F4C45] focus-within:bg-white shadow-[0_1px_2px_rgba(15,76,69,0.03)]";

  const renderFormContent = () => (
    <div className="space-y-2.5 md:space-y-3.5">
      {infoMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
          {infoMsg}
        </div>
      )}

      {errorMsg && (
        <div
          data-testid="auth-error-msg"
          className="rounded-xl border border-rose-200 bg-rose-50/95 px-3.5 py-2.5 text-xs font-medium text-rose-800 space-y-2"
        >
          <p>{errorMsg}</p>
          {errorMsg.includes("verify your email") && (
            <div className="pt-2 border-t border-rose-200/80 space-y-1.5">
              <div className="flex gap-1.5">
                <input
                  type="email"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 text-xs outline-none"
                />
                <button
                  type="button"
                  disabled={isResending || !resendEmail}
                  onClick={handleResendVerification}
                  className="px-3 py-1.5 rounded-lg bg-[#0F4C45] text-white text-xs font-semibold cursor-pointer"
                >
                  {isResending ? "Sending..." : "Resend"}
                </button>
              </div>
              {resendStatus && <p className="text-[11px] font-semibold text-[#0F4C45]">{resendStatus}</p>}
            </div>
          )}
        </div>
      )}

      {mode === "register" ? (
        <form data-testid="user-register-form" onSubmit={handleRegisterSubmit} className="space-y-2.5 md:space-y-3">
          <div className={inputShellCls}>
            <UserRound className="h-4 w-4 shrink-0 text-[#4B5563]" strokeWidth={1.7} />
            <input
              type="text"
              name="name"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name"
              aria-label="Full Name"
              className="w-full bg-transparent text-[13.5px] text-[#111827] outline-none placeholder:text-[#6B7280]"
            />
          </div>

          <div className={inputShellCls}>
            <Mail className="h-4 w-4 shrink-0 text-[#4B5563]" strokeWidth={1.7} />
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              placeholder="Email Address"
              aria-label="Email Address"
              className="w-full bg-transparent text-[13.5px] text-[#111827] outline-none placeholder:text-[#6B7280]"
            />
          </div>

          <div className={inputShellCls}>
            <Smartphone className="h-4 w-4 shrink-0 text-[#4B5563]" strokeWidth={1.7} />
            <input
              type="tel"
              name="phone"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Mobile Number"
              aria-label="Mobile Number"
              className="w-full bg-transparent text-[13.5px] text-[#111827] outline-none placeholder:text-[#6B7280]"
            />
          </div>

          <div className={inputShellCls}>
            <Lock className="h-4 w-4 shrink-0 text-[#4B5563]" strokeWidth={1.7} />
            <input
              type={showRegPassword ? "text" : "password"}
              name="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              placeholder="Password"
              aria-label="Password"
              className="w-full bg-transparent text-[13.5px] text-[#111827] outline-none placeholder:text-[#6B7280]"
            />
            <button
              type="button"
              onClick={() => setShowRegPassword((s) => !s)}
              aria-label={showRegPassword ? "Hide password" : "Show password"}
              className="text-[#6B7280] hover:text-[#0F4C45] cursor-pointer p-0.5"
            >
              {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            data-testid="register-submit-btn"
            className="w-full min-h-[44px] rounded-full bg-[#0F4C45] hover:bg-[#0B3B2D] text-white font-semibold text-[14px] tracking-wide flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(15,76,69,0.22)] transition-all disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <span>Register Now</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <div className="flex items-center gap-3 py-0.5">
            <div className="h-px flex-1 bg-[#E5E7EB]" />
            <span className="text-[11px] font-medium text-[#6B7280]">or</span>
            <div className="h-px flex-1 bg-[#E5E7EB]" />
          </div>

          <button
            type="button"
            data-testid="switch-to-login-btn"
            onClick={() => switchMode("login")}
            className="w-full min-h-[40px] rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-[#1F2937] text-[12.5px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer"
          >
            <span>Already have an account?</span>
            <span className="font-semibold text-[#0F4C45] underline underline-offset-2">Login</span>
          </button>

          <div className="text-center pt-0.5">
            <button
              type="button"
              onClick={() => setShowHowItWorks(true)}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#4B5563] hover:text-[#0F4C45] cursor-pointer"
            >
              <span>How Our Website Works?</span>
              <HelpCircle className="h-3.5 w-3.5 text-[#C8A96A]" />
            </button>
          </div>
        </form>
      ) : (
        <form data-testid="user-login-form" onSubmit={handleLoginSubmit} className="space-y-3.5">
          <div className={inputShellCls}>
            <Mail className="h-4 w-4 shrink-0 text-[#4B5563]" strokeWidth={1.7} />
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Email Address"
              aria-label="Email Address"
              className="w-full bg-transparent text-[13.5px] text-[#111827] outline-none placeholder:text-[#6B7280]"
            />
          </div>

          <div className={inputShellCls}>
            <Lock className="h-4 w-4 shrink-0 text-[#4B5563]" strokeWidth={1.7} />
            <input
              type={showLoginPassword ? "text" : "password"}
              name="password"
              required
              autoComplete="current-password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Password"
              aria-label="Password"
              className="w-full bg-transparent text-[13.5px] text-[#111827] outline-none placeholder:text-[#6B7280]"
            />
            <button
              type="button"
              onClick={() => setShowLoginPassword((s) => !s)}
              aria-label={showLoginPassword ? "Hide password" : "Show password"}
              className="text-[#6B7280] hover:text-[#0F4C45] cursor-pointer p-0.5"
            >
              {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 text-[12px] pt-0.5">
            <label className="inline-flex items-center gap-2 text-[#1F2937] font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[#D1D5DB] accent-[#0F4C45] cursor-pointer"
              />
              <span>Remember Me</span>
            </label>

            <Link
              href={requestedRole === "admin" ? "/forgot-password?role=admin" : "/forgot-password"}
              className="text-[#0F4C45] hover:text-[#0B3B2D] font-medium underline underline-offset-2"
            >
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            data-testid="login-submit-btn"
            className="w-full min-h-[44px] rounded-full bg-[#0F4C45] hover:bg-[#0B3B2D] text-white font-semibold text-[14px] tracking-wide flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(15,76,69,0.22)] transition-all disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <span>Login</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <div className="text-center pt-1">
            <button
              type="button"
              data-testid="switch-to-register-btn"
              onClick={() => switchMode("register")}
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#4B5563] cursor-pointer"
            >
              <span>Don&apos;t have an account?</span>
              <span className="font-semibold text-[#0F4C45] underline underline-offset-2">
                Register
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );

  return (
    <div className="max-md:fixed max-md:inset-0 max-md:h-dvh max-md:overflow-hidden max-md:overscroll-none md:min-h-screen w-full flex flex-col bg-white font-sans text-[#111827]">
      {/* Royal Green Auth Top Bar (Desktop & Mobile) */}
      <header className="relative z-20 shrink-0 flex items-center justify-between px-4 sm:px-8 lg:px-12 py-2.5 md:py-3.5 bg-[#0F4C45] text-white shadow-sm">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="relative flex items-center justify-center w-10 h-9 md:w-12 md:h-10">
            <img
              src="/logo.png"
              alt="Cloche Logo"
              className="w-full h-full object-contain scale-[1.7] origin-center"
            />
          </div>
          <span className="block font-display text-[20px] md:text-2xl lg:text-[28px] font-bold tracking-wide mt-0.5 md:mt-1 text-white">
            Cloche
          </span>
        </Link>

        <button
          type="button"
          onClick={() => switchMode(mode === "register" ? "login" : "register")}
          className="text-[13px] md:text-[14.5px] font-medium tracking-wide text-white hover:text-[#C8A96A] transition-colors cursor-pointer"
        >
          {mode === "register" ? "Login" : "Register"}
        </button>
      </header>

      {/* ═════════ DESKTOP / LAPTOP LAYOUT (md+) ═════════ */}
      <main className="hidden md:flex relative flex-1 items-center justify-center px-6 py-10 overflow-hidden bg-white">
        {/* Shared Wedding Floral Background Image (same across Registration & Login) */}
        <img
          src={SHARED_AUTH_BG}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center scale-105 blur-[3px]"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.45),rgba(15,76,69,0.52))]" />

        {/* Centered White Two-Column Card */}
        <div className="relative z-10 w-full max-w-[820px] rounded-[28px] border border-[#E5E7EB] bg-white/97 shadow-[0_24px_64px_rgba(15,76,69,0.22)] overflow-hidden backdrop-blur-md">
          {/* Subtle Floral Accents */}
          <img
            src={SHARED_FLORAL_ACCENT}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-multiply"
          />

          <div className="relative z-10 grid grid-cols-12 items-center">
            {/* Left Showcase Column */}
            <div className="col-span-5 p-8 lg:p-10 flex flex-col justify-between min-h-[430px] border-r border-[#E5E7EB]">
              <div className="text-center space-y-2.5">
                <h1
                  style={{ fontFamily: '"Times New Roman", Times, serif' }}
                  className="not-italic text-3xl lg:text-[34px] leading-tight font-semibold text-[#0F4C45]"
                >
                  {mode === "register" ? (
                    <>
                      Create Your
                      <br />
                      Account
                    </>
                  ) : (
                    "Welcome Back!"
                  )}
                </h1>
                <p className="text-[13px] leading-relaxed text-[#4B5563]">
                  {mode === "register"
                    ? "Join CLOCHE and explore the best wedding vendors"
                    : "Log in to continue your wedding journey with CLOCHE"}
                </p>

                <div className="flex items-center justify-center gap-2 pt-1">
                  <span className="h-px w-10 bg-[#C8A96A]/60" />
                  <Heart className="h-3.5 w-3.5 fill-[#C8A96A] text-[#C8A96A]" />
                  <span className="h-px w-10 bg-[#C8A96A]/60" />
                </div>

                {mode === "register" ? (
                  <p className="font-display italic text-[14px] text-[#0F4C45] pt-1">
                    Plan &bull; Dream &bull; Celebrate
                  </p>
                ) : (
                  <ul className="space-y-2.5 text-left pt-2 max-w-[220px] mx-auto text-[12.5px] font-medium text-[#1F2937]">
                    <li className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#0F4C45] text-white flex items-center justify-center shrink-0">
                        <Bookmark className="w-3 h-3" />
                      </span>
                      <span>Save your favourite vendors</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#0F4C45] text-white flex items-center justify-center shrink-0">
                        <ImageIcon className="w-3 h-3" />
                      </span>
                      <span>Keep your inspirations</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-[#0F4C45] text-white flex items-center justify-center shrink-0">
                        <UserRound className="w-3 h-3" />
                      </span>
                      <span>Manage your profile</span>
                    </li>
                  </ul>
                )}
              </div>

              {/* Subtle Soft Couple Portrait Motif at Bottom Left */}
              <div className="mt-5 mx-auto w-44 h-28 rounded-2xl overflow-hidden border border-[#C8A96A]/45 shadow-sm opacity-90">
                <img
                  src={SHARED_AUTH_BG}
                  alt="Cloche Wedding Couple"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>

            {/* Right Form Column */}
            <div className="col-span-7 p-8 lg:p-10">{renderFormContent()}</div>
          </div>
        </div>
      </main>

      {/* ═════════ MOBILE LAYOUT (< md) ═════════ */}
      <main className="md:hidden relative flex-1 min-h-0 flex flex-col bg-white overflow-hidden">
        {/* Top Shared Wedding Banner Image */}
        <div
          className={`relative w-full shrink-0 overflow-hidden bg-[#0F4C45] ${
            mode === "login"
              ? "h-[31dvh] min-h-[210px] max-h-[265px]"
              : "h-[21dvh] min-h-[155px] max-h-[195px]"
          }`}
        >
          <img
            src={SHARED_AUTH_BG}
            alt="Cloche Wedding Celebration"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-white/40" />
        </div>

        {/* Arched White Card Overlapping Banner */}
        <div className="relative z-10 -mt-6 flex-1 min-h-0 rounded-t-[32px] border-t-2 border-[#C8A96A]/65 bg-white px-5 pt-3.5 pb-3 flex flex-col justify-center overflow-hidden shadow-[0_-10px_30px_rgba(15,76,69,0.12)]">
          <div className="max-w-sm w-full mx-auto space-y-2.5">
            <div className="text-center space-y-1">
              <h1
                style={{ fontFamily: '"Times New Roman", Times, serif' }}
                className="not-italic text-[24px] leading-tight font-semibold text-[#0F4C45]"
              >
                {mode === "register" ? (
                  <>
                    Create Your
                    <br />
                    Account
                  </>
                ) : (
                  "Welcome Back!"
                )}
              </h1>
              <p className="text-[12px] leading-snug text-[#4B5563] max-w-[240px] mx-auto">
                {mode === "register"
                  ? "Join CLOCHE and explore the best wedding vendors"
                  : "Log in to continue your wedding journey with CLOCHE"}
              </p>

              <div className="flex items-center justify-center gap-2 pt-0.5">
                <span className="h-px w-10 bg-[#C8A96A]/60" />
                <Heart className="h-3 w-3 fill-[#C8A96A] text-[#C8A96A]" />
                <span className="h-px w-10 bg-[#C8A96A]/60" />
              </div>

              {mode === "register" && (
                <p className="font-display italic text-[12px] text-[#0F4C45]">
                  Plan &bull; Dream &bull; Celebrate
                </p>
              )}
            </div>

            {renderFormContent()}
          </div>
        </div>

        {/* Static Common Mobile Footer */}
        <nav
          aria-label="Mobile Bottom Navigation"
          className="shrink-0 z-20 flex h-[64px] items-center justify-around bg-[#0F4C45] px-2 pb-[max(7px,env(safe-area-inset-bottom))] pt-2 text-white shadow-[0_-8px_24px_rgba(0,0,0,0.16)]"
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
      </main>

      {/* How Our Website Works Modal */}
      {showHowItWorks && (
        <div
          onClick={() => setShowHowItWorks(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E7EB] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <h2 className="font-display text-lg font-bold text-[#0F4C45]">
                How CLOCHE Works
              </h2>
              <button
                type="button"
                onClick={() => setShowHowItWorks(false)}
                className="p-1.5 rounded-full hover:bg-[#F3F4F6] text-[#4B5563] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="space-y-2.5 text-xs sm:text-sm text-[#374151] leading-relaxed list-decimal pl-4">
              <li>Create your free account to unlock your personal wedding dashboard.</li>
              <li>Explore verified venues, photographers, studios, and wedding artisans.</li>
              <li>Save your favourite vendors, outfits, and inspirations in one place.</li>
              <li>Message vendors directly from your inbox to request availability and quotes.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowHowItWorks(false)}
              className="w-full py-2.5 rounded-full bg-[#0F4C45] hover:bg-[#0B3B2D] text-white text-xs font-semibold cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
