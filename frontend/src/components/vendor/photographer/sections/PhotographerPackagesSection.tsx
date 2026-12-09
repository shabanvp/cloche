"use client";

import { useState } from "react";
import { Check, Edit2, Loader2, Package, Plus, Star, Trash2, Upload } from "lucide-react";
import {
  getRegistrationConfigForCategory,
  resolveStep1CategoryKey,
} from "@/lib/vendorRegistrationConfig";
import { ED_BTN_HEADER_GOLD, ED_BTN_PRIMARY, ED_CARD, ED_INPUT, ED_LABEL } from "../editorialTheme";
import type { PhotographerPackageItem } from "../types";
import { formatInr, uploadPhotographerAsset } from "../types";

interface Props {
  packages: PhotographerPackageItem[];
  categorySlug?: string;
  categoryName?: string;
  onRefresh: () => Promise<void>;
  showToast: (msg: string, type?: "success" | "error") => void;
}

export function PhotographerPackagesSection({
  packages,
  categorySlug,
  categoryName,
  onRefresh,
  showToast,
}: Props) {
  const categoryKey = resolveStep1CategoryKey(categorySlug, categoryName);
  const catConfig = getRegistrationConfigForCategory(categoryKey);
  const isPhotoCategory = categoryKey === "photographer";
  const packageFields = catConfig.servicesAndPricing.packageFields || [];
  const [collectionSideFilter, setCollectionSideFilter] = useState<string>("All");
  const visiblePackages =
    categoryKey === "wedding_studio" && collectionSideFilter !== "All"
      ? packages.filter(
          (p) =>
            String(p.details?.collectionSide || "").toLowerCase() ===
            collectionSideFilter.toLowerCase()
        )
      : packages;

  const [editing, setEditing] = useState<PhotographerPackageItem | null>(null);
  const [creating, setCreating] = useState(false);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [priceOnRequest, setPriceOnRequest] = useState(false);
  const [description, setDescription] = useState("");
  const [featuresText, setFeaturesText] = useState("");
  const [photographersCount, setPhotographersCount] = useState("");
  const [coverageDuration, setCoverageDuration] = useState("");
  const [albumDetails, setAlbumDetails] = useState("");
  const [videoDetails, setVideoDetails] = useState("");
  const [packageDetails, setPackageDetails] = useState<Record<string, string | boolean>>({});
  const [imageUrl, setImageUrl] = useState("");
  const [isPopular, setIsPopular] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setName("");
    setPrice("");
    setPriceOnRequest(false);
    setDescription("");
    setFeaturesText(
      isPhotoCategory
        ? "Candid & Traditional Coverage\nOnline Curated Gallery\nEdited High-Resolution Photos"
        : ""
    );
    setPhotographersCount(isPhotoCategory ? "2" : "");
    setCoverageDuration(isPhotoCategory ? "Full Day (Up to 10 Hours)" : "");
    setAlbumDetails(isPhotoCategory ? "40-Sheet Lay-Flat Archival Album" : "");
    setVideoDetails(isPhotoCategory ? "5-Min Highlight Film + Full Ceremony Edit" : "");
    setPackageDetails({});
    setImageUrl("");
    setIsPopular(false);
    setIsActive(true);
  };

  const openEdit = (pkg: PhotographerPackageItem) => {
    setCreating(false);
    setEditing(pkg);
    setName(pkg.name);
    setPrice(pkg.priceOnRequest ? "" : String(pkg.price));
    setPriceOnRequest(pkg.priceOnRequest);
    setDescription(pkg.description);
    setFeaturesText((pkg.features || []).join("\n"));
    setPhotographersCount(pkg.photographersCount != null ? String(pkg.photographersCount) : "");
    setCoverageDuration(pkg.coverageDuration || "");
    setAlbumDetails(pkg.albumDetails || "");
    setVideoDetails(pkg.videoDetails || "");
    const existingDetails: Record<string, string | boolean> = {
      ...(pkg.details || {}),
    };
    if (pkg.coverageDuration && !existingDetails.duration) existingDetails.duration = pkg.coverageDuration;
    if (pkg.photographersCount != null && !existingDetails.teamCount) {
      existingDetails.teamCount = String(pkg.photographersCount);
    }
    if (pkg.albumDetails && !existingDetails.albumSpecs) existingDetails.albumSpecs = pkg.albumDetails;
    if (pkg.videoDetails && !existingDetails.videoAddon) existingDetails.videoAddon = pkg.videoDetails;
    setPackageDetails(existingDetails);
    setImageUrl(pkg.imageUrl || "");
    setIsPopular(pkg.isPopular);
    setIsActive(pkg.isActive);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast("Name / title is required", "error");
      return;
    }
    if (!priceOnRequest && (!price || Number(price) <= 0)) {
      showToast("Enter a valid price or choose Price on Request", "error");
      return;
    }
    setSaving(true);
    try {
      const features = featuresText
        .split(/\r?\n|,/)
        .map((f) => f.trim())
        .filter(Boolean);

      const res = await fetch("/api/vendor/photographer/packages", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...(editing ? { id: editing.id } : {}),
          name: name.trim(),
          priceOnRequest,
          price: priceOnRequest ? 0 : Number(price),
          description: description.trim(),
          features,
          details: packageDetails,
          photographersCount: isPhotoCategory
            ? photographersCount
              ? Number(photographersCount)
              : packageDetails.teamCount
                ? Number(packageDetails.teamCount) || null
                : null
            : null,
          coverageDuration: isPhotoCategory
            ? (coverageDuration || String(packageDetails.duration || "")).trim()
            : String(packageDetails.duration || packageDetails.validity || "").trim(),
          albumDetails: isPhotoCategory
            ? (albumDetails || String(packageDetails.albumSpecs || "")).trim()
            : "",
          videoDetails: isPhotoCategory
            ? (videoDetails || String(packageDetails.videoAddon || packageDetails.filmDuration || "")).trim()
            : "",
          imageUrl: imageUrl.trim(),
          isPopular,
          isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed to save package");
      setCreating(false);
      setEditing(null);
      await onRefresh();
      showToast(
        editing
          ? `${catConfig.servicesAndPricing.isProductCatalog ? "Listing" : "Package"} updated`
          : `${catConfig.servicesAndPricing.isProductCatalog ? "Listing" : "Package"} saved`,
        "success"
      );
    } catch (err: any) {
      showToast(err?.message || "Failed to save", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (pkg: PhotographerPackageItem, patch: Record<string, any>) => {
    try {
      const res = await fetch("/api/vendor/photographer/packages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id: pkg.id, ...patch }),
      });
      if (!res.ok) throw new Error("Update failed");
      await onRefresh();
      showToast("Package updated", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to update package", "error");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/vendor/photographer/packages?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Delete failed");
      await onRefresh();
      showToast("Package deleted", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to delete package", "error");
    }
  };

  const handleUploadImage = async (file: File) => {
    setUploadingImg(true);
    try {
      const uploaded = await uploadPhotographerAsset(file, "package");
      setImageUrl(uploaded.url);
      showToast("Package image uploaded", "success");
    } catch (err: any) {
      showToast(err?.message || "Image upload failed", "error");
    } finally {
      setUploadingImg(false);
    }
  };

  const inputCls = ED_INPUT;
  const labelCls = ED_LABEL;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#FFFFFF]">
            {catConfig.servicesAndPricing.packagesLabel}
          </h2>
          <p className="text-xs font-normal text-[#FFFFFF]/75 mt-0.5">
            {catConfig.servicesAndPricing.packagesHelpText || catConfig.servicesAndPricing.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className={`${ED_BTN_HEADER_GOLD} self-start sm:self-auto px-3 py-1.5 text-[11px] sm:px-4 sm:py-2.5 sm:text-xs`}
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          {catConfig.servicesAndPricing.isProductCatalog ? "Add Listing" : "Create Package"}
        </button>
      </div>

      {(creating || editing) && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-[#C49A45]/45 bg-[#FFFFFF] p-3.5 sm:p-6 space-y-3 sm:space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-medium text-[#0F4C45]">
              {editing
                ? `Edit: ${editing.name}`
                : `New ${catConfig.displayName} ${catConfig.servicesAndPricing.isProductCatalog ? "Item" : "Package"}`}
            </h3>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
              className="text-xs text-[#0F4C45]/60 hover:text-[#0F4C45] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>
                {catConfig.servicesAndPricing.isProductCatalog ? "Item / Suite Name *" : "Package Name *"}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  catConfig.servicesAndPricing.isProductCatalog
                    ? "e.g., Signature Bridal Kanjeevaram / Polki Set"
                    : "e.g., Signature Wedding Package"
                }
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Price (₹)</label>
              <input
                type="number"
                min={0}
                disabled={priceOnRequest}
                value={priceOnRequest ? "" : price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={priceOnRequest ? "Price on Request enabled" : "e.g., 85000"}
                className={`${inputCls} disabled:bg-[#FFFFFF]`}
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F4C45] cursor-pointer">
                <input
                  type="checkbox"
                  checked={priceOnRequest}
                  onChange={(e) => setPriceOnRequest(e.target.checked)}
                  className="accent-[#0F4C45]"
                />
                Show as “Price on Request”
              </label>
            </div>
          </div>

          {packageFields.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              {packageFields.map((pf) => {
                const rawVal = packageDetails[pf.id];
                if (pf.type === "boolean") {
                  return (
                    <label
                      key={pf.id}
                      className="flex items-center justify-between rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-3.5 py-2.5 text-xs font-medium text-[#0F4C45] cursor-pointer"
                    >
                      <span>{pf.label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(rawVal)}
                        onChange={(e) =>
                          setPackageDetails((prev) => ({ ...prev, [pf.id]: e.target.checked }))
                        }
                        className="accent-[#0F4C45]"
                      />
                    </label>
                  );
                }
                if (pf.type === "select") {
                  return (
                    <div key={pf.id}>
                      <label className={labelCls}>
                        {pf.label}
                      </label>
                      <select
                        value={String(rawVal ?? "")}
                        onChange={(e) =>
                          setPackageDetails((prev) => ({ ...prev, [pf.id]: e.target.value }))
                        }
                        className={inputCls}
                      >
                        <option value="">Select {pf.label}</option>
                        {(pf.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }
                return (
                  <div key={pf.id}>
                    <label className={labelCls}>
                      {pf.label}
                    </label>
                    <input
                      type={pf.type === "number" ? "number" : "text"}
                      value={String(rawVal ?? "")}
                      onChange={(e) =>
                        setPackageDetails((prev) => ({ ...prev, [pf.id]: e.target.value }))
                      }
                      placeholder={pf.placeholder}
                      className={inputCls}
                    />
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Package Description</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>
                Services Included (one per line)
              </label>
              <textarea
                rows={4}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-3">
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#0F4C45] hover:border-[#C49A45]">
                {uploadingImg ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C49A45]" />
                ) : (
                  <Upload className="w-3.5 h-3.5 text-[#C49A45]" />
                )}
                Optional Package Cover
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadImage(f);
                  }}
                />
              </label>
              {imageUrl && (
                <img src={imageUrl} alt="Package" className="h-10 w-10 rounded-lg object-cover border border-[#C49A45]/35" />
              )}
            </div>

            <div className="flex items-center gap-5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F4C45]">
                <input
                  type="checkbox"
                  checked={isPopular}
                  onChange={(e) => setIsPopular(e.target.checked)}
                  className="accent-[#C49A45]"
                />
                Featured Package
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F4C45]">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-[#0F4C45]"
                />
                Active
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className={ED_BTN_PRIMARY}
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editing ? "Update Package" : "Save Package"}
            </button>
          </div>
        </form>
      )}

      {categoryKey === "wedding_studio" && packages.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {["All", "Bridal Collection", "Groom Collection", "Couple Ensemble"].map((side) => (
            <button
              key={side}
              type="button"
              onClick={() => setCollectionSideFilter(side)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                collectionSideFilter === side
                  ? "bg-[#0F4C45] text-[#FFFFFF] border-[#0F4C45]"
                  : "bg-[#FFFFFF] text-[#0F4C45]/75 border-[#0F4C45]/15 hover:border-[#C49A45]"
              }`}
            >
              {side}
            </button>
          ))}
        </div>
      )}

      {visiblePackages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#C49A45]/40 bg-[#FFFFFF] p-10 text-center">
          <Package className="w-7 h-7 mx-auto text-[#C49A45] mb-2" strokeWidth={1.5} />
          <p className="text-sm font-medium text-[#0F4C45]">
            No {catConfig.displayName.toLowerCase()}{" "}
            {catConfig.servicesAndPricing.isProductCatalog ? "listings" : "packages"} created yet
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visiblePackages.map((pkg) => (
            <div
              key={pkg.id}
              className={`${ED_CARD} p-6 flex flex-col justify-between gap-4 ${
                pkg.isPopular ? "border-[#C49A45]/60 border-t-2 border-t-[#C49A45]" : "hover:border-[#C49A45]/45"
              } ${!pkg.isActive ? "opacity-65" : ""}`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-serif text-lg font-medium text-[#0F4C45]">{pkg.name}</h3>
                      {pkg.details?.collectionSide && (
                        <span className="inline-flex items-center rounded-full bg-[#FFFFFF] border border-[#C49A45]/50 px-2.5 py-0.5 text-[10px] font-medium text-[#0F4C45]">
                          {String(pkg.details.collectionSide)}
                        </span>
                      )}
                      {pkg.isPopular && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#C49A45]/[0.12] border border-[#C49A45]/35 px-2.5 py-0.5 text-[10px] font-medium text-[#0F4C45]">
                          <Star className="w-2.5 h-2.5 fill-[#C49A45] text-[#C49A45]" /> Featured
                        </span>
                      )}
                      {!pkg.isActive && (
                        <span className="rounded-full border border-[#0F4C45]/15 bg-[#FFFFFF] px-2.5 py-0.5 text-[10px] font-normal text-[#0F4C45]/60">
                          Inactive
                        </span>
                      )}
                    </div>
                    <p className="font-serif text-2xl font-normal text-[#0F4C45] mt-1">
                      {pkg.priceOnRequest ? "Price on Request" : formatInr(pkg.price)}
                    </p>
                  </div>
                  {pkg.imageUrl && (
                    <img
                      src={pkg.imageUrl}
                      alt={pkg.name}
                      className="w-16 h-16 rounded-xl object-cover border border-[#C49A45]/30 shrink-0"
                    />
                  )}
                </div>

                {pkg.description && <p className="text-xs font-normal text-[#0F4C45]/70">{pkg.description}</p>}

                <div className="flex flex-wrap gap-2 text-[11px] text-[#0F4C45]/75">
                  {pkg.photographersCount != null && (
                    <span className="rounded-lg bg-[#FFFFFF] px-2.5 py-1 border border-[#0F4C45]/12">
                      {pkg.photographersCount} Photographers
                    </span>
                  )}
                  {pkg.coverageDuration && (
                    <span className="rounded-lg bg-[#FFFFFF] px-2.5 py-1 border border-[#0F4C45]/12">
                      {pkg.coverageDuration}
                    </span>
                  )}
                  {pkg.albumDetails && (
                    <span className="rounded-lg bg-[#FFFFFF] px-2.5 py-1 border border-[#0F4C45]/12">
                      {pkg.albumDetails}
                    </span>
                  )}
                  {pkg.videoDetails && (
                    <span className="rounded-lg bg-[#FFFFFF] px-2.5 py-1 border border-[#0F4C45]/12">
                      {pkg.videoDetails}
                    </span>
                  )}
                </div>

                {pkg.features.length > 0 && (
                  <ul className="space-y-1.5 pt-1">
                    {pkg.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-[#0F4C45]/85">
                        <Check className="w-3.5 h-3.5 text-[#C49A45] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#0F4C45]/10">
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => handleQuickPatch(pkg, { isPopular: !pkg.isPopular })}
                    className="font-medium text-[#0F4C45] hover:text-[#C49A45] transition-colors cursor-pointer"
                  >
                    {pkg.isPopular ? "Unfeature" : "Mark Featured"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickPatch(pkg, { isActive: !pkg.isActive })}
                    className="font-medium text-[#0F4C45] hover:text-[#C49A45] transition-colors cursor-pointer"
                  >
                    {pkg.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(pkg)}
                    className="p-1.5 rounded-lg border border-[#0F4C45]/15 text-[#0F4C45]/70 hover:border-[#C49A45] hover:text-[#0F4C45] cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(pkg.id)}
                    className="p-1.5 rounded-lg border border-[#0F4C45]/15 text-[#0F4C45]/60 hover:border-[#C49A45] hover:text-[#0F4C45] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

