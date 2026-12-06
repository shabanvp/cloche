"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, BriefcaseBusiness, Eye, EyeOff, Heart, Lock, Mail, Smartphone, UserRound } from "lucide-react";
import { signup } from "@/app/actions/auth";
import { AuthShell } from "@/components/AuthShell";
import { clearActiveVendorIdentity } from "@/lib/vendorStore";

export function SignupClient() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<"user" | "vendor">("user");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const t = (params.get("account_type") || params.get("type") || params.get("role") || "").toLowerCase();
      if (t === "vendor" || t === "partner") {
        setAccountType("vendor");
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg("");

    const formData = new FormData(e.currentTarget);
    formData.set("account_type", accountType);

    if (accountType === "vendor") {
      clearActiveVendorIdentity();
    }

    const res = await signup(formData);

    setIsSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
    } else {
      if (typeof window !== "undefined") {
        const nameVal = formData.get("name") as string;
        const emailVal = formData.get("email") as string;
        const phoneVal = formData.get("phone") as string;
        if (nameVal) localStorage.setItem("userName", nameVal.trim());
        if (emailVal) localStorage.setItem("userEmail", emailVal.trim().toLowerCase());
        if (phoneVal) localStorage.setItem("userPhone", phoneVal.trim());
      }
      if (accountType === "vendor") {
        window.location.href = "/vendor/register";
      } else {
        router.push("/login?registered=true");
      }
    }
  };

  return (
    <AuthShell
      activeTab="signup"
      subtitle={accountType === "vendor" ? "Partner With Cloche,\nShowcase Your Brand" : "Curated Luxury,\nTimeless Weddings"}
      footerText="Already have an account?"
      footerLink={accountType === "vendor" ? "/vendor/login" : "/login"}
      footerLinkLabel="Login"
    >
      <form className="space-y-3" onSubmit={handleSubmit}>
        <div
          role="radiogroup"
          aria-label="Account type"
          className="grid grid-cols-2 gap-2 rounded-[13px] border border-[#DDD3C5] bg-[#FBF7EF] p-1"
        >
          <button
            type="button"
            role="radio"
            aria-checked={accountType === "user"}
            onClick={() => {
              setAccountType("user");
              setErrorMsg("");
            }}
            className={`flex min-h-9 items-center justify-center gap-1.5 rounded-[10px] px-2.5 text-[12px] font-semibold transition-all ${accountType === "user"
              ? "bg-[#0F4C45] text-white shadow-sm"
              : "text-[#4B463E] hover:text-[#0F4C45]"
              }`}
          >
            <Heart className="h-3.5 w-3.5 shrink-0" />
            <span>Couple / Guest</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={accountType === "vendor"}
            onClick={() => {
              setAccountType("vendor");
              setErrorMsg("");
            }}
            className={`flex min-h-9 items-center justify-center gap-1.5 rounded-[10px] px-2.5 text-[12px] font-semibold transition-all ${accountType === "vendor"
              ? "bg-[#0F4C45] text-white shadow-sm"
              : "text-[#4B463E] hover:text-[#0F4C45]"
              }`}
          >
            <BriefcaseBusiness className="h-3.5 w-3.5 shrink-0" />
            <span>Vendor / Partner</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
            {errorMsg}
          </div>
        )}

        {accountType === "user" && (
          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#3E3A33]" htmlFor="fullname">
              Full Name
            </label>
            <div className="flex min-h-11 items-center gap-2.5 rounded-[13px] border border-[#D9CEBF] bg-[#FBF7EF] px-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-colors focus-within:border-[#0F4C45] focus-within:shadow-[0_0_0_3px_rgba(15,76,69,0.08)]">
              <UserRound className="h-4 w-4 shrink-0 text-[#8E7D62]" />
              <input
                id="fullname"
                name="name"
                type="text"
                required
                placeholder="Olivia Bennett"
                className="w-full bg-transparent text-[14px] text-[#1E1B16] outline-none placeholder:text-[#A79B8B]"
              />
            </div>
          </div>
        )}

        <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#3E3A33]" htmlFor="email">
            Email Address
          </label>
          <div className="flex min-h-11 items-center gap-2.5 rounded-[13px] border border-[#D9CEBF] bg-[#FBF7EF] px-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-colors focus-within:border-[#0F4C45] focus-within:shadow-[0_0_0_3px_rgba(15,76,69,0.08)]">
            <Mail className="h-4 w-4 shrink-0 text-[#8E7D62]" />
            <input
              id="email"
              name="email"
              type="email"
              required
              placeholder={accountType === "vendor" ? "studio@yourbusiness.com" : "olivia.bennett@gmail.com"}
              className="w-full bg-transparent text-[14px] text-[#1E1B16] outline-none placeholder:text-[#A79B8B]"
            />
          </div>
        </div>

        {accountType === "user" && (
          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#3E3A33]" htmlFor="phone">
              Mobile Number
            </label>
            <div className="flex min-h-11 items-center gap-2.5 rounded-[13px] border border-[#D9CEBF] bg-[#FBF7EF] px-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-colors focus-within:border-[#0F4C45] focus-within:shadow-[0_0_0_3px_rgba(15,76,69,0.08)]">
              <Smartphone className="h-4 w-4 shrink-0 text-[#8E7D62]" />
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                placeholder="+91 98765 43210"
                className="w-full bg-transparent text-[14px] text-[#1E1B16] outline-none placeholder:text-[#A79B8B]"
              />
            </div>
          </div>
        )}

        <div className="space-y-1">
          <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#3E3A33]" htmlFor="password">
            Password
          </label>
          <div className="flex min-h-11 items-center gap-2.5 rounded-[13px] border border-[#D9CEBF] bg-[#FBF7EF] px-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-colors focus-within:border-[#0F4C45] focus-within:shadow-[0_0_0_3px_rgba(15,76,69,0.08)]">
            <Lock className="h-4 w-4 shrink-0 text-[#8E7D62]" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              placeholder="••••••••••"
              className="w-full bg-transparent text-[14px] text-[#1E1B16] outline-none placeholder:text-[#A79B8B]"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-[#8E7D62] transition-colors hover:text-[#0F4C45]"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="relative mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-[13px] bg-[#0F4C45] px-4 font-semibold text-white shadow-[0_8px_20px_rgba(15,76,69,0.22)] transition-transform hover:bg-[#135951] active:scale-[0.99] disabled:opacity-70"
        >
          <span className="text-[15px]">
            {isSubmitting
              ? "Creating Account..."
              : accountType === "vendor"
                ? "Sign Up"
                : "Create Account"}
          </span>
          <ArrowRight className="h-4 w-4" />
        </button>

        {accountType === "user" && (
          <div className="pt-2 text-center">
            <Link href="/signup?account_type=vendor" onClick={(e) => { e.preventDefault(); setAccountType("vendor"); }} className="text-xs font-semibold text-[#0F4C45] hover:underline">
              Are you a vendor? Register your business
            </Link>
          </div>
        )}
      </form>
    </AuthShell>
  );
}
