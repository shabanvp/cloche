"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ExternalLink,
  FileBadge,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  Video,
  X,
  ZoomIn,
} from "lucide-react";

export interface AdminVerificationDocument {
  id: string;
  documentType: string;
  label: string;
  status: string;
  name: string;
  mimeType: string;
  fileKind: "image" | "pdf" | "file";
  sizeBytes: number | null;
  url: string;
  signedUrl: string | null;
  uploadedAt: string | null;
}

export interface AdminVendorFullDetails {
  vendor: {
    id: string;
    userId: string | null;
    vendorCode: string | null;
    status: string;
    publicationStatus: string;
    onboardingStage: string | null;
    isVerified: boolean;
    isKycVerified: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  };
  owner: {
    fullName: string;
    email: string;
    phone: string;
    registeredAt: string | null;
  };
  business: {
    businessName: string;
    slug: string | null;
    profileTitle: string;
    category: string;
    categorySlug: string;
    description: string;
    address: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
    location: string;
    serviceArea: string;
    yearsExperience: string;
    specialties: string[];
    startingPrice: string;
    pricingNotes: string;
    acceptedTerms: boolean;
  };
  categoryDetails: {
    sections: Array<{
      title: string;
      fields: Array<{ key: string; label: string; value: string }>;
    }>;
    raw: Record<string, any>;
  };
  offerings: {
    services: Array<{
      id: string;
      name: string;
      description: string;
      price: number | null;
      pricingUnit: string | null;
    }>;
    packages: Array<{
      id: string;
      name: string;
      price: number | null;
      description: string;
      features: string[];
      isPopular: boolean;
    }>;
    catalogItems: Array<{
      id: string;
      title: string;
      category: string;
      price: number | null;
      rentalPrice: number | null;
      description: string;
    }>;
  };
  media: {
    coverPhotoUrl: string | null;
    logoPhotoUrl: string | null;
    galleryPhotos: Array<{
      id: string;
      url: string;
      name: string;
      categoryTag?: string;
    }>;
    videoLinks: string[];
  };
  verificationDocuments: {
    ownerIdProof: AdminVerificationDocument | null;
    businessProof: AdminVerificationDocument | null;
    allDocuments: AdminVerificationDocument[];
  };
}

export interface VendorSummarySeed {
  id: string | number;
  boutique_name: string;
  owner_name?: string;
  category: string;
  email: string;
  phone?: string;
  city?: string;
  created_at?: string;
  status: string;
  publicationStatus?: string;
  description?: string;
}

interface VendorVerificationModalProps {
  vendorId: string | number;
  summarySeed?: VendorSummarySeed | null;
  onClose: () => void;
  onDecision: (
    vendorId: string | number,
    action: "approve" | "reject" | "suspend",
    reason?: string
  ) => Promise<void>;
}

function formatFileSize(bytes?: number | null): string {
  if (!bytes || !Number.isFinite(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateDisplay(value?: string | null): string {
  if (!value) return "Not available";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function DocumentPreviewCard({
  doc,
  title,
  emptyWarning,
  ownerFullName,
  onZoomImage,
}: {
  doc: AdminVerificationDocument | null;
  title: string;
  emptyWarning: string;
  ownerFullName?: string;
  onZoomImage: (url: string, label: string) => void;
}) {
  if (!doc || !doc.url) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            {title}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
            Not Uploaded
          </span>
        </div>
        <p className="text-xs text-amber-800">{emptyWarning}</p>
      </div>
    );
  }

  const verifiedColor =
    doc.status === "verified"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : doc.status === "rejected"
      ? "bg-red-50 text-red-700 border-red-200"
      : "bg-amber-50 text-amber-800 border-amber-200";

  return (
    <div className="rounded-2xl border border-[#C8A96A]/35 bg-[#FAF7F2]/60 p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#0F4C45] flex items-center gap-1.5">
            <FileBadge className="w-4 h-4 text-[#C8A96A] shrink-0" />
            <span className="truncate">{title}</span>
          </p>
          <p className="text-xs font-medium text-[#2B2523] mt-0.5 truncate">{doc.name}</p>
          <p className="text-[11px] text-[#7A6F67]">
            {doc.fileKind.toUpperCase()}
            {doc.mimeType ? ` · ${doc.mimeType}` : ""}
            {doc.sizeBytes ? ` · ${formatFileSize(doc.sizeBytes)}` : ""}
          </p>
        </div>

        <span
          className={`shrink-0 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${verifiedColor}`}
        >
          {doc.status}
        </span>
      </div>

      {ownerFullName && (
        <div className="rounded-xl bg-white border border-[#E6DDD0] px-3 py-2 text-[11px] text-[#5E544D]">
          Verify ID matches registered vendor name:{" "}
          <strong className="text-[#0F4C45]">{ownerFullName}</strong>
        </div>
      )}

      {doc.fileKind === "image" ? (
        <div className="relative rounded-xl overflow-hidden border border-[#E6DDD0] bg-white">
          <img
            src={doc.url}
            alt={doc.name}
            className="w-full max-h-64 object-contain bg-[#FAF7F2] cursor-pointer"
            onClick={() => onZoomImage(doc.url, `${title} — ${doc.name}`)}
          />
          <button
            type="button"
            onClick={() => onZoomImage(doc.url, `${title} — ${doc.name}`)}
            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#0F4C45]/90 text-white px-3 py-1 text-[11px] font-semibold shadow-sm hover:bg-[#0F4C45] cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5 text-[#C8A96A]" />
            Inspect Full Size
          </button>
        </div>
      ) : doc.fileKind === "pdf" ? (
        <div className="rounded-xl overflow-hidden border border-[#E6DDD0] bg-white">
          <iframe
            src={doc.url}
            title={doc.name}
            className="w-full h-64 bg-white"
          />
        </div>
      ) : (
        <div className="rounded-xl border border-[#E6DDD0] bg-white p-4 flex items-center gap-3">
          <FileText className="w-7 h-7 text-[#0F4C45] shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#2B2523] truncate">{doc.name}</p>
            <p className="text-[11px] text-[#7A6F67]">Open below to inspect this file</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <a
          href={doc.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] text-white px-3.5 py-1.5 text-xs font-semibold hover:bg-[#0C3D38] transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#C8A96A]" />
          Open {doc.fileKind === "pdf" ? "PDF" : "Document"} in New Tab
        </a>
        <a
          href={doc.url}
          download={doc.name}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DDD0] bg-white text-[#2B2523] px-3 py-1.5 text-xs font-semibold hover:border-[#C8A96A] transition-colors"
        >
          Download
        </a>
      </div>
    </div>
  );
}

export function VendorVerificationModal({
  vendorId,
  summarySeed,
  onClose,
  onDecision,
}: VendorVerificationModalProps) {
  const [details, setDetails] = useState<AdminVendorFullDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; label: string } | null>(null);

  useEffect(() => {
    let active = true;
    async function loadFullVendor() {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch(`/api/v1/admin/vendors/${encodeURIComponent(String(vendorId))}`, {
          cache: "no-store",
          credentials: "same-origin",
        });
        const json = await res.json();
        if (!active) return;

        if (res.ok && json?.success && json?.data) {
          setDetails(json.data);
        } else {
          setLoadError(
            json?.error?.message ||
              "Could not load complete database registration details for this vendor."
          );
        }
      } catch (err: any) {
        if (active) {
          setLoadError(err?.message || "Failed to fetch complete vendor registration record.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFullVendor();
    return () => {
      active = false;
    };
  }, [vendorId]);

  const currentStatus = (details?.vendor.status || summarySeed?.status || "pending").toLowerCase();
  const displayBusinessName =
    details?.business.businessName || summarySeed?.boutique_name || "Vendor Partner";
  const displayCategory = details?.business.category || summarySeed?.category || "Vendor";
  const displayOwnerName =
    details?.owner.fullName || summarySeed?.owner_name || "Vendor Owner";
  const displayEmail = details?.owner.email || summarySeed?.email || "Not provided";
  const displayPhone = details?.owner.phone || summarySeed?.phone || "Not provided";
  const displayLocation =
    details?.business.location || summarySeed?.city || "Location not provided";

  const canMakeDecision = !loading && (Boolean(details) || Boolean(summarySeed)) && !submittingAction;

  const triggerDecision = async (action: "approve" | "reject" | "suspend", reason?: string) => {
    setSubmittingAction(action);
    try {
      await onDecision(vendorId, action, reason);
    } finally {
      setSubmittingAction(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-[#C8A96A]/30 overflow-hidden">
        {/* Sticky Header */}
        <div className="px-6 py-5 border-b border-[#E6DDD0] bg-[#FAF7F2] flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#0F4C45] text-[#FAF7F2] flex items-center justify-center font-serif text-xl font-semibold shrink-0 shadow-sm overflow-hidden border border-[#C8A96A]/40">
              {details?.media.logoPhotoUrl ? (
                <img
                  src={details.media.logoPhotoUrl}
                  alt={displayBusinessName}
                  className="w-full h-full object-cover"
                />
              ) : (
                displayBusinessName.charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#0F4C45] text-[#FAF7F2]">
                  {displayCategory}
                </span>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                    currentStatus === "active"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : currentStatus === "rejected"
                      ? "bg-red-50 text-red-700 border-red-200"
                      : currentStatus === "suspended"
                      ? "bg-orange-50 text-orange-700 border-orange-200"
                      : "bg-amber-50 text-amber-800 border-amber-200"
                  }`}
                >
                  {currentStatus === "active"
                    ? "Approved & Active"
                    : currentStatus === "rejected"
                    ? "Rejected"
                    : currentStatus === "suspended"
                    ? "Suspended"
                    : "Pending Review"}
                </span>
                {details?.vendor.vendorCode && (
                  <span className="text-[11px] font-mono text-[#7A6F67]">
                    {details.vendor.vendorCode}
                  </span>
                )}
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#2B2523] mt-1 truncate">
                {displayBusinessName}
              </h2>
              <p className="text-xs text-[#7A6F67] truncate">
                Complete Registration Inspection &amp; ID Proof Verification · ID: #{String(vendorId)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#7A6F67] hover:text-[#2B2523] hover:bg-white transition-colors shrink-0 cursor-pointer"
            aria-label="Close verification modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-[#0F4C45]">
              <Loader2 className="w-8 h-8 animate-spin text-[#C8A96A]" />
              <p className="text-sm font-medium">
                Loading complete registration data, gallery photos, and KYC ID proof...
              </p>
            </div>
          ) : (
            <>
              {loadError && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Database Detail Notice</p>
                    <p className="mt-0.5">{loadError}</p>
                  </div>
                </div>
              )}

              {/* 1. ID Proof & Business Verification Documents (Top Priority for Admin) */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#0F4C45] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#C8A96A]" />
                    Identity &amp; Business Proof Verification
                  </h3>
                  <span className="text-[11px] text-[#7A6F67]">
                    Inspect uploaded ID document before approving
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <DocumentPreviewCard
                    doc={details?.verificationDocuments.ownerIdProof || null}
                    title="Vendor / Owner ID Proof"
                    emptyWarning="No personal Government / Owner ID proof was found for this registration."
                    ownerFullName={displayOwnerName}
                    onZoomImage={(url, label) => setLightboxImage({ url, label })}
                  />
                  <DocumentPreviewCard
                    doc={details?.verificationDocuments.businessProof || null}
                    title="Business Registration / Proof"
                    emptyWarning="No business license, GST, or studio registration certificate was uploaded."
                    onZoomImage={(url, label) => setLightboxImage({ url, label })}
                  />
                </div>
              </section>

              {/* 2. Personal / Owner & Business Summary */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[#E6DDD0] bg-[#FAF7F2]/50 p-5 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F4C45] flex items-center gap-1.5">
                    <User className="w-4 h-4 text-[#C8A96A]" />
                    Vendor Personal Details
                  </h4>
                  <div className="space-y-2 text-xs text-[#2B2523]">
                    <div className="flex justify-between gap-3">
                      <span className="text-[#7A6F67]">Full Name</span>
                      <span className="font-semibold text-right">{displayOwnerName}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#7A6F67]">Email Address</span>
                      <span className="font-semibold text-right flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-[#C8A96A]" />
                        {displayEmail}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#7A6F67]">Phone Number</span>
                      <span className="font-semibold text-right flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-[#C8A96A]" />
                        {displayPhone}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#7A6F67]">Registered Date</span>
                      <span className="font-medium text-right flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#C8A96A]" />
                        {formatDateDisplay(details?.vendor.createdAt || summarySeed?.created_at)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E6DDD0] bg-[#FAF7F2]/50 p-5 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F4C45] flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-[#C8A96A]" />
                    Business &amp; Location Details
                  </h4>
                  <div className="space-y-2 text-xs text-[#2B2523]">
                    <div className="flex justify-between gap-3">
                      <span className="text-[#7A6F67]">Business Name</span>
                      <span className="font-semibold text-right">{displayBusinessName}</span>
                    </div>
                    {details?.business.profileTitle && (
                      <div className="flex justify-between gap-3">
                        <span className="text-[#7A6F67]">Profile Tagline</span>
                        <span className="font-medium text-right">{details.business.profileTitle}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-3">
                      <span className="text-[#7A6F67]">Category</span>
                      <span className="font-semibold text-right">{displayCategory}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#7A6F67]">Location &amp; Address</span>
                      <span className="font-medium text-right flex items-start justify-end gap-1 max-w-[65%]">
                        <MapPin className="w-3.5 h-3.5 text-[#C8A96A] shrink-0 mt-0.5" />
                        <span>{displayLocation}</span>
                      </span>
                    </div>
                    {details?.business.serviceArea && (
                      <div className="flex justify-between gap-3">
                        <span className="text-[#7A6F67]">Service Area</span>
                        <span className="font-medium text-right">{details.business.serviceArea}</span>
                      </div>
                    )}
                    {details?.business.yearsExperience && (
                      <div className="flex justify-between gap-3">
                        <span className="text-[#7A6F67]">Experience</span>
                        <span className="font-medium text-right">{details.business.yearsExperience}</span>
                      </div>
                    )}
                    {details?.business.startingPrice && (
                      <div className="flex justify-between gap-3">
                        <span className="text-[#7A6F67]">Starting Price</span>
                        <span className="font-bold text-[#0F4C45] text-right">
                          ₹{Number(details.business.startingPrice).toLocaleString("en-IN")}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* Business Description & Specialties */}
              {(details?.business.description ||
                summarySeed?.description ||
                (details?.business.specialties && details.business.specialties.length > 0)) && (
                <section className="rounded-2xl border border-[#E6DDD0] p-5 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F4C45] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#C8A96A]" />
                    Business Description &amp; Specialties
                  </h4>
                  {(details?.business.description || summarySeed?.description) && (
                    <p className="text-xs sm:text-sm text-[#2B2523] leading-relaxed whitespace-pre-wrap bg-[#FAF7F2] rounded-xl p-3.5">
                      {details?.business.description || summarySeed?.description}
                    </p>
                  )}
                  {details?.business.specialties && details.business.specialties.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {details.business.specialties.map((spec) => (
                        <span
                          key={spec}
                          className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#EAF1ED] text-[#0F4C45]"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  )}
                  {details?.business.pricingNotes && (
                    <p className="text-xs text-[#5E544D]">
                      <strong className="text-[#2B2523]">Pricing Notes:</strong>{" "}
                      {details.business.pricingNotes}
                    </p>
                  )}
                </section>
              )}

              {/* 3. Category-Specific Registration Fields */}
              {details?.categoryDetails.sections && details.categoryDetails.sections.length > 0 && (
                <section className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F4C45] flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-[#C8A96A]" />
                    Category-Specific Registration Information ({displayCategory})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {details.categoryDetails.sections.map((section) => (
                      <div
                        key={section.title}
                        className="rounded-2xl border border-[#E6DDD0] bg-[#FAF7F2]/40 p-4 space-y-2.5"
                      >
                        <h4 className="text-xs font-bold text-[#0F4C45] border-b border-[#E6DDD0] pb-1.5">
                          {section.title}
                        </h4>
                        <div className="space-y-1.5 text-xs">
                          {section.fields.map((f) => (
                            <div key={f.key} className="flex justify-between gap-3">
                              <span className="text-[#7A6F67]">{f.label}</span>
                              <span className="font-semibold text-[#2B2523] text-right">
                                {f.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 4. Services, Packages & Catalog Offerings */}
              {details &&
                (details.offerings.services.length > 0 ||
                  details.offerings.packages.length > 0 ||
                  details.offerings.catalogItems.length > 0) && (
                  <section className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F4C45] flex items-center gap-1.5">
                      <Package className="w-4 h-4 text-[#C8A96A]" />
                      Services, Packages &amp; Offerings
                    </h3>

                    {details.offerings.services.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {details.offerings.services.map((svc) => (
                          <span
                            key={svc.id}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#2B2523]"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#0F4C45]" />
                            {svc.name}
                            {svc.price ? ` · ₹${svc.price.toLocaleString("en-IN")}` : ""}
                          </span>
                        ))}
                      </div>
                    )}

                    {details.offerings.packages.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {details.offerings.packages.map((pkg) => (
                          <div
                            key={pkg.id}
                            className="rounded-2xl border border-[#E6DDD0] p-4 space-y-2 bg-white"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-semibold text-sm text-[#2B2523]">
                                {pkg.name}
                              </span>
                              {pkg.price !== null && (
                                <span className="font-bold text-sm text-[#0F4C45] shrink-0">
                                  ₹{pkg.price.toLocaleString("en-IN")}
                                </span>
                              )}
                            </div>
                            {pkg.description && (
                              <p className="text-xs text-[#5E544D]">{pkg.description}</p>
                            )}
                            {pkg.features.length > 0 && (
                              <ul className="text-[11px] text-[#7A6F67] list-disc list-inside space-y-0.5">
                                {pkg.features.map((feat, i) => (
                                  <li key={`${pkg.id}-feat-${i}`}>{feat}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {details.offerings.catalogItems.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {details.offerings.catalogItems.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-2xl border border-[#E6DDD0] p-3.5 bg-[#FAF7F2]/50 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#2B2523]">{item.title}</span>
                              <span className="font-bold text-[#0F4C45]">
                                ₹
                                {(item.rentalPrice ?? item.price ?? 0).toLocaleString("en-IN")}
                              </span>
                            </div>
                            {item.category && (
                              <p className="text-[11px] text-[#7A6F67]">{item.category}</p>
                            )}
                            {item.description && (
                              <p className="text-[11px] text-[#5E544D]">{item.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}

              {/* 5. Submitted Cover, Logo, Portfolio Gallery & Videos */}
              {details &&
                (details.media.coverPhotoUrl ||
                  details.media.galleryPhotos.length > 0 ||
                  details.media.videoLinks.length > 0) && (
                  <section className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F4C45] flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-[#C8A96A]" />
                      Submitted Portfolio Photos &amp; Media
                    </h3>

                    {details.media.coverPhotoUrl && (
                      <div className="space-y-1">
                        <p className="text-[11px] font-semibold text-[#7A6F67]">Cover Photo</p>
                        <img
                          src={details.media.coverPhotoUrl}
                          alt="Vendor Cover"
                          className="w-full h-44 object-cover rounded-2xl border border-[#E6DDD0] cursor-pointer"
                          onClick={() =>
                            setLightboxImage({
                              url: details.media.coverPhotoUrl!,
                              label: `${displayBusinessName} — Cover Photo`,
                            })
                          }
                        />
                      </div>
                    )}

                    {details.media.galleryPhotos.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {details.media.galleryPhotos.map((photo) => (
                          <button
                            key={photo.id}
                            type="button"
                            onClick={() =>
                              setLightboxImage({
                                url: photo.url,
                                label: photo.categoryTag
                                  ? `${photo.name} (${photo.categoryTag})`
                                  : photo.name,
                              })
                            }
                            className="group relative aspect-square rounded-xl overflow-hidden border border-[#E6DDD0] bg-[#FAF7F2] cursor-pointer"
                          >
                            <img
                              src={photo.url}
                              alt={photo.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            {photo.categoryTag && (
                              <span className="absolute bottom-1 left-1 right-1 truncate rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                                {photo.categoryTag}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                    {details.media.videoLinks.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {details.media.videoLinks.map((link) => (
                          <a
                            key={link}
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#0F4C45] hover:border-[#C8A96A]"
                          >
                            <Video className="w-3.5 h-3.5 text-[#C8A96A]" />
                            {link}
                          </a>
                        ))}
                      </div>
                    )}
                  </section>
                )}

              {showRejectBox && (
                <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4 space-y-2.5">
                  <label className="text-xs font-bold text-red-900 block">
                    Rejection Reason (Optional note recorded in audit log)
                  </label>
                  <textarea
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="e.g., ID proof image was blurry or business address requires clarification..."
                    className="w-full rounded-xl border border-red-200 bg-white px-3 py-2 text-xs text-[#2B2523] focus:outline-none focus:border-red-500"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRejectBox(false)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[#5E544D] hover:bg-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!canMakeDecision}
                      onClick={() => triggerDecision("reject", rejectReason)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                    >
                      {submittingAction === "reject" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <X className="w-3.5 h-3.5" />
                      )}
                      Confirm Rejection
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Sticky Decision Footer */}
        <div className="px-6 py-4 border-t border-[#E6DDD0] bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-[#5E544D]">
            {loading ? (
              <span>Waiting for complete verification details before enabling approval...</span>
            ) : currentStatus === "active" ? (
              <span>Vendor is approved and eligible for marketplace storefront visibility.</span>
            ) : (
              <span>
                Approving will publish the vendor account and deliver the official{" "}
                <strong className="text-[#0F4C45]">CLOCHE</strong> approval message.
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {currentStatus !== "active" && (
              <>
                {!showRejectBox && (
                  <button
                    type="button"
                    disabled={!canMakeDecision}
                    onClick={() => setShowRejectBox(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject Registration
                  </button>
                )}

                <button
                  type="button"
                  disabled={!canMakeDecision}
                  onClick={() => triggerDecision("approve")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0C3D38] disabled:opacity-50 shadow-sm cursor-pointer"
                >
                  {submittingAction === "approve" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C8A96A]" />
                  ) : (
                    <Check className="w-3.5 h-3.5 text-[#C8A96A]" />
                  )}
                  Approve &amp; Send Official CLOCHE Notice
                </button>
              </>
            )}

            {currentStatus === "active" && (
              <button
                type="button"
                disabled={!canMakeDecision}
                onClick={() => triggerDecision("suspend")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
              >
                {submittingAction === "suspend" && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Suspend Account
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E6DDD0] bg-white px-4 py-2 text-xs font-semibold text-[#2B2523] hover:border-[#C8A96A] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Image Zoom Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-4xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between text-white text-xs">
              <span className="font-semibold truncate">{lightboxImage.label}</span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-white/25 px-3 py-1 cursor-pointer"
              >
                <X className="w-4 h-4" /> Close
              </button>
            </div>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.label}
              className="max-h-[82vh] max-w-full rounded-2xl object-contain bg-white shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
