"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Calendar,
  Check,
  Clock,
  Copy,
  Globe,
  Image as ImageIcon,
  Inbox,
  Mail,
  MessageCircle,
  MessageSquare,
  Package,
  Send,
  Share2,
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
import { VendorCategoryIcon, getPublicationToneClasses } from "../VendorCategoryIcon";
import {
  ED_BTN_PRIMARY,
  ED_BTN_SUBTLE,
  ED_CARD,
  ED_CARD_INTERACTIVE,
  ED_EYEBROW,
  ED_GOLD_CARD,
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
      <div className="min-h-[360px] flex items-center justify-center rounded-2xl border border-[#0F4C45]/10 bg-[#FFFFFF]">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#C49A45]/30 border-t-[#0F4C45]" />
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
  const latestReview = reviewsData?.reviews?.[0];

  const activityItems: Array<{
    id: string;
    title: string;
    detail: string;
    tab: PhotographerTab;
  }> = [];

  if (featuredEnquiries[0]) {
    activityItems.push({
      id: `lead-${featuredEnquiries[0].id}`,
      title: `Enquiry from ${featuredEnquiries[0].customerName}`,
      detail: `${featuredEnquiries[0].eventType} · ${formatShortDate(featuredEnquiries[0].createdAt)}`,
      tab: "inquiries",
    });
  }
  if (latestReview) {
    activityItems.push({
      id: `rev-${latestReview.id}`,
      title: `${latestReview.rating}★ review by ${latestReview.customerName}`,
      detail: formatShortDate(latestReview.createdAt),
      tab: "reviews",
    });
  }
  activityItems.push({
    id: "portfolio-status",
    title: "Portfolio curation",
    detail: `${m?.photosCount ?? 0} photos across ${m?.albumsCount ?? 0} story album${(m?.albumsCount ?? 0) === 1 ? "" : "s"}`,
    tab: "portfolio",
  });
  activityItems.push({
    id: "listing-status",
    title: isPublished ? "Storefront live on Cloche" : "Storefront in Draft mode",
    detail: isPublished
      ? `Visible to couples browsing ${portalMeta.categoryLabel}`
      : "Publish when ready to appear in public searches",
    tab: "settings",
  });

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
    cta: string;
    icon: any;
    onClick: () => void;
  }> = [
    {
      label: "Total Leads",
      value: totalLeads,
      caption: "Couples connected with your studio",
      cta: "View Leads",
      icon: Users,
      onClick: () => onNavigateTab("leads"),
    },
    {
      label: "Pending Inquiries",
      value: pendingInquiries,
      caption: "Enquiries awaiting a reply",
      cta: "Review Inquiries",
      icon: Inbox,
      onClick: () => onNavigateTab("inquiries"),
    },
    {
      label: "Packages & Pricing",
      value: activePackagesCount,
      caption: `${m?.activeServicesCount ?? 0} service offering${(m?.activeServicesCount ?? 0) === 1 ? "" : "s"} listed`,
      cta: "Manage Packages",
      icon: Package,
      onClick: () => onNavigateTab("packages"),
    },
    {
      label: "Reviews & Ratings",
      value: totalReviews > 0 ? avgRating.toFixed(1) : "—",
      caption: totalReviews > 0 ? `${totalReviews} verified review${totalReviews === 1 ? "" : "s"}` : "Awaiting first review",
      cta: "View Reviews",
      icon: Star,
      onClick: () => onNavigateTab("reviews"),
    },
  ];

  const quickActions = [
    {
      title: "Portfolio & Gallery",
      subtitle: `${m?.photosCount ?? 0} photos · ${m?.albumsCount ?? 0} albums`,
      icon: ImageIcon,
      onClick: () => onNavigateTab("portfolio"),
    },
    {
      title: "Packages & Pricing",
      subtitle: `${activePackagesCount} active package${activePackagesCount === 1 ? "" : "s"}`,
      icon: Package,
      onClick: () => onNavigateTab("packages"),
    },
    {
      title: "Messages",
      subtitle:
        unreadMessages > 0
          ? `${unreadMessages} unread message${unreadMessages === 1 ? "" : "s"}`
          : "Client conversations",
      badge: unreadMessages > 0 ? unreadMessages : undefined,
      icon: MessageSquare,
      onClick: () => onNavigateTab("messages"),
    },
    {
      title: "Share Profile",
      subtitle: "Send link to couples",
      icon: Share2,
      onClick: handleOpenShare,
    },
  ];

  const encodedUrl = encodeURIComponent(publicUrl);
  const encodedText = encodeURIComponent(`${studioName} — ${studioDesc}`);

  return (
    <div className="space-y-7">
      {/* Row 1: Editorial White Welcome Atelier + Profile Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div
          className={`lg:col-span-8 ${ED_CARD} border-t-2 border-t-[#C49A45] p-6 sm:p-7 flex flex-col justify-between gap-5`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl overflow-hidden border border-[#C49A45]/40 bg-[#FFFFFF] shrink-0 flex items-center justify-center">
              {thumbnailUrl ? (
                <img
                  src={thumbnailUrl}
                  alt={studioName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <VendorCategoryIcon iconKey={portalMeta.iconKey} className="w-6 h-6 text-[#C49A45]" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0F4C45]/15 bg-[#FFFFFF] px-3 py-0.5 text-[11px] font-medium text-[#0F4C45]">
                  <Sparkles className="w-3 h-3 text-[#C49A45]" strokeWidth={1.65} />
                  {studioName}
                </span>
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
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      statusMeta.tone === "published" ? "bg-[#C49A45]" : statusTone.dot
                    }`}
                  />
                  {statusMeta.label}
                </button>
              </div>

              <div>
                <h2 className="font-serif text-2xl sm:text-[28px] font-normal text-[#0F4C45] tracking-tight leading-snug">
                  Welcome back, {ownerDisplayName}
                </h2>
                <p className="text-xs sm:text-[13px] font-normal text-[#0F4C45]/70 mt-1 max-w-2xl leading-relaxed">
                  {studioDesc}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#0F4C45]/10">
            <span className="text-xs font-normal text-[#0F4C45]/65">
              {statusMeta.description}
            </span>
            <div className="flex items-center gap-2.5 shrink-0">
              {previewHref && (
                <a
                  href={previewHref}
                  target="_blank"
                  rel="noreferrer"
                  className={ED_BTN_SUBTLE}
                >
                  Preview Public Profile
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#C49A45]" strokeWidth={1.65} />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Profile Readiness */}
        <div className={`lg:col-span-4 ${ED_GOLD_CARD} p-6 flex flex-col justify-between gap-4`}>
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className={ED_EYEBROW}>Profile Completion</span>
              <span className="font-serif text-2xl font-normal text-[#0F4C45]">
                {completion}%
              </span>
            </div>

            <div className="h-[3px] w-full rounded-full bg-[#0F4C45]/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#C49A45] transition-all duration-500"
                style={{ width: `${completion}%` }}
              />
            </div>

            <p className="text-xs font-normal text-[#0F4C45]/70 leading-relaxed">
              {completionSummary}
            </p>
          </div>

          <div className="pt-3.5 border-t border-[#0F4C45]/10 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigateTab(completion < 100 ? nextMissingTab : "profile")}
              className="text-xs font-medium text-[#0F4C45] hover:text-[#C49A45] transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              {completion < 100 ? "Complete missing details →" : "Refine business profile →"}
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Balanced White Editorial Statistics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className={`group text-left ${ED_CARD_INTERACTIVE} p-5 flex flex-col justify-between gap-4 cursor-pointer`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={ED_EYEBROW}>{card.label}</span>
                <span className="w-8 h-8 rounded-xl border border-[#C49A45]/30 bg-[#FFFFFF] text-[#C49A45] flex items-center justify-center shrink-0 group-hover:border-[#C49A45] transition-colors">
                  <Icon className="w-4 h-4" strokeWidth={1.6} />
                </span>
              </div>

              <div className="space-y-1">
                <p className="font-serif text-[26px] font-normal text-[#0F4C45] leading-none">
                  {card.value}
                </p>
                <p className="text-[11.5px] font-normal text-[#0F4C45]/60 truncate">
                  {card.caption}
                </p>
              </div>

              <div className="pt-2.5 border-t border-[#0F4C45]/8 flex items-center justify-between text-[11.5px] font-medium text-[#0F4C45] group-hover:text-[#C49A45] transition-colors">
                <span>{card.cta}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#C49A45]" strokeWidth={1.65} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Row 3: Asymmetrical Featured Enquiries (7 cols) + Recent Activity & Quick Actions (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Featured Recent Enquiries */}
        <section className={`lg:col-span-7 ${ED_CARD} p-6 space-y-4`}>
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#0F4C45]/10">
            <div>
              <p className={ED_GOLD_EYEBROW}>Client Pipeline</p>
              <h3 className="font-serif text-lg font-medium text-[#0F4C45] mt-0.5">
                Recent Enquiries
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("inquiries")}
              className="text-xs font-medium text-[#0F4C45] hover:text-[#C49A45] transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              Review all →
            </button>
          </div>

          {featuredEnquiries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#C49A45]/40 bg-[#FFFFFF] py-9 px-5 text-center space-y-1.5">
              <Inbox className="w-6 h-6 text-[#C49A45] mx-auto" strokeWidth={1.5} />
              <p className="font-serif text-sm font-medium text-[#0F4C45]">
                No client enquiries yet
              </p>
              <p className="text-xs font-normal text-[#0F4C45]/60 max-w-sm mx-auto">
                Couples discovering your Cloche storefront will appear here with event dates and preferences.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#0F4C45]/8">
              {featuredEnquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-[#0F4C45] truncate">
                        {inq.customerName}
                      </span>
                      {inq.isUnread && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#C49A45] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs font-normal text-[#0F4C45]/65 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{inq.eventType}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#C49A45]" strokeWidth={1.6} />
                        {formatShortDate(inq.eventDate)}
                      </span>
                      {inq.location && (
                        <>
                          <span>·</span>
                          <span className="truncate">{inq.location}</span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-normal ${
                        ED_LEAD_STAGE_BADGE[inq.stage] || "border-[#0F4C45]/20 text-[#0F4C45]"
                      }`}
                    >
                      {inq.stage}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateTab("inquiries")}
                      className="rounded-lg border border-[#0F4C45]/15 bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#0F4C45] hover:border-[#C49A45] transition-colors cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right Column: Recent Activity + Compact Quick Actions */}
        <div className="lg:col-span-5 space-y-5">
          {/* Recent Activity */}
          <section className={`${ED_CARD} p-6 space-y-4`}>
            <div className="flex items-center justify-between pb-3 border-b border-[#0F4C45]/10">
              <div>
                <p className={ED_GOLD_EYEBROW}>Studio Log</p>
                <h3 className="font-serif text-lg font-medium text-[#0F4C45] mt-0.5">
                  Recent Activity
                </h3>
              </div>
              <Clock className="w-4 h-4 text-[#C49A45]" strokeWidth={1.6} />
            </div>

            <div className="space-y-3">
              {activityItems.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onNavigateTab(act.tab)}
                  className="w-full text-left flex items-start gap-3 group cursor-pointer"
                >
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#C49A45] shrink-0" />
                  <div className="min-w-0 flex-1 border-b border-[#0F4C45]/8 pb-2.5 group-last:border-b-0 group-last:pb-0">
                    <p className="text-xs font-medium text-[#0F4C45] group-hover:text-[#C49A45] transition-colors truncate">
                      {act.title}
                    </p>
                    <p className="text-[11px] font-normal text-[#0F4C45]/60 mt-0.5 truncate">
                      {act.detail}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Compact Quick Actions */}
          <section className="space-y-2.5">
            <h3 className={ED_EYEBROW}>Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((act) => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.title}
                    type="button"
                    onClick={act.onClick}
                    className={`group ${ED_CARD_INTERACTIVE} p-4 text-left flex flex-col justify-between gap-3 cursor-pointer`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-8 h-8 rounded-xl border border-[#C49A45]/30 bg-[#FFFFFF] text-[#0F4C45] flex items-center justify-center">
                        <Icon className="w-4 h-4 text-[#C49A45]" strokeWidth={1.6} />
                      </span>
                      {act.badge !== undefined ? (
                        <span className="rounded-full bg-[#0F4C45] px-2 py-0.5 text-[10px] font-medium text-[#FFFFFF]">
                          {act.badge}
                        </span>
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#C49A45] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      )}
                    </div>
                    <div>
                      <p className="font-serif text-[13.5px] font-medium text-[#0F4C45] truncate">
                        {act.title}
                      </p>
                      <p className="text-[11px] font-normal text-[#0F4C45]/60 mt-0.5 truncate">
                        {act.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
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
