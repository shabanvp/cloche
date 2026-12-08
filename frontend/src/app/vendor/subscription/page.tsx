"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck, Star } from "lucide-react";
import { BottomNavBar } from "@/components/BottomNavBar";
import { fetchAuthenticatedVendorFromDb, getActiveVendorIdentity } from "@/lib/vendorStore";

export default function VendorSubscriptionPage() {
  const [businessName, setBusinessName] = useState("Your Business");
  const [currentPlan, setCurrentPlan] = useState("Registered Partner");

  useEffect(() => {
    const cached = getActiveVendorIdentity();
    if (cached) {
      if (cached.name || cached.boutique_name) setBusinessName(cached.name || cached.boutique_name);
      if (cached.plan) setCurrentPlan(cached.plan);
    }

    fetchAuthenticatedVendorFromDb().then((identity) => {
      if (identity) {
        if (identity.name || identity.boutique_name) setBusinessName(identity.name || identity.boutique_name);
        if (identity.plan) setCurrentPlan(identity.plan);
      }
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#FFFFFF] px-4 py-8 sm:px-8 max-w-4xl mx-auto space-y-6 font-sans pb-28">
      {/* Editorial Back Navigation & Heading */}
      <div className="space-y-3 pb-4 border-b border-[#0F4C45]/10">
        <Link
          href="/vendor"
          aria-label="Back to Dashboard"
          className="inline-flex items-center gap-2 rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#0F4C45] hover:border-[#C49A45] transition-colors cursor-pointer group"
        >
          <ArrowLeft className="w-4 h-4 text-[#C49A45] group-hover:-translate-x-0.5 transition-transform" />
          Back to Atelier
        </Link>
        <div>
          <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#C49A45]">
            Cloche Partner Membership
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#0F4C45] mt-1">
            Subscription &amp; Membership
          </h1>
          <p className="text-xs sm:text-sm font-normal text-[#0F4C45]/65 mt-1">
            Manage plan features, verified partner badge status, and membership tiers for {businessName} ({currentPlan}).
          </p>
        </div>
      </div>

      {/* Section 1 – Refined Editorial Active Membership Card */}
      <div className="rounded-2xl border border-[#C49A45]/40 border-t-2 border-t-[#C49A45] bg-[#FFFFFF] p-6 sm:p-8 relative overflow-hidden space-y-4">
        <ShieldCheck className="absolute -right-6 -bottom-6 w-40 h-40 text-[#0F4C45]/[0.04] pointer-events-none" />

        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-1.5 text-[#C49A45] text-[10.5px] font-medium uppercase tracking-[0.18em]">
            <Star className="w-3.5 h-3.5 fill-[#C49A45] text-[#C49A45]" />
            <span>Active Membership</span>
          </div>

          <h2 className="text-2xl sm:text-[28px] font-serif font-normal text-[#0F4C45]">
            Premium Partner Membership
          </h2>

          <p className="text-xs sm:text-sm font-normal text-[#0F4C45]/75 leading-relaxed max-w-xl">
            Your store is featured in premier category searches with a verified partner badge, unlimited leads, and priority couple enquiries.
          </p>

          <div className="pt-2">
            <button className="inline-flex items-center justify-center rounded-xl bg-[#0F4C45] hover:bg-[#0B3934] border border-[#C49A45]/40 text-[#FFFFFF] font-medium text-xs px-6 py-2.5 uppercase tracking-[0.14em] transition-colors cursor-pointer">
              Upgrade Membership
            </button>
          </div>
        </div>
      </div>

      {/* Section 2 & 3 – Balanced Tier Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#0F4C45]/12 space-y-4">
          <div>
            <span className="bg-[#FFFFFF] text-[#0F4C45]/70 border border-[#0F4C45]/15 text-[10px] font-medium uppercase tracking-[0.14em] px-3 py-1 rounded-full inline-block">
              Standard Vendor
            </span>
            <h3 className="text-xl font-serif font-medium text-[#0F4C45] mt-3">Standard Plan</h3>
            <p className="text-2xl font-serif font-normal text-[#0F4C45] mt-1">Free</p>
          </div>

          <ul className="space-y-3 text-xs font-normal text-[#0F4C45]/75 pt-4 border-t border-[#0F4C45]/10">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#C49A45] shrink-0" />
              <span>Basic Store Profile Listing</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#C49A45] shrink-0" />
              <span>Direct Customer Contact Display</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#C49A45] shrink-0" />
              <span>Standard Search Visibility</span>
            </li>
          </ul>
        </div>

        <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#C49A45]/55 space-y-4 relative">
          <span className="bg-[#0F4C45] text-[#FFFFFF] border border-[#C49A45]/40 text-[10px] font-medium uppercase tracking-[0.14em] px-3.5 py-1 rounded-full absolute -top-3 right-6">
            Current Plan
          </span>

          <div>
            <span className="bg-[#C49A45]/[0.10] text-[#0F4C45] border border-[#C49A45]/35 text-[10px] font-medium uppercase tracking-[0.14em] px-3 py-1 rounded-full inline-block">
              Premier Tier
            </span>
            <h3 className="text-xl font-serif font-medium text-[#0F4C45] mt-3">Premium Partner</h3>
            <p className="text-2xl font-serif font-normal text-[#0F4C45] mt-1">
              ₹12,499 <span className="text-xs font-sans font-normal text-[#0F4C45]/55">/ year</span>
            </p>
          </div>

          <ul className="space-y-3 text-xs font-normal text-[#0F4C45]/80 pt-4 border-t border-[#0F4C45]/10">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#C49A45] shrink-0" />
              <span>Verified Partner Gold Badge</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#C49A45] shrink-0" />
              <span>Top Tier Category Search Placement</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#C49A45] shrink-0" />
              <span>Unlimited Enquiries &amp; Bookings</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#C49A45] shrink-0" />
              <span>Dedicated Account Specialist Support</span>
            </li>
          </ul>
        </div>
      </div>

      <BottomNavBar activeTab="vendors" />
    </div>
  );
}
