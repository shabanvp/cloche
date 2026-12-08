"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Check,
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
  Users,
  X,
} from "lucide-react";
import {
  getPublicationStatusMeta,
  getVendorPortalCategoryMeta,
  getVendorStorefrontPreviewHref,
} from "@/lib/vendorPortalMeta";
import { VendorCategoryIcon, getPublicationToneClasses } from "../VendorCategoryIcon";
import type { PhotographerOverviewBundle, PhotographerTab } from "../types";

interface Props {
  overview: PhotographerOverviewBundle | null;
  loading: boolean;
  onNavigateTab: (tab: PhotographerTab) => void;
  onTogglePublication: (status: "published" | "draft") => Promise<void>;
  togglingVisibility: boolean;
  showToast?: (msg: string, type?: "success" | "error") => void;
}

export function PhotographerOverviewSection({
  overview,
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
      <div className="space-y-4 animate-pulse">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 h-36 rounded-2xl bg-[#F3F4F6]/70" />
          <div className="lg:col-span-4 h-36 rounded-2xl bg-[#F3F4F6]/70" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-28 rounded-2xl bg-[#F3F4F6]/60" />
          <div className="h-28 rounded-2xl bg-[#F3F4F6]/60" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-[#F3F4F6]/50" />
          ))}
        </div>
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
    `Explore ${portalMeta.businessNoun} services, portfolio, and packages from ${studioName} on Cloche.`;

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

  const firstHint = overview?.completionHints?.[0];
  const nextMissingTab = (firstHint?.tab as PhotographerTab) || "profile";
  const completionSummary =
    completion >= 100
      ? "All key business details & portfolio assets are complete."
      : firstHint?.label
        ? `Next step: ${firstHint.label}`
        : "Complete your business details and portfolio to boost couple trust.";

  const handleOpenShare = async () => {
    setCopied(false);
    // On mobile/touch devices with native Web Share API, offer native share first; fallback to full Share drawer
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
          showToast?.("Use the social links below or Copy Profile Link.", "error");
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

  const quickActions = [
    {
      title: "Manage Portfolio",
      subtitle: `${m?.photosCount ?? 0} photos · ${m?.albumsCount ?? 0} albums`,
      icon: ImageIcon,
      accent: "bg-[#F8F5ED] text-[#0F4C45] border border-[#C49A45]/30",
      onClick: () => onNavigateTab("portfolio"),
    },
    {
      title: "Manage Packages",
      subtitle: `${m?.activePackagesCount ?? 0} active offering${(m?.activePackagesCount ?? 0) === 1 ? "" : "s"}`,
      icon: Package,
      accent: "bg-[#F8F5ED] text-[#C49A45] border border-[#C49A45]/30",
      onClick: () => onNavigateTab("packages"),
    },
    {
      title: "Messages",
      subtitle:
        unreadMessages > 0
          ? `${unreadMessages} unread conversation${unreadMessages === 1 ? "" : "s"}`
          : "View client chats",
      badge: unreadMessages > 0 ? unreadMessages : undefined,
      icon: MessageSquare,
      accent: "bg-[#F8F5ED] text-[#0F4C45] border border-[#C49A45]/30",
      onClick: () => onNavigateTab("messages"),
    },
    {
      title: "Share Profile",
      subtitle: "Send link to couples",
      icon: Share2,
      accent: "bg-[#F8F5ED] text-[#C49A45] border border-[#C49A45]/30",
      onClick: handleOpenShare,
    },
  ];

  const encodedUrl = encodeURIComponent(publicUrl);
  const encodedText = encodeURIComponent(`${studioName} — ${studioDesc}`);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Row 1: Refined Royal Green Welcome + Warm Ivory/White Profile Completion */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Welcome Hero */}
        <div className="lg:col-span-8 rounded-2xl border border-[#C49A45]/35 bg-[#0F4C45] p-6 sm:p-7 shadow-[0_6px_24px_rgba(15,76,69,0.08)] text-white flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl overflow-hidden border border-[#C49A45]/45 bg-[#0B3B2D]/60 shrink-0 flex items-center justify-center">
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

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-[#C49A45]/35 px-2.5 py-0.5 text-[11px] font-medium text-[#F8F5ED]">
                  <Sparkles className="w-3 h-3 text-[#C49A45]" />
                  {studioName}
                </span>
                <button
                  type="button"
                  disabled={togglingVisibility}
                  onClick={() => onTogglePublication(isPublished ? "draft" : "published")}
                  title="Click to toggle public listing visibility"
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium border transition-colors ${
                    statusMeta.tone === "published"
                      ? "bg-[#F8F5ED] text-[#0F4C45] border-[#C49A45]/40"
                      : statusTone.badge
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${statusMeta.tone === "published" ? "bg-[#0F4C45]" : statusTone.dot
                      }`}
                  />
                  {statusMeta.label}
                </button>
              </div>

              <h2 className="font-serif text-xl sm:text-[26px] font-medium text-white tracking-tight truncate leading-snug">
                Welcome back, {ownerDisplayName}!
              </h2>
              <p className="text-xs sm:text-sm font-normal text-white/80">
                Manage your {portalMeta.businessNoun} business and connect with customers through Cloche.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-white/12">
            <span className="text-xs font-normal text-[#F8F5ED]/80">
              {statusMeta.description}
            </span>
            {previewHref && (
              <a
                href={previewHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F8F5ED] px-4 py-2 text-xs font-medium text-[#0F4C45] hover:bg-white transition-colors shrink-0"
              >
                Preview Public Profile
                <ArrowUpRight className="w-3.5 h-3.5 text-[#C49A45]" />
              </a>
            )}
          </div>
        </div>

        {/* Compact Profile Completion Card */}
        <div className="lg:col-span-4 rounded-2xl border border-[#C49A45]/25 bg-[#FFFFFF] p-6 shadow-[0_2px_14px_rgba(15,76,69,0.035)] flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#7A807C]">
                Profile Completion
              </span>
              <span className="font-serif text-2xl font-medium text-[#0F4C45]">
                {completion}%
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-[#F8F5ED] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#C49A45] transition-all duration-500"
                style={{ width: `${completion}%` }}
              />
            </div>

            <p className="text-xs font-normal text-[#5A625E] leading-relaxed">{completionSummary}</p>
          </div>

          <div className="pt-3 border-t border-[#F8F5ED] flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigateTab(completion < 100 ? nextMissingTab : "profile")}
              className="text-xs font-medium text-[#0F4C45] hover:text-[#C49A45] transition-colors inline-flex items-center gap-1"
            >
              {completion < 100 ? "Complete missing details →" : "Edit business profile →"}
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Two Clean, Balanced Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <button
          type="button"
          onClick={() => onNavigateTab("leads")}
          className="group text-left rounded-2xl border border-[#C49A45]/25 bg-[#FFFFFF] p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,76,69,0.035)] transition-all duration-200 hover:border-[#C49A45]/60 hover:shadow-[0_8px_22px_rgba(15,76,69,0.06)] flex items-center justify-between gap-4"
        >
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#7A807C]">
              Total Leads
            </p>
            <p className="font-serif text-[28px] sm:text-[32px] font-medium text-[#0F4C45] leading-none">
              {totalLeads}
            </p>
            <p className="text-xs font-normal text-[#5A625E]">
              Unique couples who contacted your business ·{" "}
              <span className="font-medium text-[#0F4C45] group-hover:text-[#C49A45] transition-colors whitespace-nowrap">
                View Leads →
              </span>
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#F8F5ED] text-[#0F4C45] border border-[#C49A45]/30 flex items-center justify-center shrink-0 group-hover:bg-[#0F4C45] group-hover:text-[#C49A45] transition-colors">
            <Users className="w-5 h-5" strokeWidth={1.65} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("inquiries")}
          className="group text-left rounded-2xl border border-[#C49A45]/25 bg-[#FFFFFF] p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,76,69,0.035)] transition-all duration-200 hover:border-[#C49A45]/60 hover:shadow-[0_8px_22px_rgba(15,76,69,0.06)] flex items-center justify-between gap-4"
        >
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#7A807C]">
              Pending Inquiries
            </p>
            <p className="font-serif text-[28px] sm:text-[32px] font-medium text-[#0F4C45] leading-none">
              {pendingInquiries}
            </p>
            <p className="text-xs font-normal text-[#5A625E]">
              Inquiries awaiting attention ·{" "}
              <span className="font-medium text-[#0F4C45] group-hover:text-[#C49A45] transition-colors whitespace-nowrap">
                Review Inquiries →
              </span>
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#F8F5ED] text-[#C49A45] border border-[#C49A45]/30 flex items-center justify-center shrink-0 group-hover:bg-[#0F4C45] group-hover:text-[#C49A45] transition-colors">
            <Inbox className="w-5 h-5" strokeWidth={1.65} />
          </div>
        </button>
      </div>

      {/* Row 3: Four Unified, Airy Quick Actions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#7A807C]">
            Quick Actions
          </h3>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.title}
                type="button"
                onClick={act.onClick}
                className="group relative rounded-2xl border border-[#C49A45]/25 bg-[#FFFFFF] p-5 text-left shadow-[0_2px_10px_rgba(15,76,69,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C49A45]/60 hover:shadow-[0_6px_18px_rgba(15,76,69,0.05)] flex flex-col justify-between gap-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${act.accent}`}>
                    <Icon className="w-4 h-4" strokeWidth={1.65} />
                  </div>
                  {act.badge !== undefined ? (
                    <span className="rounded-full bg-[#0F4C45] border border-[#C49A45]/35 px-2 py-0.5 text-[10px] font-medium text-[#F8F5ED]">
                      {act.badge}
                    </span>
                  ) : (
                    <ArrowUpRight className="w-4 h-4 text-[#C49A45] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  )}
                </div>
                <div>
                  <p className="font-serif text-[15px] font-medium text-[#1F2724] group-hover:text-[#0F4C45] transition-colors">
                    {act.title}
                  </p>
                  <p className="text-[11.5px] font-normal text-[#6B7270] mt-0.5 truncate">
                    {act.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Share Profile Modal (Desktop & Fallback Sheet) */}
      {shareOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShareOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#C49A45]/30 bg-[#FFFFFF] p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#C49A45]">
                  Share Public Profile
                </p>
                <h3 className="font-serif text-xl font-medium text-[#0F4C45] mt-0.5">
                  {studioName}
                </h3>
                <p className="text-xs font-normal text-[#5A625E] mt-1 line-clamp-2">{studioDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="p-1.5 rounded-lg text-[#7A807C] hover:bg-[#F8F5ED]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Copy URL Bar */}
            <div className="rounded-xl border border-[#C49A45]/30 bg-[#F8F5ED]/60 p-2 flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#7A807C] ml-1.5 shrink-0" />
              <input
                type="text"
                readOnly
                value={publicUrl}
                className="flex-1 bg-transparent text-xs font-normal text-[#1F2724] outline-none truncate"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C45] px-3 py-1.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#0B3B2D] shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#C49A45]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied!" : "Copy Link"}
              </button>
            </div>

            {/* Direct Destination Buttons */}
            <div className="grid grid-cols-2 gap-2.5 text-xs font-medium">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${publicUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-xl border border-[#C49A45]/25 bg-white px-3.5 py-2.5 text-[#1F2724] hover:border-[#0F4C45] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#0F4C45]" />
                WhatsApp
              </a>

              <a
                href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-xl border border-[#C49A45]/25 bg-white px-3.5 py-2.5 text-[#1F2724] hover:border-[#0F4C45] transition-colors"
              >
                <Send className="w-4 h-4 text-[#0F4C45]" />
                Telegram
              </a>

              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-xl border border-[#C49A45]/25 bg-white px-3.5 py-2.5 text-[#1F2724] hover:border-[#0F4C45] transition-colors"
              >
                <Share2 className="w-4 h-4 text-[#0F4C45]" />
                Facebook
              </a>

              <a
                href={`mailto:?subject=${encodeURIComponent(studioName)}&body=${encodeURIComponent(`${studioDesc}\n\nView our portfolio & packages on Cloche:\n${publicUrl}`)}`}
                className="flex items-center gap-2.5 rounded-xl border border-[#C49A45]/25 bg-white px-3.5 py-2.5 text-[#1F2724] hover:border-[#0F4C45] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#0F4C45]" />
                Email
              </a>
            </div>

            {typeof navigator !== "undefined" && typeof navigator.share === "function" ? (
              <button
                type="button"
                onClick={handleNativeShareClick}
                className="w-full rounded-xl bg-[#0F4C45] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3B2D] transition-colors"
              >
                Share via Device Apps (Instagram Stories, Messages, etc.)
              </button>
            ) : (
              <p className="text-[11px] text-[#6B7280] bg-[#FFFFFF] rounded-xl px-3 py-2 border border-[#F3F4F6]">
                To share on Instagram from desktop, copy your profile link above and paste it into your Instagram bio or story link sticker.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
