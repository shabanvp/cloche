"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import type {
  VendorCategoryRegistrationConfig,
  VendorPackageItem,
} from "@/lib/vendorRegistrationConfig";

interface PackageEditorModalProps {
  initialPackage: VendorPackageItem | null;
  categoryConfig: VendorCategoryRegistrationConfig;
  onSave: (pkg: VendorPackageItem) => void;
  onClose: () => void;
}

export function PackageEditorModal({
  initialPackage,
  categoryConfig,
  onSave,
  onClose,
}: PackageEditorModalProps) {
  const pkgMeta = categoryConfig.servicesAndPricing;
  const [name, setName] = useState(initialPackage?.name || "");
  const [price, setPrice] = useState(initialPackage?.price || "");
  const [description, setDescription] = useState(initialPackage?.description || "");
  const [isPopular, setIsPopular] = useState(Boolean(initialPackage?.isPopular));
  const [inclusions, setInclusions] = useState<string[]>(
    initialPackage?.inclusions?.length ? initialPackage.inclusions : [""]
  );
  const [details, setDetails] = useState<Record<string, string | boolean>>(
    initialPackage?.details ? { ...initialPackage.details } : {}
  );
  const [error, setError] = useState("");

  const handleAddInclusion = () => {
    setInclusions((prev) => [...prev, ""]);
  };

  const handleInclusionChange = (idx: number, val: string) => {
    setInclusions((prev) => prev.map((item, i) => (i === idx ? val : item)));
  };

  const handleRemoveInclusion = (idx: number) => {
    setInclusions((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : [""]));
  };

  const handleDetailChange = (fieldId: string, val: string | boolean) => {
    setDetails((prev) => ({ ...prev, [fieldId]: val }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPrice = price.replace(/[^\d]/g, "");
    const cleanInclusions = inclusions.map((i) => i.trim()).filter(Boolean);

    if (!cleanName) {
      setError(`Please enter a ${pkgMeta.packageEntitySingular.toLowerCase()} name.`);
      return;
    }
    if (!cleanPrice || Number(cleanPrice) <= 0) {
      setError("Please enter a valid price in ₹.");
      return;
    }

    const cleanDetails: Record<string, string | boolean> = {};
    for (const field of pkgMeta.packageFields) {
      const val = details[field.id];
      if (field.type === "boolean") {
        if (val === true) cleanDetails[field.id] = true;
      } else if (typeof val === "string" && val.trim()) {
        cleanDetails[field.id] = val.trim();
      }
    }

    onSave({
      id: initialPackage?.id || `pkg-${Date.now()}`,
      name: cleanName,
      price: cleanPrice,
      description: description.trim(),
      inclusions: cleanInclusions,
      isPopular,
      previewImage: initialPackage?.previewImage || "",
      details: cleanDetails,
    });
  };

  const nonBooleanFields = pkgMeta.packageFields.filter((f) => f.type !== "boolean");
  const booleanFields = pkgMeta.packageFields.filter((f) => f.type === "boolean");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pkg-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[24px] border border-[#E5DAC2] bg-[#FCF9F1] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E8DFCC] pb-3">
          <div>
            <h3 id="pkg-modal-title" className="font-display text-2xl font-bold text-[#0F4D3D]">
              {initialPackage
                ? `Edit ${pkgMeta.packageEntitySingular}`
                : `Add ${pkgMeta.packageEntitySingular}`}
            </h3>
            <p className="text-xs text-[#6B6256]">{categoryConfig.displayName} pricing & specifications</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close package dialog"
            className="rounded-lg p-1.5 text-[#5D564B] hover:bg-[#EFE7D6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#3D372E]" htmlFor="pkg-name">
                {pkgMeta.packageEntitySingular} Name *
              </label>
              <input
                id="pkg-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={`e.g. Signature ${pkgMeta.packageEntitySingular}`}
                className="w-full rounded-xl border border-[#D9CEBA] bg-white px-3.5 py-2.5 text-sm text-[#1F1C17] focus:border-[#0F4D3D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#3D372E]" htmlFor="pkg-price">
                {pkgMeta.packagePriceLabel} *
              </label>
              <div className="flex items-center rounded-xl border border-[#D9CEBA] bg-white px-3.5 focus-within:border-[#0F4D3D]">
                <span className="mr-1.5 text-sm font-semibold text-[#7A6A4E]">₹</span>
                <input
                  id="pkg-price"
                  type="text"
                  inputMode="numeric"
                  value={price}
                  onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))}
                  placeholder="45000"
                  className="w-full bg-transparent py-2.5 text-sm text-[#1F1C17] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {nonBooleanFields.length > 0 && (
            <div className="rounded-2xl border border-[#E6DAC2] bg-[#F7F1E4] p-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#0F4D3D]">
                {categoryConfig.displayName} Specific Details
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {nonBooleanFields.map((field) => {
                  const val = typeof details[field.id] === "string" ? String(details[field.id]) : "";
                  return (
                    <div key={field.id}>
                      <label
                        className="mb-1 block text-[11.5px] font-semibold text-[#3D372E]"
                        htmlFor={`pkg-field-${field.id}`}
                      >
                        {field.label}
                      </label>
                      {field.type === "select" ? (
                        <select
                          id={`pkg-field-${field.id}`}
                          value={val}
                          onChange={(e) => handleDetailChange(field.id, e.target.value)}
                          className="w-full rounded-xl border border-[#D9CEBA] bg-white px-3 py-2 text-xs text-[#1F1C17] focus:border-[#0F4D3D] focus:outline-none"
                        >
                          <option value="">Select {field.label.toLowerCase()}</option>
                          {(field.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={`pkg-field-${field.id}`}
                          type={field.type === "number" ? "text" : "text"}
                          inputMode={field.type === "number" ? "numeric" : "text"}
                          value={val}
                          onChange={(e) =>
                            handleDetailChange(
                              field.id,
                              field.type === "number"
                                ? e.target.value.replace(/[^\d]/g, "")
                                : e.target.value
                            )
                          }
                          placeholder={field.placeholder || ""}
                          className="w-full rounded-xl border border-[#D9CEBA] bg-white px-3 py-2 text-xs text-[#1F1C17] placeholder:text-[#A39887] focus:border-[#0F4D3D] focus:outline-none"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {booleanFields.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-[#E4D7BE]">
                  {booleanFields.map((field) => {
                    const checked = details[field.id] === true;
                    return (
                      <label
                        key={field.id}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                          checked
                            ? "border-[#0F4D3D] bg-[#EAF2EC] text-[#0F4D3D]"
                            : "border-[#D9CEBA] bg-white text-[#353029]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => handleDetailChange(field.id, e.target.checked)}
                          className="h-3.5 w-3.5 accent-[#0F4D3D]"
                        />
                        <span>{field.label}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D372E]" htmlFor="pkg-desc">
              Description / Notes
            </label>
            <textarea
              id="pkg-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize what makes this option great for couples"
              className="w-full resize-none rounded-xl border border-[#D9CEBA] bg-white px-3.5 py-2.5 text-sm text-[#1F1C17] focus:border-[#0F4D3D] focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#3D372E]">
                {pkgMeta.inclusionsLabel}
              </label>
              <button
                type="button"
                onClick={handleAddInclusion}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4D3D] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Item
              </button>
            </div>
            <div className="space-y-2">
              {inclusions.map((inc, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={inc}
                    onChange={(e) => handleInclusionChange(idx, e.target.value)}
                    placeholder={pkgMeta.inclusionPlaceholder}
                    className="flex-1 rounded-xl border border-[#D9CEBA] bg-white px-3 py-2 text-sm text-[#1F1C17] focus:border-[#0F4D3D] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveInclusion(idx)}
                    aria-label="Remove item"
                    className="rounded-lg p-2 text-[#8C7B65] hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5DAC2] bg-[#F7F1E3] px-3.5 py-2.5 text-xs font-medium text-[#2E2A23]">
            <input
              type="checkbox"
              checked={isPopular}
              onChange={(e) => setIsPopular(e.target.checked)}
              className="h-4 w-4 accent-[#0F4D3D]"
            />
            <span>Highlight as &ldquo;Popular&rdquo; featured option</span>
          </label>

          <div className="flex items-center justify-end gap-3 border-t border-[#E8DFCC] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#D4C8B1] bg-white px-5 py-2.5 text-sm font-medium text-[#2D2922] hover:bg-[#F5EFE1]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#0F4D3D] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#0B3A2E]"
            >
              Save {pkgMeta.packageEntitySingular}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
