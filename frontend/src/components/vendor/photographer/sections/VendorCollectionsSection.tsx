"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Edit2,
  Image as ImageIcon,
  Loader2,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  getStudioCollectionConfig,
  type OutfitCollectionCategory,
} from "@/lib/studioCollections";
import {
  formatInr,
  uploadPhotographerAsset,
  type StudioCollectionItem,
} from "../types";

interface Props {
  collections: StudioCollectionItem[];
  categorySlug?: string;
  categoryName?: string;
  onRefresh: () => Promise<void>;
  showToast: (msg: string, type?: "success" | "error") => void;
}

export function VendorCollectionsSection({
  collections,
  categorySlug,
  categoryName,
  onRefresh,
  showToast,
}: Props) {
  const config = useMemo(
    () => getStudioCollectionConfig(categorySlug, categoryName),
    [categorySlug, categoryName]
  );

  const isJewellery = config.studioType === "jewellery";
  const singularNoun = isJewellery ? "Jewellery Collection" : "Outfit";
  const pluralNoun = isJewellery ? "jewellery collections" : "outfits";

  const [categoryFilter, setCategoryFilter] = useState<"all" | "Bridal" | "Groom">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "available" | "rented">("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StudioCollectionItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [outfitCategory, setOutfitCategory] = useState<OutfitCollectionCategory>(
    config.defaultCategory
  );
  const [images, setImages] = useState<string[]>([]);
  const [isAvailable, setIsAvailable] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    return collections.filter((item) => {
      if (config.allowBoth && categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (statusFilter === "available" && !item.isAvailable) return false;
      if (statusFilter === "rented" && item.isAvailable) return false;
      return true;
    });
  }, [collections, config.allowBoth, categoryFilter, statusFilter]);

  const counts = useMemo(() => {
    const availableCount = collections.filter((c) => c.isAvailable).length;
    const rentedCount = collections.filter((c) => !c.isAvailable).length;
    const bridalCount = collections.filter((c) => c.category === "Bridal").length;
    const groomCount = collections.filter((c) => c.category === "Groom").length;
    return { availableCount, rentedCount, bridalCount, groomCount };
  }, [collections]);

  const openCreate = (presetCat?: OutfitCollectionCategory) => {
    setEditing(null);
    setName("");
    setDescription("");
    setPrice("");
    setOutfitCategory(presetCat || config.defaultCategory);
    setImages([]);
    setIsAvailable(true);
    setFormOpen(true);
  };

  const openEdit = (item: StudioCollectionItem) => {
    setEditing(item);
    setName(item.name || item.title);
    setDescription(item.description || "");
    setPrice(item.price != null && item.price > 0 ? String(item.price) : "");
    setOutfitCategory(
      config.allowBoth || config.allowedCategories.length > 1
        ? item.category || config.defaultCategory
        : config.defaultCategory
    );
    setImages(item.images?.length ? item.images : item.imageUrl ? [item.imageUrl] : []);
    setIsAvailable(item.isAvailable);
    setFormOpen(true);
  };

  const handlePhotoUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadingPhoto(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(fileList)) {
        const uploaded = await uploadPhotographerAsset(file, "gallery");
        if (uploaded?.url) uploadedUrls.push(uploaded.url);
      }
      if (uploadedUrls.length > 0) {
        setImages((prev) => Array.from(new Set([...prev, ...uploadedUrls])));
        showToast(
          uploadedUrls.length === 1
            ? `${singularNoun} photo uploaded`
            : `${uploadedUrls.length} ${singularNoun.toLowerCase()} photos uploaded`,
          "success"
        );
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to upload outfit photo", "error");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleReplacePrimaryPhoto = async (index: number, file?: File | null) => {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const uploaded = await uploadPhotographerAsset(file, "gallery");
      if (uploaded?.url) {
        setImages((prev) => {
          const next = [...prev];
          next[index] = uploaded.url;
          return Array.from(new Set(next.filter(Boolean)));
        });
        showToast(`${singularNoun} photograph replaced`, "success");
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to replace photo", "error");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemoveImage = (url: string) => {
    setImages((prev) => prev.filter((item) => item !== url));
  };

  const handleSetPrimary = (index: number) => {
    setImages((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      const picked = prev[index];
      return [picked, ...prev.filter((_, i) => i !== index)];
    });
  };

  const handleSaveOutfit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast(`${singularNoun} name is required.`, "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/vendor/photographer/collections", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...(editing ? { id: editing.id } : {}),
          name: name.trim(),
          description: description.trim(),
          category:
            config.allowBoth || config.allowedCategories.length > 1
              ? outfitCategory
              : config.defaultCategory,
          price: price.trim() === "" ? null : Number(price),
          imageUrl: images[0] || "",
          images,
          isAvailable,
          availabilityStatus: isAvailable ? "Available" : "Currently Rented Out",
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error || `Failed to save ${singularNoun.toLowerCase()}.`);
      }
      setFormOpen(false);
      setEditing(null);
      await onRefresh();
      showToast(
        editing
          ? `${singularNoun} updated in your collection`
          : `New ${singularNoun.toLowerCase()} added to your collection`,
        "success"
      );
    } catch (err: any) {
      showToast(err?.message || "Failed to save outfit.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (item: StudioCollectionItem) => {
    const nextAvailable = !item.isAvailable;
    setTogglingId(item.id);
    try {
      const res = await fetch("/api/vendor/photographer/collections", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: item.id,
          isAvailable: nextAvailable,
          availabilityStatus: nextAvailable ? "Available" : "Currently Rented Out",
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error || "Failed to update availability status.");
      }
      await onRefresh();
      showToast(
        nextAvailable
          ? `"${item.name}" marked as Available`
          : `"${item.name}" marked as Currently Rented Out`,
        "success"
      );
    } catch (err: any) {
      showToast(err?.message || "Status update failed.", "error");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(
        `/api/vendor/photographer/collections?id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Delete failed.");
      setConfirmDeleteId(null);
      await onRefresh();
      showToast("Outfit removed from collection", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to delete outfit.", "error");
    }
  };

  if (!config.eligible) return null;

  const inputCls =
    "w-full rounded-xl border border-[#E5E7EB] bg-[#FFFFFF]/50 px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:border-[#0F4C45] focus:bg-white transition-colors";
  const labelCls = "block text-xs font-medium text-[#4B5563] mb-1.5";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#0F4C45]">
            {config.sectionTitle}
          </h2>
          <p className="text-xs text-[#6B7280] mt-0.5">{config.sectionSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {config.allowBoth ? (
            <>
              <button
                type="button"
                onClick={() => openCreate("Bridal")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3B2D] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Bridal Outfit
              </button>
              <button
                type="button"
                onClick={() => openCreate("Groom")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F4C45] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F4C45] hover:bg-[#0F4C45]/5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Groom Outfit
              </button>
            </>
          ) : (
              <button
                type="button"
                data-testid="add-collection-item-btn"
                onClick={() => openCreate(config.defaultCategory)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3B2D] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {isJewellery ? "Add Jewellery Collection" : `Add ${config.defaultCategory} Outfit`}
              </button>
          )}
        </div>
      </div>

      {/* Summary Bar & Filters */}
      <div className="rounded-2xl border-2 border-[#C8A96A]/65 bg-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {config.allowBoth && (
            <div className="flex items-center gap-1.5 pr-3 border-r border-[#E5E7EB]">
              {(
                [
                  { id: "all", label: `All (${collections.length})` },
                  { id: "Bridal", label: `Bridal (${counts.bridalCount})` },
                  { id: "Groom", label: `Groom (${counts.groomCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-full font-medium transition-colors cursor-pointer ${
                    categoryFilter === tab.id
                      ? "bg-[#0F4C45] text-white"
                      : "bg-[#FFFFFF] text-[#4B5563] hover:text-[#111827]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {(
              [
                { id: "all", label: `All Status (${collections.length})` },
                { id: "available", label: `Available (${counts.availableCount})` },
                { id: "rented", label: `Currently Rented Out (${counts.rentedCount})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-full font-medium transition-colors cursor-pointer ${
                  statusFilter === f.id
                    ? "bg-[#111827] text-white"
                    : "bg-[#FFFFFF] text-[#4B5563] hover:text-[#111827]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <span className="text-[11px] font-medium text-[#6B7280]">
          Rented-out outfits remain listed and can be switched back to Available anytime.
        </span>
      </div>

      {/* Add / Edit Outfit Modal */}
      {formOpen && (
        <div
          onClick={() => !saving && setFormOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border-2 border-[#C8A96A]/65 bg-white shadow-2xl overflow-hidden my-6"
          >
            <div className="bg-[#FFFFFF] border-b border-[#E5E7EB] px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#0F4C45]">
                  {editing
                    ? `Edit ${singularNoun}`
                    : isJewellery
                      ? "Add Jewellery Collection"
                      : "Add Outfit to Collection"}
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  {config.allowBoth
                    ? "Choose Bridal or Groom collection, upload photographs, and set rental availability."
                    : isJewellery
                      ? "Add jewellery details, upload photographs, and set rental availability."
                      : `${config.defaultCategory} collection item visible on your Cloche storefront.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOutfit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>
                    {isJewellery ? "Collection / Jewellery Name *" : "Outfit Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={
                      isJewellery
                        ? "e.g. Heritage Temple Bridal Necklace Set"
                        : outfitCategory === "Groom"
                          ? "e.g. Royal Ivory Velvet Sherwani"
                          : "e.g. Crimson Zardozi Bridal Lehenga"
                    }
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Collection Type</label>
                  {config.allowBoth || config.allowedCategories.length > 1 ? (
                    <select
                      value={outfitCategory}
                      onChange={(e) =>
                        setOutfitCategory(e.target.value as OutfitCollectionCategory)
                      }
                      className={inputCls}
                    >
                      {config.allowedCategories.map((catOpt) => (
                        <option key={catOpt} value={catOpt}>
                          {config.allowBoth ? `${catOpt} Outfit Collection` : catOpt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-medium text-[#0F4C45]">
                      {config.defaultCategory} Collection
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Rental Price (₹, Optional)</label>
                  <input
                    type="number"
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Leave blank if price on inquiry"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Rental Availability Status</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAvailable(true)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        isAvailable
                          ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                          : "bg-white border-[#E5E7EB] text-[#4B5563]"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Available
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAvailable(false)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        !isAvailable
                          ? "bg-amber-50 border-amber-500 text-amber-900"
                          : "bg-white border-[#E5E7EB] text-[#4B5563]"
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Currently Rented Out
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className={labelCls}>Description</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                      isJewellery
                        ? "Gold purity / finish, gemstones, matching earrings/maang tikka included, rental duration & care notes..."
                        : "Fabric, embroidery details, included dupatta/accessories, available sizes, and fitting notes..."
                    }
                    className={inputCls}
                  />
              </div>

              {/* Outfit Photographs */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#4B5563]">
                    {isJewellery
                      ? `Jewellery Photographs (${images.length})`
                      : `Outfit Photographs (${images.length})`}
                  </label>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F4C45] hover:border-[#0F4C45]">
                    {uploadingPhoto ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    Upload Photos
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        handlePhotoUpload(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>

                {images.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative rounded-xl border border-[#E5E7EB] overflow-hidden bg-[#FFFFFF] group"
                      >
                        <div className="aspect-[3/4] w-full overflow-hidden">
                          <img
                            src={url}
                            alt={`Outfit preview ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        {idx === 0 && (
                          <span className="absolute top-1.5 left-1.5 rounded-full bg-[#0F4C45] text-white text-[10px] font-semibold px-2 py-0.5">
                            Cover
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(url)}
                          aria-label="Remove photo"
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <div className="p-1.5 flex items-center justify-between gap-1 bg-white border-t border-[#E5E7EB] text-[10px]">
                          {idx > 0 ? (
                            <button
                              type="button"
                              onClick={() => handleSetPrimary(idx)}
                              className="text-[#0F4C45] font-semibold hover:underline cursor-pointer"
                            >
                              Make Cover
                            </button>
                          ) : (
                            <span className="text-[#6B7280] font-medium">Primary</span>
                          )}
                          <label className="text-[#4B5563] hover:text-[#0F4C45] font-semibold cursor-pointer">
                            Replace
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => {
                                handleReplacePrimaryPhoto(idx, e.target.files?.[0]);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#D1D5DB] bg-[#FFFFFF]/60 p-6 text-center space-y-1">
                    <ImageIcon className="w-6 h-6 text-[#C8A96A] mx-auto" />
                    <p className="text-xs font-medium text-[#4B5563]">
                      Upload clear front, detail, or lookbook photographs of this outfit.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#F3F4F6]">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-semibold text-[#4B5563] hover:bg-[#FFFFFF] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingPhoto}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3B2D] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  {editing ? "Save Changes" : "Add to Collection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Collection Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#C8A96A]/65 bg-white p-10 text-center space-y-3">
          <ShoppingBag className="w-8 h-8 text-[#C8A96A] mx-auto" />
          <div className="space-y-1">
            <h3 className="font-serif text-lg font-semibold text-[#0F4C45]">
                      {collections.length === 0
                        ? `No ${pluralNoun} added yet`
                        : `No ${pluralNoun} match the selected filter`}
                    </h3>
                    <p className="text-xs text-[#6B7280] max-w-md mx-auto">
                      {collections.length === 0
                        ? isJewellery
                          ? "Showcase your signature bridal jewellery collections with photos, optional pricing, and live availability."
                          : `Showcase your signature ${
                              config.allowBoth ? "bridal and groom" : config.defaultCategory.toLowerCase()
                            } rental outfits with photos, optional pricing, and live availability.`
                        : `Try switching filters to view other ${pluralNoun} in your collection.`}
                    </p>
                  </div>
                  {collections.length === 0 && (
                    <button
                      type="button"
                      onClick={() => openCreate(config.defaultCategory)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3B2D] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {isJewellery ? "Add First Jewellery Collection" : "Add First Outfit"}
                    </button>
                  )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              data-testid={`collection-card-${item.id}`}
              className={`rounded-2xl border bg-white overflow-hidden flex flex-col justify-between transition-all ${
                item.isAvailable
                  ? "border-[#E5E7EB] shadow-xs"
                  : "border-amber-300/80 shadow-xs"
              }`}
            >
              <div>
                <div className="relative aspect-[4/3] w-full bg-[#FFFFFF] overflow-hidden">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className={`w-full h-full object-cover transition-all ${
                        item.isAvailable ? "" : "opacity-80"
                      }`}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#C8A96A]">
                      <Sparkles className="w-8 h-8 opacity-60" />
                    </div>
                  )}

                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="rounded-full bg-black/65 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1">
                      {item.category}
                    </span>
                    {item.images.length > 1 && (
                      <span className="rounded-full bg-white/90 text-[#111827] text-[10px] font-semibold px-2 py-0.5">
                        {item.images.length} photos
                      </span>
                    )}
                  </div>

                  <span
                    className={`absolute top-3 right-3 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-xs ${
                      item.isAvailable
                        ? "bg-emerald-600 text-white"
                        : "bg-amber-600 text-white"
                    }`}
                  >
                    {item.availabilityStatus}
                  </span>
                </div>

                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-base font-semibold text-[#0F4C45] line-clamp-1">
                      {item.name}
                    </h3>
                    {item.price != null && item.price > 0 && (
                      <span className="text-xs font-bold text-[#0F4C45] whitespace-nowrap shrink-0">
                        {formatInr(item.price)}
                      </span>
                    )}
                  </div>
                  {item.description ? (
                    <p className="text-xs text-[#4B5563] line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  ) : (
                    <p className="text-xs text-[#6B7280] italic">
                      No description added yet
                    </p>
                  )}
                </div>
              </div>

              <div className="px-4 pb-4 pt-3 border-t border-[#F3F4F6] space-y-2.5">
                <button
                  type="button"
                  disabled={togglingId === item.id}
                  onClick={() => handleToggleAvailability(item)}
                  className={`w-full rounded-xl px-3 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer disabled:opacity-50 ${
                    item.isAvailable
                      ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                      : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  {togglingId === item.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : item.isAvailable ? (
                    <Clock className="w-3.5 h-3.5" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  {item.isAvailable
                    ? "Mark as Currently Rented Out"
                    : "Mark as Available"}
                </button>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#111827] hover:border-[#0F4C45] cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit {isJewellery ? "Collection & Photos" : "Outfit & Photos"}
                  </button>

                  {confirmDeleteId === item.id ? (
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete ${item.name}`}
                      className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-red-50/70 p-2 text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
