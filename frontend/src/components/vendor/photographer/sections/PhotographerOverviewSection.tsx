"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Globe,
  Image as ImageIcon,
  Inbox,
  Mail,
  MessageCircle,
  MessageSquare,
  Pencil,
  Send,
  Share2,
  SlidersHorizontal,
  Star,
  Users,
  X,
} from "lucide-react";
import {
  getPublicationStatusMeta,
  getVendorPortalCategoryMeta,
  getVendorStorefrontPreviewHref,
} from "@/lib/vendorPortalMeta";
import { VendorCategoryIcon, getPublicationToneClasses } from "../VendorCategoryIcon";
import {
  ED_BTN_HEADER_OUTLINE,
  ED_BTN_PRIMARY,
  ED_CARD,
  ED_GOLD_EYEBROW,
  ED_LEAD_STAGE_BADGE,
  ED_MODAL_BACKDROP,
  ED_MODAL_PANEL,
} from "../editorialTheme";
import {
  formatShortDate,
  type PhotographerLeadItem,
  type PhotographerOverviewBundle,
  type PhotographerReviewsBundle,
  type PhotographerTab,
} from "../types";

function getLeadInitials(name: string): string {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0] || "CL").slice(0, 2).toUpperCase();
}

function formatCompactCount(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(Math.round(n));
}

interface Props {
  overview: PhotographerOverviewBundle | null;
  leads?: PhotographerLeadItem[];
  reviewsData?: PhotographerReviewsBundle | null;
  loading: boolean;
  onNavigateTab: (tab: PhotographerTab) => void;
  onTogglePublication: (status: "published" | "draft") => Promise<void>;
  togglingVisibility: boolean;
  showToast?: (msg: string, type?: "success" | "error") => void;
}

export function PhotographerOverviewSection({
  overview,
  leads = [],
  reviewsData = null,
  loading,
  onNavigateTab,
  onTogglePublication,
  togglingVisibility,
  showToast,
}: Props) {
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (loading && !overview) {
    return (
      <div className="min-h-[360px] flex items-center justify-center rounded-2xl border border-[#C49A45]/25 bg-[#0B3934]/40">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#C49A45]/35 border-t-[#C49A45]" />
      </div>
    );
  }

  const m = overview?.metrics;
  const statusMeta = getPublicationStatusMeta(overview?.publicationStatus);
  const statusTone = getPublicationToneClasses(statusMeta.tone);
  const isPublished = statusMeta.tone === "published";
  const portalMeta = getVendorPortalCategoryMeta(
    overview?.categorySlug,
    overview?.categoryName
  );
  const completion = overview?.profileCompletion ?? 0;
  const thumbnailUrl = overview?.coverUrl || overview?.logoUrl || "";
  const slugOrId = overview?.slug || overview?.vendorId || "";
  const studioName = overview?.businessName || portalMeta.categoryLabel;
  const ownerDisplayName = overview?.ownerName || portalMeta.defaultOwnerTitle;
  const studioDesc =
    overview?.intro ||
    overview?.tagline ||
    `Curate ${portalMeta.businessNoun} offerings, portfolio stories, and couple enquiries through Cloche.`;

  const previewHref = getVendorStorefrontPreviewHref(portalMeta.categorySlug, slugOrId);
  const publicPath = previewHref.replace(/\?preview=1$/, "");
  const publicUrl =
    typeof window !== "undefined" && publicPath
      ? `${window.location.origin}${publicPath}`
      : `https://cloche.in${publicPath}`;

  const shareText = `${studioName} — ${studioDesc}`;

  const totalLeads = m?.uniqueLeadsCount ?? 0;
  const pendingInquiries = m?.pendingInquiriesCount ?? m?.unreadMessagesCount ?? 0;
  const unreadMessages = m?.unreadMessagesCount ?? 0;
  const activePackagesCount = m?.activePackagesCount ?? 0;
  const avgRating = reviewsData?.averageRating ?? m?.averageRating ?? 0;
  const totalReviews = reviewsData?.totalReviews ?? m?.totalReviews ?? 0;

  const firstHint = overview?.completionHints?.[0];
  const nextMissingTab = (firstHint?.tab as PhotographerTab) || "profile";
  const completionSummary =
    completion >= 100
      ? "All essential business details and portfolio visuals are complete."
      : firstHint?.label
        ? `Next step: ${firstHint.label}`
        : "Complete your business details and portfolio to boost couple trust.";

  const featuredEnquiries = leads.slice(0, 4);

  const handleOpenShare = async () => {
    setCopied(false);
    const isTouchOrMobile =
      typeof window !== "undefined" &&
      (window.innerWidth < 768 || "ontouchstart" in window);
    if (
      isTouchOrMobile &&
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: studioName,
          text: shareText,
          url: publicUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === "AbortError") return;
      }
    }
    setShareOpen(true);
  };

  const handleNativeShareClick = async () => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: studioName,
          text: shareText,
          url: publicUrl,
        });
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          showToast?.("Use the social links below or Copy Link.", "error");
        }
      }
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      showToast?.("Public profile link copied!", "success");
      setTimeout(() => setCopied(false), 2200);
    } catch {
      showToast?.("Could not copy automatically. Please copy the link manually.", "error");
    }
  };

  const statCards: Array<{
    label: string;
    value: string | number;
    caption: string;
    icon: any;
    onClick: () => void;
  }> = [
    {
      label: "Total Leads",
      value: totalLeads,
      caption: pendingInquiries > 0 ? `${pendingInquiries} pending` : "Active pipeline",
      icon: Users,
      onClick: () => onNavigateTab("leads"),
    },
    {
      label: "Average Rating",
      value: totalReviews > 0 ? avgRating.toFixed(1) : "0.0",
      caption: `${totalReviews} review${totalReviews === 1 ? "" : "s"}`,
      icon: Star,
      onClick: () => onNavigateTab("reviews"),
    },
    {
      label: "New Messages",
      value: unreadMessages,
      caption: `${activePackagesCount} package${activePackagesCount === 1 ? "" : "s"}`,
      icon: MessageSquare,
      onClick: () => onNavigateTab("messages"),
    },
    {
      label: "Profile Views",
      value: formatCompactCount(m?.profileViewsCount ?? 0),
      caption: `${m?.photosCount ?? 0} photo${(m?.photosCount ?? 0) === 1 ? "" : "s"}`,
      icon: Eye,
      onClick: () => onNavigateTab("portfolio"),
    },
  ];

  const quickActions = [
    {
      title: "Manage Portfolio",
      icon: ImageIcon,
      onClick: () => onNavigateTab("portfolio"),
    },
    {
      title: "Update Services",
      icon: SlidersHorizontal,
      onClick: () => onNavigateTab("services"),
    },
    {
      title: "View Messages",
      icon: MessageSquare,
      onClick: () => onNavigateTab("messages"),
    },
    {
      title: "Share Profile",
      icon: Share2,
      onClick: handleOpenShare,
    },
  ];

  const encodedUrl = encodeURIComponent(publicUrl);
  const encodedText = encodeURIComponent(`${studioName} — ${studioDesc}`);

  return (
    <div className="space-y-6">
      {/* Greeting Banner Directly on Royal Green Canvas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl sm:text-[32px] font-medium text-[#FFFFFF] tracking-tight leading-snug">
            Welcome back, {studioName || ownerDisplayName}!
          </h1>
          <p className="text-xs sm:text-[13.5px] font-normal text-[#FFFFFF]/75 mt-1 max-w-2xl">
            Manage your {portalMeta.businessNoun} business and connect with customers through Cloche.
          </p>
        </div>

        {previewHref && (
          <a
            href={previewHref}
            target="_blank"
            rel="noreferrer"
            className={`${ED_BTN_HEADER_OUTLINE} shrink-0 self-start sm:self-auto`}
          >
            <span>View Profile</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#C49A45]" strokeWidth={1.75} />
          </a>
        )}
      </div>

      {/* Row 1: Pure White Business Hero Card (8 cols) + Profile Completion Card (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 rounded-2xl border border-[#C49A45]/25 bg-[#FFFFFF] p-5 sm:p-6 relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          {/* Delicate Architectural Arch Watermark Inside Card */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-2 right-4 w-36 h-36 text-[#0F4C45] opacity-[0.045]"
            viewBox="0 0 160 160"
            fill="none"
          >
            <path d="M20 160V76C20 42 46 18 80 18C114 18 140 42 140 76V160" stroke="currentColor" strokeWidth="1.5" />
            <path d="M40 160V82C40 56 58 38 80 38C102 38 120 56 120 82V160" stroke="currentColor" strokeWidth="1.2" />
          </svg>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-5 min-w-0 flex-1">
            <div className="w-24 h-20 sm:w-32 sm:h-28 rounded-xl overflow-hidden border border-[#C49A45]/35 bg-[#0F4C45]/[0.04] shrink-0 flex items-center justify-center">
              {thumbnailUrl ? (
                <img
                  src={thumbnailUrl}
                  alt={studioName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <VendorCategoryIcon iconKey={portalMeta.iconKey} className="w-7 h-7 text-[#C49A45]" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={togglingVisibility}
                  onClick={() => onTogglePublication(isPublished ? "draft" : "published")}
                  title="Click to toggle public listing visibility"
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                    statusMeta.tone === "published"
                      ? "bg-[#0F4C45] text-[#FFFFFF] border-[#0F4C45]"
                      : statusTone.badge
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3 text-[#C49A45]" strokeWidth={1.9} />
                  {statusMeta.label}
                </button>
                <span className="inline-flex items-center rounded-full border border-[#C49A45]/35 bg-[#FFFFFF] px-2.5 py-0.5 text-[10.5px] font-medium text-[#0F4C45]/75">
                  {portalMeta.categoryLabel}
                </span>
              </div>

              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#0F4C45] truncate leading-tight">
                  {studioName}
                </h2>
                <p className="text-xs sm:text-[13px] font-normal text-[#0F4C45]/75 mt-1 line-clamp-1">
                  {studioDesc}
                </p>
                <p className="text-[11.5px] font-normal text-[#0F4C45]/55 mt-1.5 line-clamp-1">
                  {statusMeta.description}
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 shrink-0 self-start sm:self-end">
            <button
              type="button"
              onClick={() => onNavigateTab("profile")}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C49A45]/60 bg-[#FFFFFF] px-4 py-1.5 text-xs font-medium text-[#0F4C45] hover:bg-[#C49A45]/10 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 text-[#C49A45]" strokeWidth={1.7} />
              <span>Edit Profile</span>
            </button>
          </div>
        </div>

        {/* Profile Completion Card */}
        <div className="lg:col-span-4 rounded-2xl border border-[#C49A45]/25 bg-[#FFFFFF] p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between gap-4">
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-2 right-2 w-28 h-28 text-[#0F4C45] opacity-[0.04]"
            viewBox="0 0 120 120"
            fill="none"
          >
            <path d="M18 120V56C18 32 36 14 60 14C84 14 102 32 102 56V120" stroke="currentColor" strokeWidth="1.5" />
          </svg>

          <div className="relative z-10 space-y-3">
            <p className="font-serif text-base font-medium text-[#0F4C45]">
              Profile Completion
            </p>
            <p className="font-serif text-3xl sm:text-[34px] font-medium text-[#0F4C45] leading-none tabular-nums">
              {completion}%
            </p>
            <div className="h-2 w-full rounded-full bg-[#0F4C45]/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#C49A45] to-[#E6CA85] transition-all duration-500"
                style={{ width: `${completion}%` }}
              />
            </div>
            <p className="text-xs font-normal text-[#0F4C45]/70 leading-relaxed">
              {completionSummary}
            </p>
          </div>

          <div className="relative z-10 pt-2">
            <button
              type="button"
              onClick={() => onNavigateTab(completion < 100 ? nextMissingTab : "profile")}
              className="text-xs font-medium text-[#0F4C45] underline underline-offset-4 hover:text-[#C49A45] transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              {completion < 100 ? "Complete Profile →" : "Review Profile →"}
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: 4 Pure White Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="group text-left rounded-2xl border border-[#C49A45]/20 bg-[#FFFFFF] p-5 flex flex-col justify-between gap-3.5 hover:border-[#C49A45]/65 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="w-9 h-9 rounded-full bg-[#C49A45]/15 text-[#C49A45] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" strokeWidth={1.7} />
                </span>
                <span className="text-[11px] font-medium text-[#C49A45]">
                  {card.caption}
                </span>
              </div>

              <div>
                <p className="font-serif text-[28px] font-medium text-[#0F4C45] leading-none tabular-nums">
                  {card.value}
                </p>
                <p className="text-xs font-normal text-[#0F4C45]/75 mt-1.5">
                  {card.label}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Row 3: Asymmetrical Recent Leads (7 cols) + Quick Actions (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Recent Leads White Card */}
        <section className={`lg:col-span-7 ${ED_CARD} border-[#C49A45]/25 p-5 sm:p-6 space-y-4`}>
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#0F4C45]/10">
            <div className="flex items-center gap-2.5">
              <span className="w-[3px] h-5 rounded-full bg-[#C49A45]" />
              <h3 className="font-serif text-lg font-medium text-[#0F4C45]">
                Recent Leads
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("leads")}
              className="text-xs font-medium text-[#0F4C45] hover:text-[#C49A45] transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              View All →
            </button>
          </div>

          {featuredEnquiries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#C49A45]/40 bg-[#FFFFFF] py-9 px-5 text-center space-y-1.5">
              <Inbox className="w-6 h-6 text-[#C49A45] mx-auto" strokeWidth={1.5} />
              <p className="font-serif text-sm font-medium text-[#0F4C45]">
                No client leads yet
              </p>
              <p className="text-xs font-normal text-[#0F4C45]/60 max-w-sm mx-auto">
                Couples discovering your Cloche profile will appear here with event dates and preferences.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#0F4C45]/10">
              {featuredEnquiries.map((inq) => (
                <button
                  key={inq.id}
                  type="button"
                  onClick={() => onNavigateTab("leads")}
                  className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left hover:bg-[#0F4C45]/[0.02] rounded-lg px-1.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-8 h-8 rounded-full bg-[#0F4C45] text-[#FFFFFF] text-[11px] font-medium flex items-center justify-center shrink-0">
                      {getLeadInitials(inq.customerName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-[13px] font-medium text-[#0F4C45] truncate">
                        {inq.customerName}
                      </p>
                      <p className="text-[11px] font-normal text-[#0F4C45]/65 truncate flex items-center gap-1.5">
                        <span>{inq.eventType}</span>
                        <span>·</span>
                        <Calendar className="w-3 h-3 text-[#C49A45] shrink-0" strokeWidth={1.6} />
                        <span>{formatShortDate(inq.createdAt)}</span>
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium shrink-0 ${
                      ED_LEAD_STAGE_BADGE[inq.stage] || "border-[#0F4C45]/20 text-[#0F4C45]"
                    }`}
                  >
                    {inq.stage}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Quick Actions White Card */}
        <section className={`lg:col-span-5 ${ED_CARD} border-[#C49A45]/25 p-5 sm:p-6 space-y-4 flex flex-col justify-between`}>
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#0F4C45]/10">
            <span className="w-[3px] h-5 rounded-full bg-[#C49A45]" />
            <h3 className="font-serif text-lg font-medium text-[#0F4C45]">
              Quick Actions
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-3 flex-1 items-stretch">
            {quickActions.map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.title}
                  type="button"
                  onClick={act.onClick}
                  className="group rounded-xl border border-[#0F4C45]/12 bg-[#FFFFFF] p-3.5 flex flex-col items-center justify-center text-center gap-2.5 hover:border-[#C49A45] hover:bg-[#C49A45]/[0.05] transition-colors cursor-pointer"
                >
                  <Icon className="w-6 h-6 text-[#C49A45] group-hover:scale-105 transition-transform" strokeWidth={1.65} />
                  <span className="text-[11.5px] font-medium text-[#0F4C45] leading-snug">
                    {act.title}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Share Profile Modal */}
      {shareOpen && (
        <div className={ED_MODAL_BACKDROP} onClick={() => setShareOpen(false)}>
          <div
            className={`max-w-md ${ED_MODAL_PANEL} p-6 space-y-5`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={ED_GOLD_EYEBROW}>Share Public Profile</p>
                <h3 className="font-serif text-xl font-medium text-[#0F4C45] mt-0.5">
                  {studioName}
                </h3>
                <p className="text-xs font-normal text-[#0F4C45]/65 mt-1 line-clamp-2">
                  {studioDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="p-1.5 rounded-lg text-[#0F4C45]/60 hover:bg-[#0F4C45]/[0.05] hover:text-[#0F4C45] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border border-[#C49A45]/35 bg-[#FFFFFF] p-2 flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#C49A45] ml-1.5 shrink-0" />
              <input
                type="text"
                readOnly
                value={publicUrl}
                className="flex-1 bg-transparent text-xs font-normal text-[#0F4C45] outline-none truncate"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className={ED_BTN_PRIMARY}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#C49A45]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied!" : "Copy Link"}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs font-medium">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${publicUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-3.5 py-2.5 text-[#0F4C45] hover:border-[#C49A45] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#C49A45]" />
                WhatsApp
              </a>

              <a
                href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-3.5 py-2.5 text-[#0F4C45] hover:border-[#C49A45] transition-colors"
              >
                <Send className="w-4 h-4 text-[#C49A45]" />
                Telegram
              </a>

              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-3.5 py-2.5 text-[#0F4C45] hover:border-[#C49A45] transition-colors"
              >
                <Share2 className="w-4 h-4 text-[#C49A45]" />
                Facebook
              </a>

              <a
                href={`mailto:?subject=${encodeURIComponent(studioName)}&body=${encodeURIComponent(`${studioDesc}\n\nView our portfolio & packages on Cloche:\n${publicUrl}`)}`}
                className="flex items-center gap-2.5 rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-3.5 py-2.5 text-[#0F4C45] hover:border-[#C49A45] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#C49A45]" />
                Email
              </a>
            </div>

            {typeof navigator !== "undefined" && typeof navigator.share === "function" ? (
              <button
                type="button"
                onClick={handleNativeShareClick}
                className={`w-full ${ED_BTN_PRIMARY}`}
              >
                Share via Device Apps
              </button>
            ) : (
              <p className="text-[11px] font-normal text-[#0F4C45]/65 bg-[#FFFFFF] rounded-xl px-3 py-2 border border-[#0F4C45]/10">
                Copy your public profile link above to add directly to your Instagram bio or story link sticker.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
