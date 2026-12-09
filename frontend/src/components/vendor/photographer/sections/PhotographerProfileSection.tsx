"use client";

import { useState } from "react";
import { ArrowUpRight, CheckCircle2, Loader2, Save, Upload } from "lucide-react";
import {
  getVendorPortalCategoryMeta,
  getVendorStorefrontPreviewHref,
} from "@/lib/vendorPortalMeta";
import {
  getRegistrationConfigForCategory,
  resolveStep1CategoryKey,
} from "@/lib/vendorRegistrationConfig";
import { ED_BTN_HEADER_GOLD, ED_BTN_HEADER_OUTLINE, ED_BTN_PRIMARY, ED_CARD, ED_INPUT, ED_LABEL } from "../editorialTheme";
import type { PhotographerProfileData } from "../types";
import { uploadPhotographerAsset } from "../types";

interface Props {
  profile: PhotographerProfileData | null;
  onRefresh: () => Promise<void>;
  onProfileSaved?: (updated: PhotographerProfileData) => void;
  showToast: (msg: string, type?: "success" | "error") => void;
}

export function PhotographerProfileSection({ profile, onRefresh, onProfileSaved, showToast }: Props) {
  const categoryKey =
    profile?.categoryKey ||
    resolveStep1CategoryKey(profile?.categorySlug, profile?.categoryName);
  const catConfig = getRegistrationConfigForCategory(categoryKey);

  const [form, setForm] = useState({
    businessName: profile?.businessName || "",
    ownerName: profile?.ownerName || "",
    tagline: profile?.tagline || "",
    intro: profile?.intro || "",
    about: profile?.about || "",
    experienceYears: profile?.experienceYears != null ? String(profile.experienceYears) : "",
    startingPrice: profile?.startingPrice != null ? String(profile.startingPrice) : "",
    pricingNotes: profile?.pricingNotes || "",
    city: profile?.city || "",
    state: profile?.state || "",
    pincode: profile?.pincode || "",
    addressLine1: profile?.addressLine1 || "",
    areasServed: (profile?.areasServed || []).join(", "),
    phone: profile?.phone || "",
    whatsapp: profile?.whatsapp || "",
    email: profile?.email || "",
    instagram: profile?.instagram || "",
    website: profile?.website || "",
    youtube: profile?.youtube || "",
    facebook: profile?.facebook || "",
    candidPhotography: profile?.candidPhotography ?? true,
    cinematicVideo: profile?.cinematicVideo ?? true,
    droneCoverage: profile?.droneCoverage ?? false,
    deliveryDays: String(profile?.deliveryDays ?? 30),
    albumPages: profile?.albumPages != null ? String(profile.albumPages) : "",
    styles: (profile?.styles || []).join(", "),
    equipment: (profile?.equipment || []).join(", "),
    specializations: profile?.specializations || [],
    customAttributes: (profile?.customAttributes || {}) as Record<string, any>,
    logoMediaId: profile?.logoMediaId || null,
    logoUrl: profile?.logoUrl || "",
    coverMediaId: profile?.coverMediaId || null,
    coverUrl: profile?.coverUrl || "",
  });

  const updateCustomAttr = (key: string, value: any) => {
    setForm((prev) => {
      const next = {
        ...prev,
        customAttributes: {
          ...(prev.customAttributes || {}),
          [key]: value,
        },
      };
      if (key === "mediaServiceScope") {
        const s = String(value || "").toLowerCase();
        next.cinematicVideo = s.includes("video") || s.includes("both");
        next.candidPhotography = s !== "videography";
      }
      return next;
    });
  };

  const toggleCapabilityOption = (targetKey: string, option: string) => {
    setForm((prev) => {
      if (targetKey === "specialties") {
        const cur = prev.specializations || [];
        const exists = cur.includes(option);
        return {
          ...prev,
          specializations: exists ? cur.filter((x) => x !== option) : [...cur, option],
        };
      }
      const attrs = prev.customAttributes || {};
      const cur = Array.isArray(attrs[targetKey]) ? attrs[targetKey] : [];
      const exists = cur.includes(option);
      return {
        ...prev,
        customAttributes: {
          ...attrs,
          [targetKey]: exists ? cur.filter((x: string) => x !== option) : [...cur, option],
        },
      };
    });
  };

  const [saving, setSaving] = useState(false);
  const [uploadingKind, setUploadingKind] = useState<"logo" | "cover" | null>(null);

  const handleUpload = async (file: File, kind: "logo" | "cover") => {
    setUploadingKind(kind);
    try {
      const uploaded = await uploadPhotographerAsset(file, kind);
      setForm((prev) =>
        kind === "logo"
          ? { ...prev, logoMediaId: uploaded.mediaId, logoUrl: uploaded.url }
          : { ...prev, coverMediaId: uploaded.mediaId, coverUrl: uploaded.url }
      );
      showToast(`${kind === "logo" ? "Studio logo" : "Cover photo"} uploaded`, "success");
    } catch (err: any) {
      showToast(err?.message || "Image upload failed", "error");
    } finally {
      setUploadingKind(null);
    }
  };

  const handleSave = async (publicationStatus?: "draft" | "published") => {
    setSaving(true);
    try {
      const res = await fetch("/api/vendor/photographer/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...form,
          publicationStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed to save profile");

      const updatedProfile: PhotographerProfileData | undefined = json?.data?.profile;
      if (updatedProfile) {
        onProfileSaved?.(updatedProfile);
        setForm((prev) => ({
          ...prev,
          businessName: updatedProfile.businessName || prev.businessName,
          ownerName: updatedProfile.ownerName || prev.ownerName,
          tagline: updatedProfile.tagline ?? prev.tagline,
          intro: updatedProfile.intro ?? prev.intro,
          about: updatedProfile.about ?? prev.about,
          logoMediaId: updatedProfile.logoMediaId ?? prev.logoMediaId,
          logoUrl: updatedProfile.logoUrl || prev.logoUrl,
          coverMediaId: updatedProfile.coverMediaId ?? prev.coverMediaId,
          coverUrl: updatedProfile.coverUrl || prev.coverUrl,
        }));
      } else {
        await onRefresh();
      }

      showToast(
        publicationStatus === "published"
          ? `${portalMeta.categoryLabel} profile published live!`
          : `${portalMeta.categoryLabel} profile saved successfully`,
        "success"
      );
    } catch (err: any) {
      showToast(err?.message || "Failed to save business profile", "error");
    } finally {
      setSaving(false);
    }
  };

  const inputCls = ED_INPUT;
  const labelCls = ED_LABEL;

  const isPublished = profile?.publicationStatus === "published";
  const portalMeta = getVendorPortalCategoryMeta(
    profile?.categorySlug,
    profile?.categoryName
  );
  const previewHref = getVendorStorefrontPreviewHref(
    portalMeta.categorySlug,
    profile?.slug || profile?.vendorId || ""
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#FFFFFF]">Business Profile</h2>
          <p className="text-xs font-normal text-[#FFFFFF]/75 mt-0.5">
            Information saved here powers your public Cloche {portalMeta.categoryLabel} storefront
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {previewHref && (
            <a
              href={previewHref}
              target="_blank"
              rel="noreferrer"
              className={ED_BTN_HEADER_OUTLINE}
            >
              Preview Public Profile
              <ArrowUpRight className="w-3.5 h-3.5 text-[#C49A45]" />
            </a>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave()}
            className={ED_BTN_HEADER_GOLD}
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0F4C45]" />
            ) : (
              <Save className="w-3.5 h-3.5 text-[#0F4C45]" />
            )}
            {saving ? "Saving..." : "Save Changes"}
          </button>

          {!isPublished && (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave("published")}
              className={ED_BTN_HEADER_OUTLINE}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#C49A45]" />
              Publish Profile
            </button>
          )}
        </div>
      </div>

      {/* Logo & Cover Upload */}
      <div className={`${ED_CARD} p-3.5 sm:p-6 space-y-3.5 sm:space-y-5`}>
        <h3 className="font-serif text-lg font-medium text-[#0F4C45]">Brand Visuals</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          <div>
            <label className={labelCls}>Studio Logo / Avatar</label>
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-2xl border border-[#C49A45]/35 bg-[#FFFFFF] overflow-hidden flex items-center justify-center shrink-0">
                {form.logoUrl ? (
                  <img src={form.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <span className="font-serif text-xl text-[#C49A45]">
                    {(form.businessName || "P").charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#0F4C45] hover:border-[#C49A45] transition-colors">
                {uploadingKind === "logo" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C49A45]" />
                ) : (
                  <Upload className="w-3.5 h-3.5 text-[#C49A45]" />
                )}
                Upload Logo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload(f, "logo");
                  }}
                />
              </label>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className={labelCls}>Hero Cover Image</label>
            <div className="relative h-36 rounded-2xl border border-[#C49A45]/35 bg-[#FFFFFF] overflow-hidden flex items-center justify-center">
              {form.coverUrl ? (
                <img src={form.coverUrl} alt="Cover" className="w-full h-full object-cover" />
              ) : (
                <p className="text-xs text-[#0F4C45]/55">Recommended wide landscape shot (JPG/PNG/WebP)</p>
              )}
              <label className="cursor-pointer absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-xl bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#0F4C45] border border-[#C49A45]/45 hover:border-[#C49A45] transition-colors">
                {uploadingKind === "cover" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C49A45]" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                Change Cover
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload(f, "cover");
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Identity & Bio */}
      <div className="rounded-2xl border border-[#C49A45]/25 bg-white p-6 space-y-4">
        <h3 className="font-serif text-lg font-medium text-[#0F4C45]">Business Identity & Story</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Business Name *</label>
            <input
              type="text"
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Owner / Primary Contact Name</label>
            <input
              type="text"
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Short Tagline</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              placeholder={`e.g., Signature ${portalMeta.categoryLabel} Experiences`}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Experience (Years)</label>
              <input
                type="number"
                min={0}
                value={form.experienceYears}
                onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Starting Price (₹)</label>
              <input
                type="number"
                min={0}
                value={form.startingPrice}
                onChange={(e) => setForm({ ...form, startingPrice: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        </div>

        <div>
          <label className={labelCls}>Short Intro Highlight</label>
          <input
            type="text"
            value={form.intro}
            onChange={(e) => setForm({ ...form, intro: e.target.value })}
            placeholder="A crisp 1-line intro highlighting your shooting philosophy..."
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>About Your Studio & Style</label>
          <textarea
            rows={4}
            value={form.about}
            onChange={(e) => setForm({ ...form, about: e.target.value })}
            placeholder="Tell couples about your team, wedding storytelling approach, lighting aesthetics, and destination travel experience..."
            className={inputCls}
          />
        </div>
      </div>

      {/* Location & Contact */}
      <div className="rounded-2xl border border-[#C49A45]/25 bg-white p-6 space-y-4">
        <h3 className="font-serif text-lg font-medium text-[#0F4C45]">Location, Service Areas & Contact</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>City</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>State</label>
            <input
              type="text"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Pincode</label>
            <input
              type="text"
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Studio Address</label>
            <input
              type="text"
              value={form.addressLine1}
              onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Areas Served (comma separated)</label>
            <input
              type="text"
              value={form.areasServed}
              onChange={(e) => setForm({ ...form, areasServed: e.target.value })}
              placeholder="Kochi, Trivandrum, Bangalore, Destination Weddings"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Phone Number</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>WhatsApp Number</label>
            <input
              type="text"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Business Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Instagram URL / Handle</label>
            <input
              type="text"
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              placeholder="https://instagram.com/yourstudio"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Website URL</label>
            <input
              type="text"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              placeholder="https://yourstudio.in"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>YouTube Channel</label>
            <input
              type="text"
              value={form.youtube}
              onChange={(e) => setForm({ ...form, youtube: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Facebook Page</label>
            <input
              type="text"
              value={form.facebook}
              onChange={(e) => setForm({ ...form, facebook: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* Category-Specific Business Attributes (Dynamic from Registration Schema) */}
      <div className={`${ED_CARD} p-3.5 sm:p-6 space-y-4 sm:space-y-6`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-medium text-[#0F4C45]">
              {catConfig.displayName} Specific Details &amp; Capabilities
            </h3>
            <p className="text-xs font-normal text-[#0F4C45]/65 mt-0.5">
              Fields collected during registration — edits synchronize directly to your live storefront
            </p>
          </div>
          <span className="inline-flex rounded-full border border-[#C49A45]/35 bg-[#FFFFFF] px-3 py-1 text-[11px] font-medium text-[#0F4C45]">
            {catConfig.displayName}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>
              {catConfig.businessDetails.leadPersonLabel || "Owner / Primary Lead"}
            </label>
            <input
              type="text"
              value={String(form.customAttributes?.leadPersonName ?? form.ownerName ?? "")}
              onChange={(e) => updateCustomAttr("leadPersonName", e.target.value)}
              placeholder={
                catConfig.businessDetails.leadPersonPlaceholder ||
                `Primary ${catConfig.businessDetails.leadPersonLabel || "Lead"}`
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Pricing Notes &amp; Policy Summary</label>
            <input
              type="text"
              value={form.pricingNotes}
              onChange={(e) => setForm({ ...form, pricingNotes: e.target.value })}
              placeholder={catConfig.servicesAndPricing.pricingNotesPlaceholder}
              className={inputCls}
            />
          </div>
        </div>

        {catConfig.businessDetails.detailSections
          .filter((section) => {
            if (categoryKey === "photographer" && section.id === "videography-details") {
              const scope = String(form.customAttributes?.mediaServiceScope || "");
              return scope !== "Photography";
            }
            return true;
          })
          .map((section) => (
          <div key={section.id || section.title} className="space-y-3 pt-4 border-t border-[#0F4C45]/10">
            <div>
              <h4 className="text-sm font-medium text-[#0F4C45]">{section.title}</h4>
              {section.subtitle && (
                <p className="text-xs font-normal text-[#0F4C45]/60">{section.subtitle}</p>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {section.fields.map((field) => {
                const val = form.customAttributes?.[field.id];
                if (field.type === "select") {
                  return (
                    <div key={field.id}>
                      <label className={labelCls}>{field.label}</label>
                      <select
                        value={String(val ?? "")}
                        onChange={(e) => updateCustomAttr(field.id, e.target.value)}
                        className={inputCls}
                      >
                        <option value="">Select {field.label}</option>
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }
                if (field.type === "textarea") {
                  return (
                    <div key={field.id} className="md:col-span-2">
                      <label className={labelCls}>{field.label}</label>
                      <textarea
                        rows={2}
                        value={String(val ?? "")}
                        onChange={(e) => updateCustomAttr(field.id, e.target.value)}
                        placeholder={field.placeholder}
                        className={inputCls}
                      />
                    </div>
                  );
                }
                return (
                  <div key={field.id}>
                    <label className={labelCls}>{field.label}</label>
                    <input
                      type={field.type === "number" ? "number" : "text"}
                      value={String(val ?? "")}
                      onChange={(e) => updateCustomAttr(field.id, e.target.value)}
                      placeholder={field.placeholder}
                      className={inputCls}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {(catConfig.servicesAndPricing.rateGuideFields || []).length > 0 && (
          <div className="space-y-3 pt-4 border-t border-[#0F4C45]/10">
            <h4 className="text-sm font-medium text-[#0F4C45]">
              {catConfig.displayName} Rate Guide &amp; Estimates
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(catConfig.servicesAndPricing.rateGuideFields || []).map((rf) => (
                <div key={rf.id}>
                  <label className={labelCls}>{rf.label}</label>
                  {rf.type === "select" ? (
                    <select
                      value={String(form.customAttributes?.[rf.id] ?? "")}
                      onChange={(e) => updateCustomAttr(rf.id, e.target.value)}
                      className={inputCls}
                    >
                      <option value="">Select {rf.label}</option>
                      {(rf.options || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={rf.type === "number" ? "number" : "text"}
                      value={String(form.customAttributes?.[rf.id] ?? "")}
                      onChange={(e) => updateCustomAttr(rf.id, e.target.value)}
                      placeholder={rf.placeholder}
                      className={inputCls}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {catConfig.businessDetails.capabilityGroups
          .filter((group) => {
            if (categoryKey === "photographer" && group.id === "videographyOfferings") {
              const scope = String(form.customAttributes?.mediaServiceScope || "");
              return scope !== "Photography";
            }
            return true;
          })
          .map((group) => {
          const activeList: string[] =
            group.id === "specialties"
              ? form.specializations
              : Array.isArray(form.customAttributes?.[group.id])
                ? form.customAttributes[group.id]
                : [];

          return (
            <div key={group.id || group.title} className="space-y-2.5 pt-4 border-t border-[#0F4C45]/10">
              <h4 className="text-sm font-medium text-[#0F4C45]">{group.title}</h4>
              <div className="flex flex-wrap gap-2">
                {group.options.map((opt) => {
                  const selected = activeList.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleCapabilityOption(group.id, opt)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                        selected
                          ? "bg-[#0F4C45] text-[#FFFFFF] border-[#0F4C45]"
                          : "bg-[#FFFFFF] text-[#0F4C45]/80 border-[#0F4C45]/15 hover:border-[#C49A45]"
                      }`}
                    >
                      {selected ? `✓ ${opt}` : opt}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Photography Capabilities */}
      {portalMeta.isPhotographyCategory && (
        <div className={`${ED_CARD} p-3.5 sm:p-6 space-y-3 sm:space-y-4`}>
          <h3 className="font-serif text-lg font-medium text-[#0F4C45]">
            Photography Specializations &amp; Delivery
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { key: "candidPhotography", label: "Candid Photography" },
              { key: "cinematicVideo", label: "Cinematic Wedding Films" },
              { key: "droneCoverage", label: "Aerial Drone Coverage" },
            ].map((cap) => (
              <label
                key={cap.key}
                className="flex items-center justify-between rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-4 py-3 cursor-pointer"
              >
                <span className="text-sm font-medium text-[#0F4C45]">{cap.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean((form as any)[cap.key])}
                  onChange={(e) => setForm({ ...form, [cap.key]: e.target.checked })}
                  className="h-4 w-4 accent-[#0F4C45]"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Photo & Film Delivery Time (Days)</label>
              <input
                type="number"
                min={1}
                value={form.deliveryDays}
                onChange={(e) => setForm({ ...form, deliveryDays: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Signature Album Sheets / Pages</label>
              <input
                type="number"
                min={0}
                value={form.albumPages}
                onChange={(e) => setForm({ ...form, albumPages: e.target.value })}
                placeholder="e.g., 40"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Photography Styles (comma separated)</label>
              <input
                type="text"
                value={form.styles}
                onChange={(e) => setForm({ ...form, styles: e.target.value })}
                placeholder="Editorial, Documentary, Fine Art, Traditional"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Primary Camera & Drone Gear</label>
              <input
                type="text"
                value={form.equipment}
                onChange={(e) => setForm({ ...form, equipment: e.target.value })}
                placeholder="Sony A7 IV, Canon R5, DJI Mavic 3 Pro"
                className={inputCls}
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={() => handleSave()}
          className={`${ED_BTN_PRIMARY} px-4 py-2 text-xs sm:px-6 sm:py-3 sm:text-sm`}
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}

