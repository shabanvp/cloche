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
      variant: "green" as const,
      accent: "bg-[#0B3B2D] text-[#C8A96A] border border-[#C8A96A]",
      onClick: () => onNavigateTab("portfolio"),
    },
    {
      title: "Manage Packages",
      subtitle: `${m?.activePackagesCount ?? 0} active offering${(m?.activePackagesCount ?? 0) === 1 ? "" : "s"}`,
      icon: Package,
      variant: "white" as const,
      accent: "bg-[#0F4C45] text-[#C8A96A] border border-[#C8A96A]",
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
      variant: "green" as const,
      accent: "bg-[#0B3B2D] text-[#C8A96A] border border-[#C8A96A]",
      onClick: () => onNavigateTab("messages"),
    },
    {
      title: "Share Profile",
      subtitle: "Send link to couples",
      icon: Share2,
      variant: "white" as const,
      accent: "bg-[#0F4C45] text-[#C8A96A] border border-[#C8A96A]",
      onClick: handleOpenShare,
    },
  ];

  const encodedUrl = encodeURIComponent(publicUrl);
  const encodedText = encodeURIComponent(`${studioName} — ${studioDesc}`);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Row 1: Editorial Welcome + Compact Profile Completion */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Welcome Hero */}
        <div className="lg:col-span-8 rounded-2xl border-2 border-[#C8A96A] bg-gradient-to-br from-[#0F4C45] via-[#0F4C45] to-[#0B3B2D] p-5 sm:p-6 shadow-[0_12px_30px_rgba(15,76,69,0.16)] text-white flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-[#C8A96A] bg-[#0B3B2D] shrink-0 shadow-sm flex items-center justify-center">
              {thumbnailUrl ? (
                <img
                  src={thumbnailUrl}
                  alt={studioName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <VendorCategoryIcon iconKey={portalMeta.iconKey} className="w-7 h-7 text-[#C8A96A]" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-[#C8A96A]/65 px-2.5 py-0.5 text-[11px] font-semibold text-[#C8A96A]">
                  <Sparkles className="w-3 h-3 text-[#C8A96A]" />
                  {studioName}
                </span>
                <button
                  type="button"
                  disabled={togglingVisibility}
                  onClick={() => onTogglePublication(isPublished ? "draft" : "published")}
                  title="Click to toggle public listing visibility"
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition-colors ${
                    statusMeta.tone === "published"
                      ? "bg-[#C8A96A] text-[#0F4C45] border-white/40"
                      : statusTone.badge
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      statusMeta.tone === "published" ? "bg-[#0F4C45]" : statusTone.dot
                    }`}
                  />
                  {statusMeta.label}
                </button>
              </div>

              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-white tracking-tight truncate">
                Welcome back, {ownerDisplayName}!
              </h2>
              <p className="text-xs sm:text-sm text-white/85">
                Manage your {portalMeta.businessNoun} business and connect with customers through Cloche.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#C8A96A]/35">
            <span className="text-[11px] text-[#C8A96A]">
              {statusMeta.description}
            </span>
            {previewHref && (
              <a
                href={previewHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8A96A] px-3.5 py-1.5 text-xs font-semibold text-[#0F4C45] border border-white/30 hover:bg-white transition-colors shrink-0 shadow-xs"
              >
                Preview Public Profile
                <ArrowUpRight className="w-3.5 h-3.5 text-[#0F4C45]" />
              </a>
            )}
          </div>
        </div>

        {/* Compact Profile Completion Card */}
        <div className="lg:col-span-4 rounded-2xl border-2 border-[#C8A96A] border-t-4 border-t-[#0F4C45] bg-[#FFFFFF] p-5 shadow-[0_6px_22px_rgba(15,76,69,0.06)] flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0F4C45]">
                Profile Completion
              </span>
              <span className="font-serif text-base font-bold rounded-lg bg-[#0F4C45] text-[#C8A96A] border border-[#C8A96A] px-2.5 py-0.5">
                {completion}%
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-[#0F4C45]/12 border border-[#C8A96A]/45 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#C8A96A] transition-all duration-500"
                style={{ width: `${completion}%` }}
              />
            </div>

            <p className="text-xs text-[#4B5563] leading-relaxed">{completionSummary}</p>
          </div>

          <div className="pt-2 border-t border-[#C8A96A]/35 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigateTab(completion < 100 ? nextMissingTab : "profile")}
              className="text-xs font-semibold text-[#0F4C45] hover:text-[#0B3B2D] transition-colors inline-flex items-center gap-1"
            >
              {completion < 100 ? "Complete missing details →" : "Edit business profile →"}
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Two Primary Statistics Only (Contrasting Royal Green + White Balance) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab("leads")}
          className="group text-left rounded-2xl border-2 border-[#C8A96A] bg-[#0F4C45] text-white p-5 transition-all hover:bg-[#0B3B2D] hover:shadow-[0_10px_28px_rgba(15,76,69,0.18)] flex items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C8A96A]">
              Total Leads
            </p>
            <p className="font-serif text-3xl sm:text-4xl font-semibold text-[#C8A96A]">
              {totalLeads}
            </p>
            <p className="text-xs text-white/85">
              Unique couples who contacted your business ·{" "}
              <span className="font-semibold text-[#C8A96A] group-hover:underline whitespace-nowrap">
                View Leads →
              </span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#0B3B2D] text-[#C8A96A] border border-[#C8A96A] flex items-center justify-center shrink-0 group-hover:bg-[#C8A96A] group-hover:text-[#0F4C45] transition-colors">
            <Users className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("inquiries")}
          className="group text-left rounded-2xl border-2 border-[#0F4C45] border-t-4 border-t-[#C8A96A] bg-[#FFFFFF] p-5 transition-all hover:shadow-[0_10px_26px_rgba(15,76,69,0.10)] flex items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F4C45]">
              Pending Inquiries
            </p>
            <p className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F4C45]">
              {pendingInquiries}
            </p>
            <p className="text-xs text-[#4B5563]">
              Inquiries awaiting attention ·{" "}
              <span className="font-semibold text-[#0F4C45] group-hover:underline whitespace-nowrap">
                Review Inquiries →
              </span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#0F4C45] text-[#C8A96A] border border-[#C8A96A] flex items-center justify-center shrink-0 group-hover:bg-[#C8A96A] group-hover:text-[#0F4C45] transition-colors">
            <Inbox className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* Row 3: Four Compact Quick Actions (Alternating Royal Green & Gold-Bordered White) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0F4C45]">
            Quick Actions
          </h3>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {quickActions.map((act) => {
            const Icon = act.icon;
            const isGreenCard = act.variant === "green";
            return (
              <button
                key={act.title}
                type="button"
                onClick={act.onClick}
                className={`group relative rounded-2xl p-4 text-left transition-all hover:shadow-md flex flex-col justify-between gap-3 ${
                  isGreenCard
                    ? "border-2 border-[#C8A96A] bg-[#0F4C45] text-white hover:bg-[#0B3B2D]"
                    : "border-2 border-[#0F4C45] border-t-4 border-t-[#C8A96A] bg-[#FFFFFF] hover:bg-[#F9FAFB]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${act.accent}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  {act.badge !== undefined ? (
                    <span className="rounded-full bg-[#C8A96A] px-2 py-0.5 text-[10px] font-bold text-[#0F4C45]">
                      {act.badge}
                    </span>
                  ) : (
                    <ArrowUpRight
                      className={`w-4 h-4 transition-colors ${
                        isGreenCard
                          ? "text-[#C8A96A] group-hover:text-white"
                          : "text-[#C8A96A] group-hover:text-[#0F4C45]"
                      }`}
                    />
                  )}
                </div>
                <div>
                  <p
                    className={`font-serif text-sm font-semibold ${
                      isGreenCard ? "text-white" : "text-[#0F4C45]"
                    }`}
                  >
                    {act.title}
                  </p>
                  <p
                    className={`text-[11px] mt-0.5 truncate ${
                      isGreenCard ? "text-[#C8A96A]" : "text-[#4B5563]"
                    }`}
                  >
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
            className="w-full max-w-md rounded-2xl border border-[#C8A96A]/45 bg-[#FFFFFF] p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F4C45]">
                  Share Public Profile
                </p>
                <h3 className="font-serif text-xl font-semibold text-[#0F4C45] mt-0.5">
                  {studioName}
                </h3>
                <p className="text-xs text-[#4B5563] mt-1 line-clamp-2">{studioDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Copy URL Bar */}
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-2 flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#6B7280] ml-1.5 shrink-0" />
              <input
                type="text"
                readOnly
                value={publicUrl}
                className="flex-1 bg-transparent text-xs text-[#111827] outline-none truncate"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C45] px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#0B3B2D] shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#C8A96A]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied!" : "Copy Link"}
              </button>
            </div>

            {/* Direct Destination Buttons */}
            <div className="grid grid-cols-2 gap-2.5 text-xs font-medium">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${publicUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[#111827] hover:border-[#0F4C45] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#0F4C45]" />
                WhatsApp
              </a>

              <a
                href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[#111827] hover:border-[#0F4C45] transition-colors"
              >
                <Send className="w-4 h-4 text-[#0F4C45]" />
                Telegram
              </a>

              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[#111827] hover:border-[#0F4C45] transition-colors"
              >
                <Share2 className="w-4 h-4 text-[#0F4C45]" />
                Facebook
              </a>

              <a
                href={`mailto:?subject=${encodeURIComponent(studioName)}&body=${encodeURIComponent(`${studioDesc}\n\nView our portfolio & packages on Cloche:\n${publicUrl}`)}`}
                className="flex items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[#111827] hover:border-[#0F4C45] transition-colors"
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
