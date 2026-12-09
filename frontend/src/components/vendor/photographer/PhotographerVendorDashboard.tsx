"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  Building2,
  ChevronDown,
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
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  User as UserIcon,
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

interface VendorDashboardBootstrap {
  overview?: PhotographerOverviewBundle | null;
  profile?: PhotographerProfileData | null;
  services?: PhotographerServiceItem[];
  photos?: PhotographerPhotoItem[];
  albums?: PhotographerAlbumItem[];
  videos?: PhotographerVideoItem[];
  packages?: PhotographerPackageItem[];
  collections?: StudioCollectionItem[];
  leads?: PhotographerLeadItem[];
  reviews?: PhotographerReviewsBundle | null;
  faqs?:
  | PhotographerFaqItem[]
  | {
    photographerFaqs?: PhotographerFaqItem[];
    customerQuestions?: CustomerQuestionItem[];
  };
  customerQuestions?: CustomerQuestionItem[];
}

export function PhotographerVendorDashboard({
  initialTab = "overview",
  initialOverview = null,
  initialBootstrap = null,
  initialAuthGate = null,
}: {
  initialTab?: PhotographerTab | null;
  initialOverview?: PhotographerOverviewBundle | null;
  initialBootstrap?: VendorDashboardBootstrap | null;
  initialAuthGate?: VendorApprovalGate | null;
} = {}) {
  const safeInitialTab: PhotographerTab =
    initialTab && ALLOWED_VENDOR_TABS.includes(initialTab) ? initialTab : "overview";
  const [activeTab, setActiveTab] = useState<PhotographerTab>(safeInitialTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen || typeof document === "undefined") return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const rawTab = new URLSearchParams(window.location.search).get("tab") as PhotographerTab | null;
    if (rawTab && ALLOWED_VENDOR_TABS.includes(rawTab)) {
      setActiveTab(rawTab);
    }
  }, []);
  const resolvedInitialOverview = initialBootstrap?.overview ?? initialOverview ?? null;
  const [selectedChatLeadId, setSelectedChatLeadId] = useState<string | null>(null);
  const [loading, setLoading] = useState(!resolvedInitialOverview && !initialAuthGate);
  const [togglingVis, setTogglingVis] = useState(false);
  const [authGate, setAuthGate] = useState<VendorApprovalGate | null>(initialAuthGate);

  const [overview, setOverview] = useState<PhotographerOverviewBundle | null>(resolvedInitialOverview);
  const [profile, setProfile] = useState<PhotographerProfileData | null>(initialBootstrap?.profile ?? null);
  const [services, setServices] = useState<PhotographerServiceItem[]>(initialBootstrap?.services ?? []);
  const [photos, setPhotos] = useState<PhotographerPhotoItem[]>(initialBootstrap?.photos ?? []);
  const [albums, setAlbums] = useState<PhotographerAlbumItem[]>(initialBootstrap?.albums ?? []);
  const [videos, setVideos] = useState<PhotographerVideoItem[]>(initialBootstrap?.videos ?? []);
  const [packages, setPackages] = useState<PhotographerPackageItem[]>(initialBootstrap?.packages ?? []);
  const [collections, setCollections] = useState<StudioCollectionItem[]>(initialBootstrap?.collections ?? []);
  const [leads, setLeads] = useState<PhotographerLeadItem[]>(initialBootstrap?.leads ?? []);
  const [reviewsData, setReviewsData] = useState<PhotographerReviewsBundle | null>(initialBootstrap?.reviews ?? null);
  const [faqs, setFaqs] = useState<PhotographerFaqItem[]>(() =>
    Array.isArray(initialBootstrap?.faqs)
      ? initialBootstrap.faqs
      : initialBootstrap?.faqs?.photographerFaqs ?? []
  );
  const [customerQuestions, setCustomerQuestions] = useState<CustomerQuestionItem[]>(() =>
    initialBootstrap?.customerQuestions ??
    (!Array.isArray(initialBootstrap?.faqs) ? initialBootstrap?.faqs?.customerQuestions : undefined) ??
    []
  );
  const [unreadMessages, setUnreadMessages] = useState(
    resolvedInitialOverview?.metrics?.unreadMessagesCount || 0
  );
  const mainScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0 });
    }
  }, [activeTab]);

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("cloche_toast", { detail: { message: msg, type } }));
    }
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      // Fire all section fetches concurrently, but unblock initial Overview render
      // as soon as the 3 critical endpoints (overview, profile, leads) resolve.
      const secondaryPromise = Promise.all([
        fetch("/api/vendor/photographer/services", { credentials: "include", cache: "no-store" })
          .then((r) => r.json().catch(() => null))
          .catch(() => null),
        fetch("/api/vendor/photographer/portfolio", { credentials: "include", cache: "no-store" })
          .then((r) => r.json().catch(() => null))
          .catch(() => null),
        fetch("/api/vendor/photographer/packages", { credentials: "include", cache: "no-store" })
          .then((r) => r.json().catch(() => null))
          .catch(() => null),
        fetch("/api/vendor/photographer/reviews", { credentials: "include", cache: "no-store" })
          .then((r) => r.json().catch(() => null))
          .catch(() => null),
        fetch("/api/vendor/photographer/faqs", { credentials: "include", cache: "no-store" })
          .then((r) => r.json().catch(() => null))
          .catch(() => null),
      ]);

      const [ovRes, prRes, ldRes] = await Promise.all([
        fetch("/api/vendor/photographer/overview", { credentials: "include", cache: "no-store" }),
        fetch("/api/vendor/photographer/profile", { credentials: "include", cache: "no-store" }),
        fetch("/api/vendor/photographer/leads", { credentials: "include", cache: "no-store" }),
      ]);

      const [ovJ, prJ, ldJ] = await Promise.all([
        ovRes.json().catch(() => null),
        prRes.json().catch(() => null),
        ldRes.json().catch(() => null),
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
          setLoading(false);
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
      }
      if (ldJ?.success && Array.isArray(ldJ.data)) {
        setLeads(ldJ.data);
      }

      // Overview is now ready to display immediately without waiting for secondary tabs
      setLoading(false);

      const resolvedCategorySlug = prJ?.data?.categorySlug || ovJ?.data?.categorySlug;
      const resolvedCategoryName = prJ?.data?.categoryName || ovJ?.data?.categoryName;
      const colCfg = getStudioCollectionConfig(resolvedCategorySlug, resolvedCategoryName);

      if (colCfg.eligible) {
        fetch("/api/vendor/photographer/collections", {
          credentials: "include",
          cache: "no-store",
        })
          .then((r) => (r.ok ? r.json().catch(() => null) : null))
          .then((colJ) => {
            if (colJ?.success && Array.isArray(colJ.data)) {
              setCollections(colJ.data);
            }
          })
          .catch(() => null);
      } else {
        setCollections([]);
      }

      const [svJ, pfJ, pkJ, rvJ, fqJ] = await secondaryPromise;
      if (svJ?.success && Array.isArray(svJ.data)) setServices(svJ.data);
      if (pfJ?.success && pfJ.data) {
        setPhotos(pfJ.data.photos || []);
        setAlbums(pfJ.data.albums || []);
        setVideos(pfJ.data.videos || []);
      }
      if (pkJ?.success && Array.isArray(pkJ.data)) setPackages(pkJ.data);
      if (rvJ?.success && rvJ.data) setReviewsData(rvJ.data);
      if (fqJ?.success && fqJ.data) {
        setFaqs(fqJ.data.photographerFaqs || []);
        setCustomerQuestions(fqJ.data.customerQuestions || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const didSkipInitialRefreshRef = useRef(Boolean(initialBootstrap));

  useEffect(() => {
    if (didSkipInitialRefreshRef.current) {
      didSkipInitialRefreshRef.current = false;
      return;
    }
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
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Visibility toggle failed");
      setProfile((prev) => (prev ? { ...prev, publicationStatus: status } : prev));
      setOverview((prev) => (prev ? { ...prev, publicationStatus: status } : prev));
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
      await fetch("/api/v1/auth/logout", { method: "POST", credentials: "include" }).catch(() => { });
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

  const pendingInquiriesCount =
    overview?.metrics?.pendingInquiriesCount ??
    leads.filter((l) => l.isUnread || l.stage === "New" || l.stage === "Follow-up Required").length;
  const totalNotifications = unreadMessages + pendingInquiriesCount + pendingFaqCount;
  const recentAlertItems = leads.slice(0, 3);
  const ownerInitial = (ownerDisplayName || businessTitle || "C").charAt(0).toUpperCase();

  const handleProfileSaved = useCallback((updatedProfile: PhotographerProfileData) => {
    setProfile(updatedProfile);
    setOverview((prev) =>
      prev
        ? {
          ...prev,
          businessName: updatedProfile.businessName,
          ownerName: updatedProfile.ownerName,
          slug: updatedProfile.slug,
          logoUrl: updatedProfile.logoUrl,
          coverUrl: updatedProfile.coverUrl,
          intro: updatedProfile.intro,
          tagline: updatedProfile.tagline,
          publicationStatus: updatedProfile.publicationStatus,
        }
        : prev
    );
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("cloche_vendor_profile_updated", { detail: updatedProfile })
      );
    }
  }, []);

  const refreshSection = useCallback(
    async (section: "leads" | "profile" | "services" | "portfolio" | "packages" | "reviews" | "faqs" | "collections") => {
      try {
        const res = await fetch(`/api/vendor/photographer/${section}`, {
          credentials: "include",
          cache: "no-store",
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) return;
        if (section === "leads" && Array.isArray(json.data)) setLeads(json.data);
        else if (section === "profile" && json.data) handleProfileSaved(json.data);
        else if (section === "services" && Array.isArray(json.data)) setServices(json.data);
        else if (section === "portfolio" && json.data) {
          setPhotos(json.data.photos || []);
          setAlbums(json.data.albums || []);
          setVideos(json.data.videos || []);
        } else if (section === "packages" && Array.isArray(json.data)) setPackages(json.data);
        else if (section === "reviews" && json.data) setReviewsData(json.data);
        else if (section === "faqs" && json.data) {
          setFaqs(json.data.photographerFaqs || []);
          setCustomerQuestions(json.data.customerQuestions || []);
        } else if (section === "collections" && Array.isArray(json.data)) setCollections(json.data);
      } catch {
        // Fallback silently; caller already showed error/success toast for mutation
      }
    },
    [handleProfileSaved]
  );

  const SidebarContent = ({ mobile = false }: { mobile?: boolean }) => (
    <div className="flex flex-col h-full bg-[#0F4C45] text-[#FFFFFF] relative overflow-hidden">
      {/* Subtle Architectural Arch Watermark */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-6 -left-6 w-52 h-52 text-[#C49A45] opacity-[0.07]"
        viewBox="0 0 200 200"
        fill="none"
      >
        <path d="M25 200V95C25 50 60 20 100 20C140 20 175 50 175 95V200" stroke="currentColor" strokeWidth="1.5" />
        <path d="M45 200V102C45 68 70 42 100 42C130 42 155 68 155 102V200" stroke="currentColor" strokeWidth="1.2" />
      </svg>

      {/* Navigation */}
      <nav
        className={`relative z-10 flex-1 px-3 ${mobile
          ? "overflow-y-auto pt-14 pb-3 flex flex-col justify-evenly [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          : "lg:overflow-visible pt-5 pb-5 space-y-1"
          }`}
      >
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
                setNotifOpen(false);
                setProfileMenuOpen(false);
              }}
              aria-current={active ? "page" : undefined}
              className={`relative w-full flex items-center justify-between rounded-xl px-3.5 ${mobile ? "py-2 text-[12.5px]" : "py-2.5 text-[13px]"
                } transition-all duration-200 cursor-pointer ${active
                  ? "bg-gradient-to-r from-[#F0DEB0] via-[#D9B66C] to-[#C49A45] text-[#0F4C45] font-medium shadow-[0_4px_14px_rgba(196,154,69,0.28)]"
                  : "text-[#FFFFFF]/88 font-normal hover:bg-[#FFFFFF]/[0.07] hover:text-[#FFFFFF]"
                }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${active ? "text-[#0F4C45]" : "text-[#FFFFFF]/85"
                    }`}
                  strokeWidth={1.65}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${active
                    ? "bg-[#0F4C45] text-[#FFFFFF]"
                    : "bg-[#C49A45] text-[#0F4C45]"
                    }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <Link
          href="/vendor/subscription"
          onClick={() => setMobileMenuOpen(false)}
          className={`w-full flex items-center gap-3 rounded-xl px-3.5 ${mobile ? "py-2 text-[12.5px]" : "py-2.5 text-[13px]"
            } text-[#FFFFFF]/88 font-normal hover:bg-[#FFFFFF]/[0.07] hover:text-[#FFFFFF] transition-all`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0 text-[#FFFFFF]/85" strokeWidth={1.65} />
          <span className="truncate">Subscription</span>
        </Link>
      </nav>

      {/* Bottom Footer Controls */}
      <div className="relative z-10 px-3.5 py-4 border-t border-[#C49A45]/25 space-y-1">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-normal text-[#FFFFFF]/85 hover:bg-[#FFFFFF]/[0.07] hover:text-[#FFFFFF] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-[#FFFFFF]/85" strokeWidth={1.65} />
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
      <div className="min-h-screen bg-[#0F4C45] text-[#0F4C45] flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-lg w-full rounded-2xl border border-[#C49A45]/40 bg-[#FFFFFF] p-7 sm:p-9 shadow-[0_14px_40px_rgba(11,57,52,0.3)] space-y-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] uppercase tracking-[0.2em] font-medium text-[#C49A45]">
              CLOCHE · PARTNER PORTAL
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium border ${isRejected || isSuspended
                ? "bg-[#FFFFFF] text-[#0F4C45] border-[#C49A45]"
                : "bg-[#0F4C45]/[0.04] text-[#0F4C45] border-[#C49A45]/40"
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
            <p className="text-sm font-normal text-[#0F4C45]/75 leading-relaxed">{authGate.message}</p>
          </div>

          {(authGate.businessName || authGate.categoryName) && (
            <div className="rounded-xl border border-[#0F4C45]/12 bg-[#0F4C45]/[0.025] p-4 grid grid-cols-2 gap-3 text-xs">
              {authGate.businessName && (
                <div>
                  <p className="text-[#0F4C45]/55 uppercase tracking-wider text-[10px]">Business</p>
                  <p className="font-medium text-[#0F4C45] mt-0.5">{authGate.businessName}</p>
                </div>
              )}
              {authGate.categoryName && (
                <div>
                  <p className="text-[#0F4C45]/55 uppercase tracking-wider text-[10px]">Category</p>
                  <p className="font-medium text-[#0F4C45] mt-0.5">{authGate.categoryName}</p>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {canResumeWizard && !isRejected && !isSuspended && (
              <a
                href="/vendor/register"
                className="inline-flex items-center justify-center rounded-xl bg-[#0F4C45] px-5 py-2.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#0B3934] transition-colors"
              >
                Continue Registration
              </a>
            )}
            <a
              href="/messages"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F4C45] px-5 py-2.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#0B3934] transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#C49A45]" />
              View CLOCHE Messages
            </a>
            <a
              href="/"
              className="inline-flex items-center justify-center rounded-xl border border-[#C49A45]/40 bg-[#FFFFFF] px-4 py-2.5 text-xs font-medium text-[#0F4C45] hover:border-[#C49A45] transition-colors"
            >
              Back to Marketplace
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F4C45]/20 bg-[#FFFFFF] px-4 py-2.5 text-xs font-medium text-[#0F4C45]/80 hover:border-[#C49A45] hover:text-[#0F4C45] ml-auto cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-[#C49A45]" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 w-full h-dvh lg:static lg:h-screen overflow-hidden overscroll-none bg-[#0F4C45] text-[#FFFFFF] flex flex-col">
      {/* Mobile-only compact typography, cards, and buttons for secondary vendor sections (Desktop lg+ untouched) */}
      <style>{`
        @media (max-width: 1023px) {
          [data-vendor-main-scroll="true"] main:not(:has([data-vendor-overview="true"])):not(:has([data-vendor-messages-shell="true"])) .p-6 {
            padding: 0.75rem !important;
          }
          [data-vendor-main-scroll="true"] main:not(:has([data-vendor-overview="true"])):not(:has([data-vendor-messages-shell="true"])) .p-5 {
            padding: 0.6875rem !important;
          }
          [data-vendor-main-scroll="true"] main:not(:has([data-vendor-overview="true"])):not(:has([data-vendor-messages-shell="true"])) .p-4 {
            padding: 0.625rem !important;
          }
          [data-vendor-main-scroll="true"] main:not(:has([data-vendor-overview="true"])):not(:has([data-vendor-messages-shell="true"])) .space-y-6 > :not(:last-child) {
            margin-bottom: 0.75rem !important;
          }
          [data-vendor-main-scroll="true"] main:not(:has([data-vendor-overview="true"])):not(:has([data-vendor-messages-shell="true"])) .space-y-5 > :not(:last-child) {
            margin-bottom: 0.625rem !important;
          }
          [data-vendor-main-scroll="true"] main:not(:has([data-vendor-overview="true"])):not(:has([data-vendor-messages-shell="true"])) h2.font-serif {
            font-size: 1.05rem !important;
            line-height: 1.3 !important;
          }
          [data-vendor-main-scroll="true"] main:not(:has([data-vendor-overview="true"])):not(:has([data-vendor-messages-shell="true"])) h3.font-serif {
            font-size: 0.9rem !important;
            line-height: 1.3 !important;
          }
          [data-vendor-main-scroll="true"] main:not(:has([data-vendor-overview="true"])):not(:has([data-vendor-messages-shell="true"])) input:not([type="checkbox"]):not([type="radio"]),
          [data-vendor-main-scroll="true"] main:not(:has([data-vendor-overview="true"])):not(:has([data-vendor-messages-shell="true"])) select,
          [data-vendor-main-scroll="true"] main:not(:has([data-vendor-overview="true"])):not(:has([data-vendor-messages-shell="true"])) textarea {
            font-size: 12px !important;
          }
          [data-vendor-main-scroll="true"] main:not(:has([data-vendor-overview="true"])):not(:has([data-vendor-messages-shell="true"])) button,
          [data-vendor-main-scroll="true"] main:not(:has([data-vendor-overview="true"])):not(:has([data-vendor-messages-shell="true"])) a.inline-flex {
            font-size: 11px !important;
            padding-top: 0.35rem !important;
            padding-bottom: 0.35rem !important;
            padding-left: 0.65rem !important;
            padding-right: 0.65rem !important;
          }
        }
      `}</style>
      {/* Top Royal Green Header Bar (Matches main CLOCHE homepage mobile header while preserving desktop lg+) */}
      <header className="sticky top-0 z-30 min-h-[60px] lg:h-16 shrink-0 bg-[#0F4C45] shadow-md lg:shadow-none lg:border-b lg:border-[#C49A45]/45 px-4 py-2.5 lg:py-0 lg:px-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/" className="inline-flex items-center gap-3 lg:gap-2.5 shrink-0">
            <span className="relative flex items-center justify-center w-11 h-10 lg:w-auto lg:h-auto">
              <img
                src="/logo.png"
                alt="Cloche Logo"
                className="w-full h-full object-contain scale-[1.75] drop-shadow-sm origin-center lg:static lg:h-8 lg:w-auto lg:scale-100 lg:drop-shadow-none"
              />
            </span>
            <span className="font-display text-[20px] font-bold tracking-wide mt-0.5 lg:mt-0 lg:font-serif lg:text-2xl lg:font-medium text-[#FFFFFF]">
              Cloche
            </span>
          </Link>

          <span className="hidden md:inline-flex items-center gap-1.5 ml-2 rounded-full border border-[#C49A45]/35 bg-[#0B3934] px-3 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#C49A45]">
            {portalMeta.headerBadge}
          </span>
        </div>

        {/* Right Header Controls: Notifications + Profile Avatar + Mobile Hamburger (Matches Homepage) */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">

          {/* Notification Bell Access */}
          <div className="relative">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileMenuOpen(false);
              }}
              className="relative inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/10 lg:bg-transparent text-[#FFFFFF] hover:bg-[#FFFFFF]/20 lg:hover:bg-[#FFFFFF]/10 transition-colors cursor-pointer"
            >
              <Bell className="w-[17px] h-[17px] sm:w-5 sm:h-5" strokeWidth={1.75} />
              {totalNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] sm:min-w-[18px] sm:h-[18px] px-1 rounded-full bg-[#C8A96A] lg:bg-[#C49A45] text-[#0F4C45] text-[9px] sm:text-[10px] font-semibold lg:font-medium flex items-center justify-center">
                  {totalNotifications > 99 ? "99+" : totalNotifications}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl border border-[#C49A45]/35 bg-[#FFFFFF] text-[#0F4C45] shadow-[0_12px_36px_rgba(11,57,52,0.35)] p-4 z-40 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#0F4C45]/10">
                  <span className="font-serif text-sm font-medium text-[#0F4C45]">Studio Notifications</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-[#0F4C45]/55 hover:text-[#0F4C45] p-0.5 cursor-pointer"
                    aria-label="Close notifications"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("inquiries");
                      setNotifOpen(false);
                    }}
                    className="w-full flex items-center justify-between rounded-xl border border-[#0F4C45]/10 px-3 py-2 text-left hover:border-[#C49A45] transition-colors cursor-pointer"
                  >
                    <span className="text-[#0F4C45]">Pending inquiries</span>
                    <span className="font-medium text-[#C49A45]">{pendingInquiriesCount}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChatLeadId(null);
                      setActiveTab("messages");
                      setNotifOpen(false);
                    }}
                    className="w-full flex items-center justify-between rounded-xl border border-[#0F4C45]/10 px-3 py-2 text-left hover:border-[#C49A45] transition-colors cursor-pointer"
                  >
                    <span className="text-[#0F4C45]">Unread client messages</span>
                    <span className="font-medium text-[#C49A45]">{unreadMessages}</span>
                  </button>
                  {recentAlertItems.length > 0 && (
                    <div className="pt-1 space-y-1.5">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#0F4C45]/50">
                        Latest Inquiries
                      </p>
                      {recentAlertItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveTab("inquiries");
                            setNotifOpen(false);
                          }}
                          className="w-full text-left rounded-lg px-2.5 py-1.5 hover:bg-[#0F4C45]/[0.04] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="truncate text-[#0F4C45] font-medium">{item.customerName}</span>
                          <span className="text-[10.5px] text-[#C49A45] shrink-0">{item.stage}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <span className="h-5 w-[1px] bg-[#C49A45]/35" />

          {/* Profile Quick Access */}
          <div className="relative">
            <button
              type="button"
              aria-label="Vendor Profile Menu"
              onClick={() => {
                setProfileMenuOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-full hover:opacity-90 transition-opacity cursor-pointer"
            >
              <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#0B3934] text-[#FFFFFF] overflow-hidden border border-[#C49A45]/75 flex items-center justify-center text-xs font-serif shrink-0">
                {profile?.logoUrl || overview?.logoUrl ? (
                  <img
                    src={profile?.logoUrl || overview?.logoUrl}
                    alt={businessTitle}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  ownerInitial
                )}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#FFFFFF]/85" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#C49A45]/35 bg-[#FFFFFF] text-[#0F4C45] shadow-[0_12px_36px_rgba(11,57,52,0.35)] p-3 z-40 space-y-2">
                <div className="px-2 py-1.5 border-b border-[#0F4C45]/10">
                  <p className="font-serif text-sm font-medium text-[#0F4C45] truncate">{businessTitle}</p>
                  <p className="text-[11px] text-[#0F4C45]/60 truncate">{portalMeta.categoryLabel}</p>
                </div>
                <div className="space-y-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("profile");
                      setProfileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-[#0F4C45] hover:bg-[#0F4C45]/[0.04] transition-colors cursor-pointer"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-[#C49A45]" />
                    Business Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("settings");
                      setProfileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-[#0F4C45] hover:bg-[#0F4C45]/[0.04] transition-colors cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#C49A45]" />
                    Account Settings
                  </button>
                  {storefrontHref && (
                    <a
                      href={storefrontHref}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setProfileMenuOpen(false)}
                      className="w-full flex items-center justify-between rounded-xl px-2.5 py-2 text-[#0F4C45] hover:bg-[#0F4C45]/[0.04] transition-colors"
                    >
                      <span>View Storefront</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#C49A45]" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-[#0F4C45]/80 hover:bg-[#C49A45]/[0.08] hover:text-[#0F4C45] transition-colors border-t border-[#0F4C45]/10 mt-1 pt-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-[#C49A45]" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Hamburger Menu (Right-aligned to match Homepage Header) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden text-white hover:text-[#C8A96A] transition-colors cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0 relative">
        {/* Compact Desktop Sidebar */}
        <aside className="hidden lg:block w-60 shrink-0 h-full border-r border-[#C49A45]/35 bg-[#0F4C45]">
          <SidebarContent />
        </aside>

        {/* Mobile Drawer (Slides from Right to match Homepage Header Drawer) */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex justify-end touch-none overscroll-none">
            <div className="fixed inset-0 bg-black/65 backdrop-blur-[2px] touch-none" onClick={() => setMobileMenuOpen(false)} />
            <div className="relative w-[76vw] max-w-[340px] h-full bg-[#0B3B36] text-[#F7F3EC] border-l border-[#C49A45]/35 shadow-[-28px_0_70px_rgba(0,0,0,0.38)] z-10 overflow-y-auto overscroll-contain touch-pan-y">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-lg text-[#D8C39A] bg-[#082F2C]/80 border border-[#C49A45]/30 hover:text-[#FFFFFF] z-20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <SidebarContent mobile />
            </div>
          </div>
        )}

        {/* Main Workspace Canvas (Royal Forest Green with Delicate Arch Backdrop) */}
        <div
          ref={mainScrollRef}
          data-vendor-main-scroll="true"
          className={`flex-1 min-w-0 h-full relative overflow-x-hidden overscroll-contain bg-[#0F4C45] max-lg:[scrollbar-width:none] max-lg:[-ms-overflow-style:none] max-lg:[&::-webkit-scrollbar]:hidden ${mobileMenuOpen ? "max-lg:overflow-hidden max-lg:touch-none" : ""
            } ${activeTab === "messages" ? "overflow-hidden lg:overflow-hidden" : "overflow-y-auto lg:overflow-y-auto"
            }`}
        >
          {/* Mobile Architectural Arch Backdrop behind Welcome Section */}
          <svg
            aria-hidden="true"
            className="lg:hidden pointer-events-none select-none absolute top-0 right-0 w-[330px] h-[215px]"
            viewBox="0 0 330 215"
            fill="none"
          >
            <defs>
              <radialGradient id="clocheMobileArchGlow" cx="68%" cy="32%" r="70%">
                <stop offset="0%" stopColor="#1D7267" stopOpacity="0.58" />
                <stop offset="65%" stopColor="#14584F" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#0F4C45" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="clocheMobileArchFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1E766A" stopOpacity="0.52" />
                <stop offset="100%" stopColor="#0F4C45" stopOpacity="0" />
              </linearGradient>
            </defs>
            <rect width="330" height="215" fill="url(#clocheMobileArchGlow)" />
            <path d="M52 215V106C52 56 90 22 138 22C186 22 224 56 224 106V215H194V108C194 74 169 50 138 50C107 50 82 74 82 108V215H52Z" fill="url(#clocheMobileArchFill)" />
            <path d="M168 215V98C168 42 210 8 262 8C304 8 330 34 330 82V215H296V96C296 62 276 42 252 42C224 42 200 66 200 100V215H168Z" fill="url(#clocheMobileArchFill)" />
            <path d="M25 215V126C25 84 54 58 92 58" stroke="#D0A13E" strokeOpacity="0.14" strokeWidth="1" />
          </svg>
          {/* Desktop Delicate Arch Backdrop (unchanged) */}
          <svg
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute top-0 right-0 w-[520px] h-[340px] text-[#C49A45] opacity-[0.07]"
            viewBox="0 0 520 340"
            fill="none"
          >
            <path d="M120 340V145C120 75 180 28 245 28C310 28 370 75 370 145V340" stroke="currentColor" strokeWidth="1.5" />
            <path d="M295 340V160C295 102 342 60 398 60C454 60 500 102 500 160V340" stroke="currentColor" strokeWidth="1.2" />
            <path d="M25 340V190C25 135 68 96 118 96" stroke="currentColor" strokeWidth="1" />
          </svg>
          <main
            className={`relative z-10 flex-1 px-3.5 py-3.5 pb-[calc(18px+env(safe-area-inset-bottom))] sm:px-8 lg:px-10 sm:py-8 lg:pb-8 max-w-6xl w-full mx-auto ${
              activeTab === "messages" ? "h-full flex flex-col pb-2 lg:h-full lg:flex lg:flex-col lg:py-6 lg:pb-6" : ""
            }`}
          >
            {activeTab === "overview" && (
              <PhotographerOverviewSection
                overview={overview}
                leads={leads}
                reviewsData={reviewsData}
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
                onRefresh={() => refreshSection("leads")}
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
                key={profile?.vendorId || "vendor-profile"}
                profile={profile}
                onRefresh={refreshAll}
                onProfileSaved={handleProfileSaved}
                showToast={showToast}
              />
            )}

            {activeTab === "location" && (
              <VendorLocationSection
                key={`${profile?.vendorId || "vendor"}-location`}
                profile={profile}
                onRefresh={() => refreshSection("profile")}
                showToast={showToast}
              />
            )}

            {activeTab === "collections" && canManageCollections && (
              <VendorCollectionsSection
                collections={collections}
                categorySlug={portalMeta.categorySlug}
                categoryName={portalMeta.categoryLabel}
                onRefresh={() => refreshSection("collections")}
                showToast={showToast}
              />
            )}

            {activeTab === "collections" && !canManageCollections && !loading && (
              <PhotographerOverviewSection
                overview={overview}
                leads={leads}
                reviewsData={reviewsData}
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
                onRefresh={() => refreshSection("services")}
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
                onRefresh={() => refreshSection("portfolio")}
                showToast={showToast}
              />
            )}

            {activeTab === "packages" && (
              <PhotographerPackagesSection
                packages={packages}
                categorySlug={portalMeta.categorySlug}
                categoryName={portalMeta.categoryLabel}
                onRefresh={() => refreshSection("packages")}
                showToast={showToast}
              />
            )}

            {activeTab === "reviews" && (
              <PhotographerReviewsSection
                reviewsData={reviewsData}
                categoryLabel={portalMeta.categoryLabel}
                onRefresh={() => refreshSection("reviews")}
                showToast={showToast}
              />
            )}

            {activeTab === "faqs" && (
              <PhotographerFaqsSection
                photographerFaqs={faqs}
                customerQuestions={customerQuestions}
                categoryLabel={portalMeta.categoryLabel}
                onRefresh={() => refreshSection("faqs")}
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

      {/* Fixed Mobile Bottom Navigation Bar (Matches Homepage BottomNavBar styling) */}
      <nav
        aria-label="Vendor Mobile Quick Navigation"
        className="lg:hidden shrink-0 z-30 flex h-[64px] items-center justify-around bg-[#0F4C45] px-2 pb-[max(7px,env(safe-area-inset-bottom))] pt-2 text-white shadow-[0_-8px_24px_rgba(0,0,0,0.16)]"
      >
        {[
          { id: "overview" as PhotographerTab, label: "Home", icon: LayoutDashboard },
          { id: "leads" as PhotographerTab, label: "Leads", icon: Users },
          { id: "messages" as PhotographerTab, label: "Messages", icon: MessageSquare, badge: unreadMessages },
          { id: "settings" as PhotographerTab, label: "Settings", icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === "messages") setSelectedChatLeadId(null);
                setActiveTab(item.id);
                setMobileMenuOpen(false);
                setNotifOpen(false);
                setProfileMenuOpen(false);
              }}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[10px] font-medium uppercase leading-none transition-colors cursor-pointer ${active ? "text-[#D4B66E]" : "text-white hover:text-[#D4B66E]"
                }`}
            >
              <span className="relative">
                <Icon className="h-[22px] w-[22px]" strokeWidth={2} />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-1 rounded-full bg-[#C8A96A] text-[#0F4C45] text-[8.5px] font-semibold flex items-center justify-center">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </span>
              <span className="truncate text-[10px] leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export const UniversalVendorDashboard = PhotographerVendorDashboard;
