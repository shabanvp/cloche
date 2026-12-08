"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Tag,
  Plus,
  Search,
  CheckCircle2,
  Crown,
  ChevronRight,
  Layers,
  BarChart3,
  Settings as SettingsIcon,
  Zap,
  Gift,
  Copy,
  Edit3,
  Trash2,
  Sparkles,
} from "lucide-react";
import {
  VendorOffer,
  OfferType,
  OfferStatus,
  CouponCode,
  getVendorOffers,
  loadVendorOffersFromDb,
  saveVendorOffer,
  deleteVendorOffer,
  getVendorCoupons,
  saveVendorCoupon,
  deleteVendorCoupon,
} from "@/lib/vendorOffersStore";
import { fetchAuthenticatedVendorFromDb } from "@/lib/vendorStore";
import { BottomNavBar } from "@/components/BottomNavBar";

function VendorOffersContent() {
  const [vendorId, setVendorId] = useState<string>("");
  const [offers, setOffers] = useState<VendorOffer[]>([]);
  const [coupons, setCoupons] = useState<CouponCode[]>([]);
  const [activeTab, setActiveTab] = useState<"overview" | "offers" | "coupons" | "flash" | "analytics" | "settings">("overview");

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OfferStatus>("all");

  // Wizard Modal state
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form State
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState<OfferType>("percentage");
  const [formDiscountType, setFormDiscountType] = useState<"percentage" | "flat" | "complimentary">("percentage");
  const [formDiscountVal, setFormDiscountVal] = useState("15");
  const [formCouponCode, setFormCouponCode] = useState("");
  const [formBanner, setFormBanner] = useState("");
  const [formStatus, setFormStatus] = useState<OfferStatus>("active");
  const [formStartDate, setFormStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [formEndDate, setFormEndDate] = useState("2026-12-31");
  const [formIsFeatured, setFormIsFeatured] = useState(false);
  const [formIsFlashSale, setFormIsFlashSale] = useState(false);
  const [formTerms, setFormTerms] = useState("Applicable on direct bookings. Subject to availability.");

  // Coupon modal state
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [coupCode, setCoupCode] = useState("");
  const [coupDiscount, setCoupDiscount] = useState("10% OFF");
  const [coupMinVal, setCoupMinVal] = useState(50000);
  const [coupMaxUses, setCoupMaxUses] = useState(50);
  const [coupExpires, setCoupExpires] = useState("2026-12-31");

  useEffect(() => {
    loadVendorData();
  }, []);

  const loadVendorData = async () => {
    const active = await fetchAuthenticatedVendorFromDb();
    if (active && active.id) {
      setVendorId(active.id);
      refreshData(active.id);
    }
  };

  const refreshData = async (vId?: string) => {
    const targetId = vId || vendorId;
    if (!targetId) return;
    setOffers(getVendorOffers(targetId));
    const dbOffers = await loadVendorOffersFromDb(targetId);
    setOffers(dbOffers);
    setCoupons(getVendorCoupons(targetId));
  };

  useEffect(() => {
    const handleUpdate = () => refreshData();
    window.addEventListener("cloche_offers_updated", handleUpdate);
    window.addEventListener("cloche_vendor_updated", handleUpdate);
    return () => {
      window.removeEventListener("cloche_offers_updated", handleUpdate);
      window.removeEventListener("cloche_vendor_updated", handleUpdate);
    };
  }, [vendorId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const activeOffers = offers.filter((o) => o.status === "active");
  const upcomingOffers = offers.filter((o) => o.status === "scheduled");
  const expiredOffers = offers.filter((o) => o.status === "expired");
  const totalRedemptions = offers.reduce((acc, o) => acc + (o.currentRedemptions || 0), 0);
  const totalViews = offers.reduce((acc, o) => acc + (o.analytics?.views || 0), 0);

  const filteredOffers = offers.filter((o) => {
    const matchesSearch = o.name.toLowerCase().includes(searchQuery.toLowerCase()) || (o.couponCode && o.couponCode.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === "all" || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const resetWizardForm = () => {
    setEditingOfferId(null);
    setFormName("");
    setFormType("percentage");
    setFormDiscountType("percentage");
    setFormDiscountVal("15");
    setFormCouponCode("");
    setFormBanner("https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80");
    setFormStatus("active");
    setFormStartDate(new Date().toISOString().split("T")[0]);
    setFormEndDate("2026-12-31");
    setFormIsFeatured(false);
    setFormIsFlashSale(false);
    setFormTerms("Applicable on direct bookings.");
  };

  const handleEditOffer = (offer: VendorOffer) => {
    setEditingOfferId(offer.id);
    setFormName(offer.name);
    setFormType(offer.type);
    setFormDiscountType(offer.discountType);
    setFormDiscountVal(offer.discountValue);
    setFormCouponCode(offer.couponCode || "");
    setFormBanner(offer.banner || "");
    setFormStatus(offer.status);
    setFormStartDate(offer.startDate);
    setFormEndDate(offer.endDate);
    setFormIsFeatured(offer.isFeatured);
    setFormIsFlashSale(offer.isFlashSale);
    setFormTerms(offer.termsAndConditions || "");
    setIsWizardOpen(true);
  };

  const handleSaveOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert("Please enter an offer name");
      return;
    }

    saveVendorOffer({
      id: editingOfferId || undefined,
      vendorId,
      name: formName.trim(),
      type: formType,
      discountType: formDiscountType,
      discountValue: formDiscountVal,
      packageIds: ["all"],
      couponCode: formCouponCode.trim().toUpperCase(),
      banner: formBanner,
      status: formStatus,
      startDate: formStartDate,
      endDate: formEndDate,
      ctaText: "Claim Offer",
      isFeatured: formIsFeatured,
      isFlashSale: formIsFlashSale,
      termsAndConditions: formTerms,
    });

    setIsWizardOpen(false);
    showToast(editingOfferId ? "✓ Offer updated successfully!" : "✓ New offer published successfully!");
    refreshData();
  };

  const handleSaveCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupCode.trim()) return;

    saveVendorCoupon({
      vendorId,
      code: coupCode.trim(),
      discountDisplay: coupDiscount,
      minBookingValue: Number(coupMinVal),
      maxUses: Number(coupMaxUses),
      expiresAt: coupExpires,
      status: "active",
    });

    setIsCouponModalOpen(false);
    setCoupCode("");
    showToast("✓ Coupon code created successfully!");
    refreshData();
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0F4C45] p-4 sm:p-8 space-y-8 font-sans pb-28">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-[150] bg-[#0F4C45] text-[#FFFFFF] px-5 py-3 rounded-xl shadow-[0_8px_24px_rgba(15,76,69,0.16)] border border-[#C49A45]/40 flex items-center gap-2 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4 text-[#C49A45] shrink-0" />
          <span className="text-xs font-medium">{toastMessage}</span>
        </div>
      )}

      {/* HEADER BAR */}
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#FFFFFF] p-6 sm:p-7 rounded-2xl border border-[#C49A45]/25 border-t-2 border-t-[#C49A45] shadow-[0_1px_3px_rgba(15,76,69,0.04)]">
        <div className="space-y-1.5">
          <Link
            href="/vendor"
            aria-label="Back to Dashboard"
            className="bg-[#FFFFFF] hover:bg-[#0F4C45]/5 text-[#0F4C45] p-2 rounded-xl border border-[#C49A45]/30 transition-colors inline-flex items-center justify-center cursor-pointer group mb-1"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#0F4C45]/5 border border-[#C49A45]/30 text-[#0F4C45] text-[10px] font-medium uppercase tracking-[0.2em] flex items-center gap-1.5">
              <Tag className="w-3 h-3 text-[#C49A45]" /> Offers & Promotions Engine
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#0F4C45] font-medium tracking-tight">Offers & Promotions</h1>
          <p className="text-xs text-[#0F4C45]/70">
            Create promotional discounts, flash sales, and coupon codes to boost customer booking conversions.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            type="button"
            onClick={() => {
              resetWizardForm();
              setIsWizardOpen(true);
            }}
            className="w-full md:w-auto bg-[#0F4C45] hover:bg-[#0B3934] text-[#FFFFFF] font-medium text-xs px-5 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#C49A45]" />
            <span>+ Create Offer</span>
          </button>
        </div>
      </div>

      {/* DASHBOARD ANALYTICS CARDS */}
      <div className="max-w-6xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#0F4C45]/10 shadow-[0_1px_3px_rgba(15,76,69,0.03)] space-y-1">
          <p className="text-[10px] font-medium text-[#0F4C45]/60 uppercase tracking-[0.18em]">Active Offers</p>
          <p className="text-2xl font-serif font-normal text-[#0F4C45] tabular-nums">{activeOffers.length}</p>
        </div>
        <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#0F4C45]/10 shadow-[0_1px_3px_rgba(15,76,69,0.03)] space-y-1">
          <p className="text-[10px] font-medium text-[#0F4C45]/60 uppercase tracking-[0.18em]">Upcoming</p>
          <p className="text-2xl font-serif font-normal text-[#C49A45] tabular-nums">{upcomingOffers.length}</p>
        </div>
        <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#0F4C45]/10 shadow-[0_1px_3px_rgba(15,76,69,0.03)] space-y-1">
          <p className="text-[10px] font-medium text-[#0F4C45]/60 uppercase tracking-[0.18em]">Expired</p>
          <p className="text-2xl font-serif font-normal text-[#0F4C45]/55 tabular-nums">{expiredOffers.length}</p>
        </div>
        <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#0F4C45]/10 shadow-[0_1px_3px_rgba(15,76,69,0.03)] space-y-1">
          <p className="text-[10px] font-medium text-[#0F4C45]/60 uppercase tracking-[0.18em]">Active Coupons</p>
          <p className="text-2xl font-serif font-normal text-[#0F4C45] tabular-nums">{coupons.length}</p>
        </div>
        <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#0F4C45]/10 shadow-[0_1px_3px_rgba(15,76,69,0.03)] space-y-1">
          <p className="text-[10px] font-medium text-[#0F4C45]/60 uppercase tracking-[0.18em]">Total Redemptions</p>
          <p className="text-2xl font-serif font-normal text-[#0F4C45] tabular-nums">{totalRedemptions}</p>
        </div>
        <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#0F4C45]/10 shadow-[0_1px_3px_rgba(15,76,69,0.03)] space-y-1">
          <p className="text-[10px] font-medium text-[#0F4C45]/60 uppercase tracking-[0.18em]">Offer Views</p>
          <p className="text-2xl font-serif font-normal text-[#C49A45] tabular-nums">{totalViews}</p>
        </div>
      </div>

      {/* DASHBOARD TABS */}
      <div className="max-w-6xl mx-auto bg-[#FFFFFF] rounded-2xl p-6 border border-[#0F4C45]/12 shadow-[0_1px_3px_rgba(15,76,69,0.03)] space-y-6">
        <div className="flex gap-2 overflow-x-auto border-b border-[#C49A45]/20 pb-3 hide-scrollbar">
          {[
            { id: "overview", label: "Overview", icon: Layers },
            { id: "offers", label: `Offers (${offers.length})`, icon: Tag },
            { id: "coupons", label: `Coupons (${coupons.length})`, icon: Gift },
            { id: "flash", label: "Flash Sales", icon: Zap },
            { id: "analytics", label: "Analytics", icon: BarChart3 },
            { id: "settings", label: "Settings", icon: SettingsIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#0F4C45] text-[#FFFFFF] border border-[#0F4C45]"
                    : "bg-[#FFFFFF] text-[#0F4C45]/70 border border-transparent hover:border-[#C49A45]/30 hover:text-[#0F4C45]"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-[#C49A45]" : "text-[#C49A45]"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Featured Ribbon Banner Snapshot */}
              {(() => {
                const featuredOfferItem = offers.find((o) => o.isFeatured) || offers[0];
                return (
                  <div className="md:col-span-2 bg-[#0F4C45] text-[#FFFFFF] p-6 rounded-2xl border border-[#C49A45]/35 space-y-4 relative overflow-hidden">
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-[#FFFFFF]/10 border border-[#C49A45]/45 text-[#FFFFFF] text-[10px] font-medium uppercase tracking-[0.18em] flex items-center gap-1.5">
                        <Crown className="w-3 h-3 text-[#C49A45]" /> Storefront Hero Ribbon
                      </span>
                    </div>

                    {featuredOfferItem ? (
                      <>
                        <h3 className="font-serif text-2xl font-medium text-[#FFFFFF]">
                          {featuredOfferItem.name} ({featuredOfferItem.discountType === "percentage" ? `${featuredOfferItem.discountValue}% OFF` : featuredOfferItem.discountValue})
                        </h3>
                        <p className="text-xs text-[#FFFFFF]/80 max-w-xl leading-relaxed">
                          This offer is currently nominated as your Storefront Featured Ribbon.
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="font-serif text-xl font-medium text-[#FFFFFF]">No Active Storefront Offers</h3>
                        <p className="text-xs text-[#FFFFFF]/80 max-w-xl leading-relaxed">
                          You have no promotional offers created yet. Click <span className="font-medium text-[#C49A45]">&quot;+ Create Offer&quot;</span> to publish your first discount offer.
                        </p>
                      </>
                    )}
                  </div>
                );
              })()}

              {/* Quick Actions Card */}
              <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#C49A45]/25 space-y-4 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <h4 className="font-serif text-lg font-medium text-[#0F4C45]">Quick Actions</h4>
                  <p className="text-xs text-[#0F4C45]/70">Launch new promotional campaigns or issue customer coupon codes.</p>
                </div>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      resetWizardForm();
                      setIsWizardOpen(true);
                    }}
                    className="w-full bg-[#0F4C45] text-[#FFFFFF] py-2.5 px-4 rounded-xl text-xs font-medium flex items-center justify-between hover:bg-[#0B3934] transition-colors cursor-pointer"
                  >
                    <span>+ Launch Discount Offer</span>
                    <ChevronRight className="w-4 h-4 text-[#C49A45]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCouponModalOpen(true)}
                    className="w-full bg-[#FFFFFF] text-[#0F4C45] border border-[#C49A45]/45 py-2.5 px-4 rounded-xl text-xs font-medium flex items-center justify-between hover:bg-[#0F4C45]/5 transition-colors cursor-pointer"
                  >
                    <span>+ Create Coupon Code</span>
                    <ChevronRight className="w-4 h-4 text-[#C49A45]" />
                  </button>
                </div>
              </div>
            </div>

            {/* Active Offers Cards or Professional Empty State */}
            {activeOffers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {activeOffers.map((off) => (
                  <div key={off.id} className="bg-[#FFFFFF] rounded-2xl border border-[#0F4C45]/12 p-4 space-y-3 relative flex flex-col justify-between hover:border-[#C49A45]/45 transition-colors">
                    <div className="space-y-2.5">
                      <div className="relative h-32 rounded-xl overflow-hidden bg-[#0F4C45]/5 border border-[#C49A45]/20">
                        <img src={off.banner || "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80"} alt={off.name} className="w-full h-full object-cover" />
                        <span className="absolute top-2 left-2 bg-[#0F4C45] text-[#FFFFFF] border border-[#C49A45]/40 text-[10px] font-medium px-2.5 py-0.5 rounded-full">
                          {off.type.replace(/_/g, " ").toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <h5 className="font-medium text-sm text-[#0F4C45] line-clamp-1">{off.name}</h5>
                        <p className="text-xs font-medium text-[#C49A45]">
                          {off.discountType === "percentage" ? `${off.discountValue}% OFF` : off.discountValue}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#C49A45]/15 text-xs">
                      <button
                        onClick={() => handleEditOffer(off)}
                        className="text-[#0F4C45] hover:underline font-medium text-[11px] flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3 text-[#C49A45]" /> Edit Offer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-[#FFFFFF] rounded-2xl border border-dashed border-[#C49A45]/35 p-8">
                <Sparkles className="w-8 h-8 text-[#C49A45] mx-auto mb-3" />
                <h3 className="text-lg font-serif font-medium text-[#0F4C45]">No Promotional Offers Created Yet</h3>
                <p className="text-xs text-[#0F4C45]/70 max-w-sm mx-auto mt-1">Create discount offers or promo coupons to display on your public storefront and attract couples.</p>
                <button
                  onClick={() => {
                    resetWizardForm();
                    setIsWizardOpen(true);
                  }}
                  className="mt-4 bg-[#0F4C45] hover:bg-[#0B3934] text-[#FFFFFF] px-5 py-2.5 rounded-xl font-medium text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer"
                >
                  + Create Offer
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: OFFERS MASTER TABLE */}
        {activeTab === "offers" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-[#FFFFFF] p-3 rounded-xl border border-[#C49A45]/25">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#C49A45] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  placeholder="Search offers by name or coupon code..."
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#FFFFFF] border border-[#0F4C45]/15 rounded-xl pl-9 pr-3 py-2 text-xs text-[#0F4C45] placeholder:text-[#0F4C45]/45 outline-none focus:border-[#0F4C45] font-normal"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#0F4C45]/12 bg-[#FFFFFF]">
              <table className="w-full text-left text-xs text-[#0F4C45] border-collapse">
                <thead>
                  <tr className="bg-[#FFFFFF] border-b border-[#C49A45]/20 font-medium text-[#0F4C45]/65 uppercase tracking-[0.14em] text-[10px]">
                    <th className="p-3.5">Offer Name</th>
                    <th className="p-3.5">Type</th>
                    <th className="p-3.5">Discount</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Validity</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F4C45]/10">
                  {filteredOffers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-[#0F4C45]/65">
                        No promotional offers found. Click <span className="font-medium text-[#0F4C45]">+ Create Offer</span> to add your first promotion.
                      </td>
                    </tr>
                  ) : (
                    filteredOffers.map((off) => (
                      <tr key={off.id} className="hover:bg-[#0F4C45]/[0.02] transition-colors">
                        <td className="p-3.5 font-medium text-[#0F4C45]">{off.name}</td>
                        <td className="p-3.5 capitalize text-[#0F4C45]/80">{off.type}</td>
                        <td className="p-3.5 font-medium text-[#0F4C45]">
                          {off.discountType === "percentage" ? `${off.discountValue}% OFF` : off.discountValue}
                        </td>
                        <td className="p-3.5">
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-medium uppercase tracking-wider bg-[#0F4C45]/8 text-[#0F4C45] border border-[#C49A45]/35">
                            {off.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-[11px] text-[#0F4C45]/65">{off.startDate} to {off.endDate}</td>
                        <td className="p-3.5 text-right space-x-3">
                          <button
                            onClick={() => handleEditOffer(off)}
                            className="text-[#0F4C45] hover:underline font-medium text-xs cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              deleteVendorOffer(off.id, vendorId);
                              showToast("✓ Offer deleted.");
                              refreshData();
                            }}
                            className="text-[#0F4C45]/65 hover:text-[#0F4C45] hover:underline font-medium text-xs cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: COUPONS MANAGER */}
        {activeTab === "coupons" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center border-b border-[#C49A45]/20 pb-3">
              <div>
                <h4 className="font-serif text-lg font-medium text-[#0F4C45]">Coupon Code Management</h4>
                <p className="text-xs text-[#0F4C45]/70">Create promo codes that customers can apply during inquiry checkout.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsCouponModalOpen(true)}
                className="bg-[#0F4C45] hover:bg-[#0B3934] text-[#FFFFFF] text-xs font-medium px-4 py-2 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#C49A45]" />
                <span>+ Create Coupon</span>
              </button>
            </div>

            {coupons.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {coupons.map((c) => (
                  <div key={c.id} className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#C49A45]/30 space-y-3">
                    <div className="flex justify-between items-start">
                      <span className="font-mono text-sm font-medium text-[#0F4C45] bg-[#0F4C45]/8 border border-[#C49A45]/30 px-2.5 py-1 rounded-lg">
                        {c.code}
                      </span>
                    </div>
                    <p className="text-lg font-serif font-medium text-[#0F4C45]">{c.discountDisplay}</p>
                    <div className="flex items-center justify-between pt-2 border-t border-[#C49A45]/15 text-xs">
                      <button
                        onClick={() => {
                          deleteVendorCoupon(c.id, vendorId);
                          showToast("✓ Coupon deleted.");
                          refreshData();
                        }}
                        className="text-xs text-[#0F4C45]/70 hover:text-[#0F4C45] font-medium hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-[#FFFFFF] rounded-2xl border border-dashed border-[#C49A45]/35 p-8">
                <Gift className="w-8 h-8 text-[#C49A45] mx-auto mb-3" />
                <h3 className="text-lg font-serif font-medium text-[#0F4C45]">No Coupon Codes Created</h3>
                <p className="text-xs text-[#0F4C45]/70 max-w-sm mx-auto mt-1">Issue promo discount codes for targeted customer campaigns.</p>
                <button
                  onClick={() => setIsCouponModalOpen(true)}
                  className="mt-4 bg-[#0F4C45] hover:bg-[#0B3934] text-[#FFFFFF] px-5 py-2.5 rounded-xl font-medium text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer"
                >
                  + Create Coupon
                </button>
              </div>
            )}
          </div>
        )}

      </div>

      {/* CREATE OFFER MODAL */}
      {isWizardOpen && (
        <div className="fixed inset-0 bg-[#0F4C45]/35 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in font-sans">
          <div className="bg-[#FFFFFF] rounded-2xl max-w-lg w-full p-6 lg:p-8 shadow-[0_20px_50px_rgba(15,76,69,0.18)] border border-[#C49A45]/35 relative">
            <div className="flex items-center justify-between mb-6 border-b border-[#C49A45]/20 pb-4">
              <h2 className="font-serif text-2xl font-medium text-[#0F4C45]">
                {editingOfferId ? "Edit Promotional Offer" : "Create Promotional Offer"}
              </h2>
              <button onClick={() => setIsWizardOpen(false)} className="text-[#0F4C45]/50 hover:text-[#0F4C45] text-lg font-medium cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveOffer} className="space-y-4">
              <div>
                <label className="text-[11px] font-medium text-[#0F4C45]/70 uppercase tracking-[0.16em] block mb-1.5">Offer Title</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full bg-[#FFFFFF] border border-[#0F4C45]/15 rounded-xl px-4 py-2.5 text-xs text-[#0F4C45] placeholder:text-[#0F4C45]/40 focus:outline-none focus:border-[#0F4C45]"
                  placeholder="e.g. Festive Monsoon Wedding Offer"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-medium text-[#0F4C45]/70 uppercase tracking-[0.16em] block mb-1.5">Discount Value</label>
                  <input
                    type="text"
                    required
                    value={formDiscountVal}
                    onChange={(e) => setFormDiscountVal(e.target.value)}
                    className="w-full bg-[#FFFFFF] border border-[#0F4C45]/15 rounded-xl px-4 py-2.5 text-xs text-[#0F4C45] placeholder:text-[#0F4C45]/40 focus:outline-none focus:border-[#0F4C45]"
                    placeholder="20 (for 20% OFF)"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-medium text-[#0F4C45]/70 uppercase tracking-[0.16em] block mb-1.5">Coupon Code (Optional)</label>
                  <input
                    type="text"
                    value={formCouponCode}
                    onChange={(e) => setFormCouponCode(e.target.value)}
                    className="w-full bg-[#FFFFFF] border border-[#0F4C45]/15 rounded-xl px-4 py-2.5 text-xs text-[#0F4C45] placeholder:text-[#0F4C45]/40 focus:outline-none focus:border-[#0F4C45]"
                    placeholder="MONSOON20"
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#C49A45]/20">
                <button
                  type="button"
                  onClick={() => setIsWizardOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-[#C49A45]/35 text-xs font-medium text-[#0F4C45]/70 hover:text-[#0F4C45] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#0F4C45] text-[#FFFFFF] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#0B3934] transition-colors cursor-pointer"
                >
                  Save Offer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE COUPON MODAL */}
      {isCouponModalOpen && (
        <div className="fixed inset-0 bg-[#0F4C45]/35 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in font-sans">
          <div className="bg-[#FFFFFF] rounded-2xl max-w-md w-full p-6 shadow-[0_20px_50px_rgba(15,76,69,0.18)] border border-[#C49A45]/35 relative">
            <div className="flex items-center justify-between mb-4 border-b border-[#C49A45]/20 pb-3">
              <h2 className="font-serif text-xl font-medium text-[#0F4C45]">Create Coupon Code</h2>
              <button onClick={() => setIsCouponModalOpen(false)} className="text-[#0F4C45]/50 hover:text-[#0F4C45] text-lg font-medium cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCoupon} className="space-y-4">
              <div>
                <label className="text-[11px] font-medium text-[#0F4C45]/70 uppercase tracking-[0.16em] block mb-1.5">Coupon Code</label>
                <input
                  type="text"
                  required
                  value={coupCode}
                  onChange={(e) => setCoupCode(e.target.value)}
                  className="w-full bg-[#FFFFFF] border border-[#0F4C45]/15 rounded-xl px-4 py-2.5 text-xs text-[#0F4C45] placeholder:text-[#0F4C45]/40 focus:outline-none focus:border-[#0F4C45]"
                  placeholder="WELCOME10"
                />
              </div>

              <div>
                <label className="text-[11px] font-medium text-[#0F4C45]/70 uppercase tracking-[0.16em] block mb-1.5">Discount Display</label>
                <input
                  type="text"
                  required
                  value={coupDiscount}
                  onChange={(e) => setCoupDiscount(e.target.value)}
                  className="w-full bg-[#FFFFFF] border border-[#0F4C45]/15 rounded-xl px-4 py-2.5 text-xs text-[#0F4C45] placeholder:text-[#0F4C45]/40 focus:outline-none focus:border-[#0F4C45]"
                  placeholder="10% OFF or ₹25,000 OFF"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#C49A45]/20">
                <button
                  type="button"
                  onClick={() => setIsCouponModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-[#C49A45]/35 text-xs font-medium text-[#0F4C45]/70 hover:text-[#0F4C45] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#0F4C45] text-[#FFFFFF] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#0B3934] transition-colors cursor-pointer"
                >
                  Save Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BottomNavBar activeTab="vendors" />
    </div>
  );
}

export default function VendorOffersPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-[#0F4C45]/60 font-sans">Loading offers...</div>}>
      <VendorOffersContent />
    </Suspense>
  );
}
