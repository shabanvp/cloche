"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Eye,
  Heart,
  MessageSquare,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import {
  getStudioCollectionConfig,
  resolveOutfitCategoryForStudio,
} from "@/lib/studioCollections";
import {
  getSavedCollections,
  toggleSavedCollection,
} from "@/lib/savedCollectionsStore";
import {
  SAVED_EVENTS,
  SAVED_STORAGE_KEYS,
  bindCrossTabSavedListener,
  buildVendorProfileHref,
} from "@/lib/savedSync";

interface Props {
  vendor: any;
  displayName: string;
  collections: any[];
  whatsapp?: string;
  onInquire: () => void;
}

export function StudioCollectionsSection({
  vendor,
  displayName,
  collections,
  whatsapp,
  onInquire,
}: Props) {
  const config = useMemo(
    () =>
      getStudioCollectionConfig(
        vendor?.categorySlug || vendor?.category,
        vendor?.categoryLabel || vendor?.category
      ),
    [vendor?.categorySlug, vendor?.categoryLabel, vendor?.category]
  );

  const [genderFilter, setGenderFilter] = useState<"all" | "Bridal" | "Groom">(
    "all"
  );
  const [selectedOutfit, setSelectedOutfit] = useState<any | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [savedCollectionIds, setSavedCollectionIds] = useState<Set<string>>(
    () => new Set()
  );

  useEffect(() => {
    const refreshSaved = () => {
      const items = getSavedCollections();
      setSavedCollectionIds(new Set(items.map((item) => String(item.collectionId))));
    };
    refreshSaved();
    return bindCrossTabSavedListener(
      SAVED_EVENTS.collections,
      SAVED_STORAGE_KEYS.collections,
      refreshSaved
    );
  }, []);

  const vendorIdStr = String(vendor?.id || vendor?.vendorId || "").trim();
  const vendorSlugOrId = String(vendor?.slug || vendorIdStr || "").trim();
  const vendorCategoryStr = String(
    vendor?.categorySlug || vendor?.categoryLabel || vendor?.category || ""
  ).trim();
  const vendorProfileHref = buildVendorProfileHref(
    vendorCategoryStr,
    vendorSlugOrId
  );

  const handleToggleCollectionHeart = (col: any, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const colId = String(col.id || "").trim();
    if (!colId) return;

    toggleSavedCollection({
      collectionId: colId,
      collectionName: col.displayTitle || col.name || col.title || "Collection",
      category: col.displayCategory || config.defaultCategory || "Collection",
      image: col.coverPhoto || col.coverImage || col.image || "",
      price: col.displayPrice || col.price || "",
      vendorId: vendorIdStr || vendorSlugOrId,
      vendorName: displayName,
      vendorSlug: vendor?.slug || vendorIdStr,
      vendorCategorySlug: vendorCategoryStr,
      vendorHref: vendorProfileHref,
      isAvailable: col.isAvailable !== false,
      availabilityStatus:
        col.isAvailable !== false ? "Available" : "Currently Rented Out",
    });
  };

  const normalizedItems = useMemo(() => {
    return (Array.isArray(collections) ? collections : []).map((col: any) => {
      const imgs = Array.isArray(col.images) && col.images.length > 0
        ? col.images
        : [col.coverImage || col.image || col.image_url].filter(Boolean);
      const isAvailable =
        col.isAvailable !== undefined
          ? Boolean(col.isAvailable)
          : col.is_available !== undefined
            ? Boolean(col.is_available)
            : col.availabilityStatus !== "Currently Rented Out";
      const priceLabel =
        col.price ||
        (Number(col.rawPrice || 0) > 0
          ? `₹${Number(col.rawPrice).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
          : "");
      return {
        ...col,
        displayTitle: col.name || col.title || "Signature Outfit",
        displayCategory: resolveOutfitCategoryForStudio(col.category, config),
        displayImages: imgs,
        coverPhoto: imgs[0] || "",
        isAvailable,
        availabilityLabel: isAvailable ? "Available" : "Currently Rented Out",
        displayPrice: priceLabel,
      };
    });
  }, [collections, config]);

  const visibleItems = useMemo(() => {
    if (!config.allowBoth || genderFilter === "all") return normalizedItems;
    return normalizedItems.filter(
      (item) => item.displayCategory === genderFilter
    );
  }, [normalizedItems, config.allowBoth, genderFilter]);

  if (!config.eligible) return null;

  const isJewellery = config.studioType === "jewellery";

  const title =
    config.studioType === "bridal-studio"
      ? "Our Bridal Collections"
      : config.studioType === "groom-studio"
        ? "Our Groom Collections"
        : config.studioType === "jewellery"
          ? "Our Jewellery Collections"
          : "Our Bridal & Groom Collections";

  const subtitle =
    config.studioType === "bridal-studio"
      ? `Explore bridal rental lehengas, silk sarees, and couture gowns by ${displayName}`
      : config.studioType === "groom-studio"
        ? `Explore groom sherwanis, bandhgalas, and reception tuxedos by ${displayName}`
        : config.studioType === "jewellery"
          ? `Explore antique temple jewellery, kundan bridal sets, and diamond pieces by ${displayName}`
          : `Explore coordinated bridal and groom rental outfits by ${displayName}`;

  const emptyMessage =
    config.studioType === "bridal-studio"
      ? "Bridal lehengas, silk sarees, and reception gown collections will appear here once published."
      : config.studioType === "groom-studio"
        ? "Groom velvet sherwanis, jodhpuri suits, and tuxedo collections will appear here once published."
        : config.studioType === "jewellery"
          ? "Temple jewellery, kundan sets, and bridal diamond collections will appear here once published."
          : "Bridal and groom rental outfits will appear here once added by the studio.";

  return (
    <>
      <section
        data-testid="studio-collections-section"
        className="bg-white rounded-2xl p-4 sm:p-6 border border-gold/15 shadow-2xs space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gold/10 pb-3">
          <div>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-charcoal">
              {title}
            </h2>
            <p className="text-xs text-charcoal/60 mt-0.5">{subtitle}</p>
          </div>

          {config.allowBoth && normalizedItems.length > 0 && (
            <div className="flex items-center gap-1.5 shrink-0">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "Bridal", label: "Bridal" },
                  { id: "Groom", label: "Groom" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGenderFilter(tab.id)}
                  className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    genderFilter === tab.id
                      ? "bg-[#0F4C45] text-white border-[#0F4C45]"
                      : "bg-[#FAF7F2] text-charcoal/75 border-gold/20 hover:border-[#0F4C45]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {visibleItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleItems.map((col: any) => (
              <div
                key={col.id}
                onClick={() => {
                  setSelectedOutfit(col);
                  setActivePhotoIndex(0);
                }}
                data-testid={`public-collection-card-${col.id}`}
                className={`group rounded-2xl overflow-hidden border bg-[#FAF7F2]/60 transition-all duration-300 cursor-pointer flex flex-col justify-between ${
                  col.isAvailable
                    ? "border-gold/20 hover:shadow-md hover:border-[#0F4C45]/40"
                    : "border-amber-300/80 hover:shadow-sm"
                }`}
              >
                <div>
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-charcoal/5">
                    {col.coverPhoto ? (
                      <img
                        src={col.coverPhoto}
                        alt={col.displayTitle}
                        className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
                          col.isAvailable ? "" : "opacity-80 grayscale-[15%]"
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#FAF7F2] text-[#C8A96A]">
                        <Sparkles className="w-8 h-8 opacity-60" />
                      </div>
                    )}

                    {/* Category Pill */}
                    <span className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wider text-white bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/20 max-w-[42%] truncate">
                      {col.displayCategory}
                    </span>

                    {/* Top Right Controls: Save Heart + Availability Status Pill */}
                    <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                      <span
                        data-testid={`collection-status-${col.id}`}
                        className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full shadow-xs flex items-center gap-1 ${
                          col.isAvailable
                            ? "bg-emerald-600 text-white"
                            : "bg-amber-600 text-white"
                        }`}
                      >
                        {col.isAvailable ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {col.availabilityLabel}
                      </span>

                      <button
                        type="button"
                        data-testid={`collection-heart-btn-${col.id}`}
                        onClick={(e) => handleToggleCollectionHeart(col, e)}
                        aria-label={
                          savedCollectionIds.has(String(col.id))
                            ? `Remove ${col.displayTitle} from saved collections`
                            : `Save ${col.displayTitle} to saved collections`
                        }
                        className="w-8 h-8 rounded-full bg-white/95 backdrop-blur-md shadow-md border border-black/10 flex items-center justify-center transition-transform active:scale-90 hover:scale-105 cursor-pointer"
                      >
                        <Heart
                          className={`w-4 h-4 transition-colors ${
                            savedCollectionIds.has(String(col.id))
                              ? "fill-rose-500 text-rose-500"
                              : "text-charcoal/70 hover:text-rose-500"
                          }`}
                        />
                      </button>
                    </div>

                    {col.displayImages.length > 1 && (
                      <span className="absolute bottom-3 right-3 text-[10px] font-bold bg-black/60 text-white px-2 py-0.5 rounded-full backdrop-blur-sm">
                        {col.displayImages.length} Photos
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif font-bold text-base text-charcoal leading-snug group-hover:text-[#0F4C45] transition-colors line-clamp-1">
                        {col.displayTitle}
                      </h3>
                      {col.displayPrice && (
                        <span className="text-xs font-extrabold text-[#0F4C45] whitespace-nowrap shrink-0">
                          {col.displayPrice}
                        </span>
                      )}
                    </div>

                    {col.description && (
                      <p className="text-xs text-charcoal/70 line-clamp-2 leading-relaxed">
                        {col.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-3.5 pt-2 border-t border-gold/10 flex items-center justify-between text-xs font-bold">
                  <span
                    className={
                      col.isAvailable ? "text-emerald-700" : "text-amber-700"
                    }
                  >
                    {col.availabilityLabel}
                  </span>
                  <span className="text-[#0F4C45] inline-flex items-center gap-1 group-hover:underline">
                    <Eye className="w-3.5 h-3.5" /> {isJewellery ? "View Collection" : "View Outfit"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-[#FAF7F2] border border-gold/15 text-center space-y-2">
            <ShoppingBag className="w-7 h-7 text-[#C8A96A] mx-auto opacity-80" />
            <h3 className="font-serif font-bold text-sm text-charcoal">
              No collections added yet
            </h3>
            <p className="text-xs text-charcoal/65 max-w-md mx-auto">
              {emptyMessage}
            </p>
            <button
              type="button"
              onClick={onInquire}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F4C45] text-white text-xs font-bold hover:bg-[#09312d] cursor-pointer"
            >
              Inquire Collections
            </button>
          </div>
        )}
      </section>

      {/* Outfit Detail Modal */}
      {selectedOutfit && (
        <div
          onClick={() => setSelectedOutfit(null)}
          className="fixed inset-0 z-[9995] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full border border-gold/25 shadow-2xl overflow-hidden my-6"
          >
            <div className="bg-[#FAF7F2] px-5 py-4 border-b border-gold/15 flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-[#0F4C45]/10 text-[#0F4C45] px-2.5 py-1 rounded-full">
                  {selectedOutfit.displayCategory} Collection
                </span>
                <span
                  className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${
                    selectedOutfit.isAvailable
                      ? "bg-emerald-600 text-white"
                      : "bg-amber-600 text-white"
                  }`}
                >
                  {selectedOutfit.isAvailable ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <Clock className="w-3 h-3" />
                  )}
                  {selectedOutfit.availabilityLabel}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid={`modal-collection-heart-btn-${selectedOutfit.id}`}
                  onClick={(e) => handleToggleCollectionHeart(selectedOutfit, e)}
                  aria-label={
                    savedCollectionIds.has(String(selectedOutfit.id))
                      ? "Remove from saved collections"
                      : "Save collection"
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-white border border-gold/25 px-3 py-1.5 text-xs font-bold text-charcoal hover:border-rose-300 cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      savedCollectionIds.has(String(selectedOutfit.id))
                        ? "fill-rose-500 text-rose-500"
                        : "text-charcoal/70"
                    }`}
                  />
                  <span>
                    {savedCollectionIds.has(String(selectedOutfit.id)) ? "Saved" : "Save"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOutfit(null)}
                  className="p-1.5 rounded-full bg-white border border-gold/20 text-charcoal/70 hover:text-charcoal cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {selectedOutfit.displayImages.length > 0 && (
                <div className="space-y-2.5">
                  <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-charcoal/5 border border-gold/15">
                    <img
                      src={
                        selectedOutfit.displayImages[activePhotoIndex] ||
                        selectedOutfit.coverPhoto
                      }
                      alt={selectedOutfit.displayTitle}
                      className="w-full h-full object-contain bg-[#FAF7F2]"
                    />
                  </div>
                  {selectedOutfit.displayImages.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {selectedOutfit.displayImages.map(
                        (imgUrl: string, idx: number) => (
                          <button
                            key={`${imgUrl}-${idx}`}
                            type="button"
                            onClick={() => setActivePhotoIndex(idx)}
                            className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                              idx === activePhotoIndex
                                ? "border-[#0F4C45]"
                                : "border-transparent opacity-65 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={imgUrl}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-serif text-xl font-bold text-charcoal">
                    {selectedOutfit.displayTitle}
                  </h3>
                  <p className="text-xs text-charcoal/60 mt-0.5">{displayName}</p>
                </div>
                {selectedOutfit.displayPrice && (
                  <div className="text-right">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-charcoal/50 block">
                      Rental Price
                    </span>
                    <span className="font-serif text-xl font-bold text-[#0F4C45]">
                      {selectedOutfit.displayPrice}
                    </span>
                  </div>
                )}
              </div>

              {selectedOutfit.description && (
                <p className="text-xs sm:text-sm text-charcoal/80 leading-relaxed whitespace-pre-line">
                  {selectedOutfit.description}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOutfit(null);
                    onInquire();
                  }}
                  className="py-3 px-4 rounded-xl bg-[#0F4C45] text-white font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#09312d] cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  {selectedOutfit.isAvailable
                    ? "Inquire / Book Trial"
                    : "Inquire Next Available Date"}
                </button>
                {whatsapp && (
                  <a
                    href={`https://wa.me/${whatsapp.replace(
                      /[^0-9]/g,
                      ""
                    )}?text=${encodeURIComponent(
                      `Hi ${displayName}, I am inquiring about "${selectedOutfit.displayTitle}" from your ${selectedOutfit.displayCategory} collection.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-3 px-4 rounded-xl border border-[#0F4C45] text-[#0F4C45] font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#0F4C45]/5"
                  >
                    Ask on WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
