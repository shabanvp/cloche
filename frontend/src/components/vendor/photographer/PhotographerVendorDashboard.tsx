"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  Building2,
  HelpCircle,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Package,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";
import {
  getPublicationStatusMeta,
  getVendorPortalCategoryMeta,
  getVendorStorefrontPreviewHref,
} from "@/lib/vendorPortalMeta";
import { getStudioCollectionConfig } from "@/lib/studioCollections";
import { clearActiveVendorIdentity } from "@/lib/vendorStore";
import { VendorCategoryIcon, getPublicationToneClasses } from "./VendorCategoryIcon";
import { PhotographerOverviewSection } from "./sections/PhotographerOverviewSection";
import { PhotographerLeadsSection } from "./sections/PhotographerLeadsSection";
import { PhotographerInquiriesSection } from "./sections/PhotographerInquiriesSection";
import { PhotographerProfileSection } from "./sections/PhotographerProfileSection";
import { VendorLocationSection } from "./sections/VendorLocationSection";
import { VendorCollectionsSection } from "./sections/VendorCollectionsSection";
import { PhotographerServicesSection } from "./sections/PhotographerServicesSection";
import { PhotographerPortfolioSection } from "./sections/PhotographerPortfolioSection";
import { PhotographerPackagesSection } from "./sections/PhotographerPackagesSection";
import { PhotographerReviewsSection } from "./sections/PhotographerReviewsSection";
import { PhotographerFaqsSection } from "./sections/PhotographerFaqsSection";
import { PhotographerMessagesSection } from "./sections/PhotographerMessagesSection";
import { PhotographerSettingsSection } from "./sections/PhotographerSettingsSection";
import type {
  CustomerQuestionItem,
  PhotographerAlbumItem,
  PhotographerFaqItem,
  PhotographerLeadItem,
  PhotographerOverviewBundle,
  PhotographerPackageItem,
  PhotographerPhotoItem,
  PhotographerProfileData,
  PhotographerReviewsBundle,
  PhotographerServiceItem,
  PhotographerTab,
  PhotographerVideoItem,
  StudioCollectionItem,
} from "./types";

const ALLOWED_VENDOR_TABS: PhotographerTab[] = [
  "overview",
  "leads",
  "inquiries",
  "profile",
  "location",
  "collections",
  "services",
  "portfolio",
  "packages",
  "reviews",
  "faqs",
  "messages",
  "settings",
];

interface VendorApprovalGate {
  approvalStatus: "pending" | "rejected" | "suspended";
  code: string;
  message: string;
  businessName?: string;
  categoryName?: string;
  onboardingStage?: string | null;
}

export function PhotographerVendorDashboard({
  initialTab = "overview",
}: {
  initialTab?: PhotographerTab | null;
} = {}) {
  const safeInitialTab: PhotographerTab =
    initialTab && ALLOWED_VENDOR_TABS.includes(initialTab) ? initialTab : "overview";
  const [activeTab, setActiveTab] = useState<PhotographerTab>(safeInitialTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const rawTab = new URLSearchParams(window.location.search).get("tab") as PhotographerTab | null;
    if (rawTab && ALLOWED_VENDOR_TABS.includes(rawTab)) {
      setActiveTab(rawTab);
    }
  }, []);
  const [selectedChatLeadId, setSelectedChatLeadId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [togglingVis, setTogglingVis] = useState(false);
  const [authGate, setAuthGate] = useState<VendorApprovalGate | null>(null);

  const [overview, setOverview] = useState<PhotographerOverviewBundle | null>(null);
  const [profile, setProfile] = useState<PhotographerProfileData | null>(null);
  const [services, setServices] = useState<PhotographerServiceItem[]>([]);
  const [photos, setPhotos] = useState<PhotographerPhotoItem[]>([]);
  const [albums, setAlbums] = useState<PhotographerAlbumItem[]>([]);
  const [videos, setVideos] = useState<PhotographerVideoItem[]>([]);
  const [packages, setPackages] = useState<PhotographerPackageItem[]>([]);
  const [collections, setCollections] = useState<StudioCollectionItem[]>([]);
  const [leads, setLeads] = useState<PhotographerLeadItem[]>([]);
  const [reviewsData, setReviewsData] = useState<PhotographerReviewsBundle | null>(null);
  const [faqs, setFaqs] = useState<PhotographerFaqItem[]>([]);
  const [customerQuestions, setCustomerQuestions] = useState<CustomerQuestionItem[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("cloche_toast", { detail: { message: msg, type } }));
    }
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [ovRes, prRes, svRes, pfRes, pkRes, ldRes, rvRes, fqRes] = await Promise.all([
        fetch("/api/vendor/photographer/overview", { credentials: "include", cache: "no-store" }),
        fetch("/api/vendor/photographer/profile", { credentials: "include", cache: "no-store" }),
        fetch("/api/vendor/photographer/services", { credentials: "include", cache: "no-store" }),
        fetch("/api/vendor/photographer/portfolio", { credentials: "include", cache: "no-store" }),
        fetch("/api/vendor/photographer/packages", { credentials: "include", cache: "no-store" }),
        fetch("/api/vendor/photographer/leads", { credentials: "include", cache: "no-store" }),
        fetch("/api/vendor/photographer/reviews", { credentials: "include", cache: "no-store" }),
        fetch("/api/vendor/photographer/faqs", { credentials: "include", cache: "no-store" }),
      ]);

      const [ovJ, prJ, svJ, pfJ, pkJ, ldJ, rvJ, fqJ] = await Promise.all([
        ovRes.json().catch(() => null),
        prRes.json().catch(() => null),
        svRes.json().catch(() => null),
        pfRes.json().catch(() => null),
        pkRes.json().catch(() => null),
        ldRes.json().catch(() => null),
        rvRes.json().catch(() => null),
        fqRes.json().catch(() => null),
      ]);

      if (ovRes.status === 401 || prRes.status === 401) {
        if (typeof window !== "undefined") {
          window.location.href = "/vendor/login";
        }
        return;
      }

      if (ovRes.status === 403 || prRes.status === 403) {
        const gateData = ovJ?.approvalStatus ? ovJ : prJ;
        if (gateData) {
          setAuthGate({
            approvalStatus: gateData.approvalStatus || "pending",
            code: gateData.code || "VENDOR_PENDING_APPROVAL",
            message:
              gateData.error ||
              "Your vendor application is pending admin approval.",
            businessName: gateData.businessName,
            categoryName: gateData.categoryName,
            onboardingStage: gateData.onboardingStage,
          });
          return;
        }
      }

      setAuthGate(null);
      if (ovJ?.success && ovJ.data) {
        setOverview(ovJ.data);
        setUnreadMessages(ovJ.data.metrics?.unreadMessagesCount || 0);
      }
      if (prJ?.success && prJ.data) {
        setProfile(prJ.data);
        const colCfg = getStudioCollectionConfig(
          prJ.data.categorySlug || ovJ?.data?.categorySlug,
          prJ.data.categoryName || ovJ?.data?.categoryName
        );
        if (colCfg.eligible) {
          const colRes = await fetch("/api/vendor/photographer/collections", {
            credentials: "include",
            cache: "no-store",
          }).catch(() => null);
          const colJ = colRes && colRes.ok ? await colRes.json().catch(() => null) : null;
          if (colJ?.success && Array.isArray(colJ.data)) {
            setCollections(colJ.data);
          }
        } else {
          setCollections([]);
        }
      }
      if (svJ?.success && Array.isArray(svJ.data)) setServices(svJ.data);
      if (pfJ?.success && pfJ.data) {
        setPhotos(pfJ.data.photos || []);
        setAlbums(pfJ.data.albums || []);
        setVideos(pfJ.data.videos || []);
      }
      if (pkJ?.success && Array.isArray(pkJ.data)) setPackages(pkJ.data);
      if (ldJ?.success && Array.isArray(ldJ.data)) setLeads(ldJ.data);
      if (rvJ?.success && rvJ.data) setReviewsData(rvJ.data);
      if (fqJ?.success && fqJ.data) {
        setFaqs(fqJ.data.photographerFaqs || []);
        setCustomerQuestions(fqJ.data.customerQuestions || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (authGate) return;
    const poll = setInterval(() => {
      fetch("/api/vendor/photographer/overview", { credentials: "include", cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((ovJ) => {
          if (ovJ?.success && ovJ.data) {
            setOverview(ovJ.data);
            setUnreadMessages(ovJ.data.metrics?.unreadMessagesCount || 0);
          }
        })
        .catch(() => null);
    }, 15000);
    return () => clearInterval(poll);
  }, [authGate]);

  const handleOpenConversation = useCallback((leadId: string) => {
    setSelectedChatLeadId(leadId);
    setActiveTab("messages");
    setMobileMenuOpen(false);
  }, []);

  const handleUnreadCountChange = useCallback((count: number) => {
    setUnreadMessages((prev) => (prev !== count ? count : prev));
  }, []);

  const handleTogglePublication = async (status: "published" | "draft") => {
    setTogglingVis(true);
    try {
      const res = await fetch("/api/vendor/photographer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ publicationStatus: status }),
      });
      if (!res.ok) throw new Error("Visibility toggle failed");
      await refreshAll();
      showToast(
        status === "published"
          ? "Studio published live on Cloche!"
          : "Studio switched to Draft (hidden from public view)",
        "success"
      );
    } catch (err: any) {
      showToast(err?.message || "Failed to update visibility", "error");
    } finally {
      setTogglingVis(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/v1/auth/logout", { method: "POST", credentials: "include" }).catch(() => {});
    } finally {
      clearActiveVendorIdentity();
      document.cookie = "user_role=; Max-Age=0; path=/";
      document.cookie = "user_data=; Max-Age=0; path=/";
      document.cookie = "cloche_auth_token=; Max-Age=0; path=/";
      document.cookie = "auth_token=; Max-Age=0; path=/";
      if (typeof window !== "undefined" && window.self !== window.top) {
        window.parent.postMessage({ type: "cloche-vendor-signout" }, window.location.origin);
        window.parent.postMessage({ type: "cloche-photographer-signout" }, window.location.origin);
        return;
      }
      window.location.href = "/vendor/login";
    }
  };

  const pendingFaqCount = customerQuestions.filter((q) => q.status === "pending").length;
  const studioCollectionConfig = getStudioCollectionConfig(
    profile?.categorySlug || overview?.categorySlug,
    profile?.categoryName || overview?.categoryName
  );
  const canManageCollections = studioCollectionConfig.eligible;

  const navItems: Array<{
    id: PhotographerTab;
    label: string;
    icon: any;
    badge?: number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "leads", label: "Leads", icon: Users, badge: leads.length > 0 ? leads.length : undefined },
    { id: "inquiries", label: "Inquiries", icon: Inbox },
    { id: "profile", label: "Business Profile", icon: Building2 },
    { id: "location", label: "Location & Maps", icon: MapPin },
    ...(canManageCollections
      ? [
          {
            id: "collections" as PhotographerTab,
            label: "Collections",
            icon: ShoppingBag,
            badge: collections.length > 0 ? collections.length : undefined,
          },
        ]
      : []),
    { id: "services", label: "Services", icon: Sparkles },
    { id: "portfolio", label: "Portfolio & Gallery", icon: ImageIcon },
    { id: "packages", label: "Packages & Pricing", icon: Package },
    { id: "reviews", label: "Reviews & Ratings", icon: Star },
    {
      id: "faqs",
      label: "FAQs",
      icon: HelpCircle,
      badge: pendingFaqCount > 0 ? pendingFaqCount : undefined,
    },
    {
      id: "messages",
      label: "Messages",
      icon: MessageSquare,
      badge: unreadMessages > 0 ? unreadMessages : undefined,
    },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const rawPubStatus =
    profile?.publicationStatus || overview?.publicationStatus || profile?.status || "draft";
  const statusMeta = getPublicationStatusMeta(rawPubStatus);
  const statusTone = getPublicationToneClasses(statusMeta.tone);
  const portalMeta = getVendorPortalCategoryMeta(
    profile?.categorySlug || overview?.categorySlug,
    profile?.categoryName || overview?.categoryName
  );
  const slug = profile?.slug || overview?.slug || profile?.vendorId || overview?.vendorId || "";
  const storefrontHref = getVendorStorefrontPreviewHref(portalMeta.categorySlug, slug);
  const businessTitle = profile?.businessName || overview?.businessName || portalMeta.categoryLabel;
  const ownerDisplayName =
    profile?.ownerName || overview?.ownerName || portalMeta.defaultOwnerTitle;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0F4C45] text-white">
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0B3B2D]/70 text-[#C49A45] overflow-hidden border border-[#C49A45]/35 flex items-center justify-center shrink-0">
            {profile?.logoUrl || overview?.logoUrl ? (
              <img
                src={profile?.logoUrl || overview?.logoUrl}
                alt={businessTitle}
                className="w-full h-full object-cover"
              />
            ) : (
              <VendorCategoryIcon iconKey={portalMeta.iconKey} className="w-5 h-5 text-[#C49A45]" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-serif font-medium text-sm text-white truncate">
              {businessTitle}
            </p>
            <p className="text-[11px] font-normal text-[#C49A45]/95 truncate">
              {portalMeta.portalSubtitle}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === "messages") {
                  setSelectedChatLeadId(null);
                }
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] transition-all duration-150 ${
                active
                  ? "bg-white/12 text-white font-medium shadow-[inset_3px_0_0_#C49A45]"
                  : "text-white/80 font-normal hover:bg-white/8 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#C49A45]" : "text-[#C49A45]/80"}`} strokeWidth={1.7} />
                {item.label}
              </span>
              {item.badge !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    active ? "bg-[#C49A45] text-[#0F4C45]" : "bg-[#C49A45]/20 text-[#F8F5ED] border border-[#C49A45]/35"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3.5 border-t border-white/10 space-y-2">
        {storefrontHref && (
          <a
            href={storefrontHref}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-xl bg-white/8 px-3.5 py-2.5 text-xs font-medium text-white/95 hover:bg-white/15 transition-colors"
          >
            View Storefront
            <ArrowUpRight className="w-3.5 h-3.5 text-[#C49A45]" />
          </a>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-normal text-white/80 hover:bg-white/8 hover:text-white transition-colors"
        >
          <LogOut className="w-3.5 h-3.5 text-[#C49A45]" />
          Sign Out
        </button>
      </div>
    </div>
  );

  if (authGate) {
    const isRejected = authGate.approvalStatus === "rejected";
    const isSuspended = authGate.approvalStatus === "suspended";
    const canResumeWizard = String(authGate.onboardingStage || "").startsWith("wizard_step_");

    return (
      <div className="min-h-screen bg-[#F8F5ED] text-[#1F2724] flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-lg w-full rounded-3xl border border-[#C49A45]/30 bg-white p-7 sm:p-9 shadow-[0_8px_32px_rgba(15,76,69,0.06)] space-y-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] uppercase tracking-[0.2em] font-medium text-[#0F4C45]">
              CLOCHE · PARTNER PORTAL
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                isRejected || isSuspended
                  ? "bg-red-50 text-red-700 border border-red-200"
                  : "bg-[#F8F5ED] text-[#0F4C45] border border-[#C49A45]/40"
              }`}
            >
              {isRejected ? "Application Not Approved" : isSuspended ? "Account Suspended" : "Pending Approval"}
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="font-serif text-2xl font-medium text-[#0F4C45]">
              {isRejected
                ? "Application Not Approved"
                : isSuspended
                  ? "Partner Account Suspended"
                  : "Application Under Admin Review"}
            </h1>
            <p className="text-sm font-normal text-[#5A625E] leading-relaxed">{authGate.message}</p>
          </div>

          {(authGate.businessName || authGate.categoryName) && (
            <div className="rounded-2xl border border-[#C49A45]/25 bg-[#F8F5ED]/60 p-4 grid grid-cols-2 gap-3 text-xs">
              {authGate.businessName && (
                <div>
                  <p className="text-[#7A807C] uppercase tracking-wider text-[10px]">Business</p>
                  <p className="font-medium text-[#1F2724] mt-0.5">{authGate.businessName}</p>
                </div>
              )}
              {authGate.categoryName && (
                <div>
                  <p className="text-[#7A807C] uppercase tracking-wider text-[10px]">Category</p>
                  <p className="font-medium text-[#1F2724] mt-0.5">{authGate.categoryName}</p>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {canResumeWizard && !isRejected && !isSuspended && (
              <a
                href="/vendor/register"
                className="inline-flex items-center justify-center rounded-xl bg-[#0F4C45] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#0B3B2D] transition-colors"
              >
                Continue Registration
              </a>
            )}
            <a
              href="/messages"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F4C45] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#0B3B2D] transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#C49A45]" />
              View CLOCHE Messages
            </a>
            <a
              href="/"
              className="inline-flex items-center justify-center rounded-xl border border-[#C49A45]/35 bg-white px-4 py-2.5 text-xs font-medium text-[#1F2724] hover:border-[#C49A45] transition-colors"
            >
              Back to Marketplace
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 hover:bg-red-100 ml-auto"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F5ED] text-[#1F2724] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full bg-[#0F4C45] z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#C49A45] bg-[#0B3B2D]/70 hover:text-white z-20"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#F8F5ED]/95 backdrop-blur-md border-b border-[#C49A45]/20 px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#C49A45]/35 bg-white text-[#0F4C45] shadow-2xs"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] font-medium text-[#C49A45]">
                {portalMeta.headerBadge}
              </p>
              <h1 className="font-serif text-lg sm:text-xl font-medium text-[#0F4C45]">
                Welcome back, {ownerDisplayName}!
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border ${statusTone.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusTone.dot}`} />
              {statusMeta.pillLabel}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {activeTab === "overview" && (
            <PhotographerOverviewSection
              overview={overview}
              loading={loading}
              onNavigateTab={setActiveTab}
              onTogglePublication={handleTogglePublication}
              togglingVisibility={togglingVis}
              showToast={showToast}
            />
          )}

          {activeTab === "leads" && (
            <PhotographerLeadsSection
              leads={leads}
              onRefresh={refreshAll}
              onOpenConversation={handleOpenConversation}
              showToast={showToast}
            />
          )}

          {activeTab === "inquiries" && (
            <PhotographerInquiriesSection
              leads={leads}
              onOpenConversation={handleOpenConversation}
            />
          )}

          {activeTab === "profile" && (
            <PhotographerProfileSection
              key={`${profile?.vendorId || ""}-${profile?.publicationStatus || ""}`}
              profile={profile}
              onRefresh={refreshAll}
              showToast={showToast}
            />
          )}

          {activeTab === "location" && (
            <VendorLocationSection
              key={`${profile?.vendorId || "vendor"}-location`}
              profile={profile}
              onRefresh={refreshAll}
              showToast={showToast}
            />
          )}

          {activeTab === "collections" && canManageCollections && (
            <VendorCollectionsSection
              collections={collections}
              categorySlug={portalMeta.categorySlug}
              categoryName={portalMeta.categoryLabel}
              onRefresh={refreshAll}
              showToast={showToast}
            />
          )}

          {activeTab === "collections" && !canManageCollections && !loading && (
            <PhotographerOverviewSection
              overview={overview}
              loading={loading}
              onNavigateTab={setActiveTab}
              onTogglePublication={handleTogglePublication}
              togglingVisibility={togglingVis}
              showToast={showToast}
            />
          )}

          {activeTab === "services" && (
            <PhotographerServicesSection
              services={services}
              categorySlug={portalMeta.categorySlug}
              categoryName={portalMeta.categoryLabel}
              onRefresh={refreshAll}
              showToast={showToast}
            />
          )}

          {activeTab === "portfolio" && (
            <PhotographerPortfolioSection
              photos={photos}
              albums={albums}
              videos={videos}
              categorySlug={portalMeta.categorySlug}
              categoryName={portalMeta.categoryLabel}
              onRefresh={refreshAll}
              showToast={showToast}
            />
          )}

          {activeTab === "packages" && (
            <PhotographerPackagesSection
              packages={packages}
              categorySlug={portalMeta.categorySlug}
              categoryName={portalMeta.categoryLabel}
              onRefresh={refreshAll}
              showToast={showToast}
            />
          )}

          {activeTab === "reviews" && (
            <PhotographerReviewsSection
              reviewsData={reviewsData}
              categoryLabel={portalMeta.categoryLabel}
              onRefresh={refreshAll}
              showToast={showToast}
            />
          )}

          {activeTab === "faqs" && (
            <PhotographerFaqsSection
              photographerFaqs={faqs}
              customerQuestions={customerQuestions}
              categoryLabel={portalMeta.categoryLabel}
              onRefresh={refreshAll}
              showToast={showToast}
            />
          )}

          {activeTab === "messages" && (profile?.vendorId || overview?.vendorId) && (
            <PhotographerMessagesSection
              vendorId={profile?.vendorId || overview?.vendorId || ""}
              initialLeadId={selectedChatLeadId}
              categoryLabel={portalMeta.categoryLabel}
              onUnreadCountChange={handleUnreadCountChange}
              showToast={showToast}
            />
          )}

          {activeTab === "settings" && (
            <PhotographerSettingsSection
              key={`${profile?.vendorId || ""}-settings-${profile?.publicationStatus || ""}`}
              profile={profile}
              onRefresh={refreshAll}
              onLogout={handleLogout}
              showToast={showToast}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export const UniversalVendorDashboard = PhotographerVendorDashboard;
