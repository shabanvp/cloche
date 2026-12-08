"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Brush,
  Building2,
  Calendar,
  CalendarCheck,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileCheck2,
  FileText,
  Film,
  Flower2,
  Gem,
  Hand,
  ImageIcon,
  Images,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Play,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Shirt,
  Sparkles,
  Store,
  Trash2,
  UploadCloud,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { RegistrationShell } from "./RegistrationShell";
import { PackageEditorModal } from "./PackageEditorModal";
import {
  COMMON_LOCATIONS,
  COMMON_SERVICE_AREAS,
  createEmptyDraft,
  formatPackageDetailSummary,
  getCategoryCardByKey,
  getRegistrationConfigForCategory,
  STEP1_CATEGORIES,
  type CategoryCardDef,
  type CategoryFieldDef,
  type RegistrationStepNumber,
  type Step1CategoryKey,
  type VendorPackageItem,
  type VendorRegistrationDraft,
} from "@/lib/vendorRegistrationConfig";

const MAX_PORTFOLIO_BYTES = 5 * 1024 * 1024; // 5 MB per Step 4 requirement
const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB

function formatInr(val: string | number | undefined): string {
  const num = Number(String(val || "").replace(/[^\d.]/g, ""));
  if (!Number.isFinite(num) || num <= 0) return "₹0";
  return "₹" + Math.round(num).toLocaleString("en-IN");
}

function renderCategoryIcon(iconKey: CategoryCardDef["iconKey"], className = "h-7 w-7") {
  switch (iconKey) {
    case "venue":
      return <Building2 className={className} strokeWidth={1.65} />;
    case "photographer":
      return <Camera className={className} strokeWidth={1.65} />;
    case "bridal_studio":
      return <Sparkles className={className} strokeWidth={1.65} />;
    case "groom_studio":
      return <Shirt className={className} strokeWidth={1.65} />;
    case "wedding_studio":
      return <Store className={className} strokeWidth={1.65} />;
    case "decorator":
      return <Flower2 className={className} strokeWidth={1.65} />;
    case "makeup":
      return <Brush className={className} strokeWidth={1.65} />;
    case "mehendi":
      return <Hand className={className} strokeWidth={1.65} />;
    case "jewellery":
      return <Gem className={className} strokeWidth={1.65} />;
    case "invitation":
      return <Mail className={className} strokeWidth={1.65} />;
    case "planner":
      return <CalendarCheck className={className} strokeWidth={1.65} />;
    case "caterer":
      return <UtensilsCrossed className={className} strokeWidth={1.65} />;
    default:
      return <Sparkles className={className} strokeWidth={1.65} />;
  }
}

function renderServiceIcon(icon: string) {
  switch (icon) {
    case "film":
      return <Film className="h-4 w-4 text-[#0F4C45]" />;
    case "album":
      return <Images className="h-4 w-4 text-[#0F4C45]" />;
    case "users":
      return <Users className="h-4 w-4 text-[#0F4C45]" />;
    case "sparkles":
      return <Sparkles className="h-4 w-4 text-[#0F4C45]" />;
    default:
      return <Camera className="h-4 w-4 text-[#0F4C45]" />;
  }
}

function isValidPortfolioImage(file: File): boolean {
  const mime = (file.type || "").toLowerCase();
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  return (
    mime === "image/jpeg" ||
    mime === "image/jpg" ||
    mime === "image/png" ||
    ext === "jpg" ||
    ext === "jpeg" ||
    ext === "png"
  );
}

function isValidVerificationDoc(file: File): boolean {
  const mime = (file.type || "").toLowerCase();
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  return (
    mime === "application/pdf" ||
    mime === "image/jpeg" ||
    mime === "image/jpg" ||
    mime === "image/png" ||
    ext === "pdf" ||
    ext === "jpg" ||
    ext === "jpeg" ||
    ext === "png"
  );
}

function isValidVideoUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const CLIENT_COMPRESS_THRESHOLD_BYTES = 350 * 1024;

/**
 * Downscales and JPEG-compresses large portfolio images (cover/gallery only) client-side
 * to speed up uploads without altering ID/business verification documents.
 */
async function optimizePortfolioImage(
  file: File,
  maxDimension = 1920,
  quality = 0.86
): Promise<File> {
  if (typeof window === "undefined" || file.size <= CLIENT_COMPRESS_THRESHOLD_BYTES) {
    return file;
  }

  let bitmap: ImageBitmap | null = null;
  let objectUrl = "";
  try {
    let srcWidth = 0;
    let srcHeight = 0;
    let drawSource: CanvasImageSource;

    if (typeof createImageBitmap === "function") {
      bitmap = await createImageBitmap(file);
      srcWidth = bitmap.width;
      srcHeight = bitmap.height;
      drawSource = bitmap;
    } else {
      objectUrl = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("decode_failed"));
        el.src = objectUrl;
      });
      srcWidth = img.naturalWidth || img.width;
      srcHeight = img.naturalHeight || img.height;
      drawSource = img;
    }

    if (!srcWidth || !srcHeight) return file;

    const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight));
    const targetW = Math.max(1, Math.round(srcWidth * scale));
    const targetH = Math.max(1, Math.round(srcHeight * scale));

    // Skip canvas re-encode if already small in dimensions and reasonably compact
    if (scale === 1 && file.type === "image/jpeg" && file.size <= 700 * 1024) {
      return file;
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(drawSource, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality)
    );
    if (!blob || blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  } finally {
    if (bitmap && typeof bitmap.close === "function") bitmap.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

export function VendorRegistrationWizard() {
  const [draft, setDraft] = useState<VendorRegistrationDraft>(() => createEmptyDraft(""));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeUploads, setActiveUploads] = useState<Record<string, number>>({});
  const [maxReachedStep, setMaxReachedStep] = useState<RegistrationStepNumber>(1);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Interactive UI helpers
  const [customSpecialtyInput, setCustomSpecialtyInput] = useState("");
  const [showCustomSpecialty, setShowCustomSpecialty] = useState(false);
  const [customServiceInput, setCustomServiceInput] = useState("");
  const [showCustomService, setShowCustomService] = useState(false);
  const [customCapInputs, setCustomCapInputs] = useState<Record<string, string>>({});
  const [activeCapInputGroup, setActiveCapInputGroup] = useState<string | null>(null);
  const [defaultPhotoTag, setDefaultPhotoTag] = useState<string>("");
  const [customLocationMode, setCustomLocationMode] = useState(false);
  const [customServiceAreaMode, setCustomServiceAreaMode] = useState(false);

  const setCustomAttr = (key: string, val: string | string[] | boolean) => {
    setDraft((prev) => ({
      ...prev,
      customAttributes: {
        ...(prev.customAttributes || {}),
        [key]: val,
      },
    }));
  };

  const getCustomAttrStr = (key: string): string => {
    const val = draft.customAttributes?.[key];
    return typeof val === "string" ? val : "";
  };

  const getCustomAttrList = (key: string): string[] => {
    const val = draft.customAttributes?.[key];
    return Array.isArray(val) ? val.map(String) : [];
  };

  const renderCategoryCustomField = (field: CategoryFieldDef, idPrefix: string) => {
    const val = getCustomAttrStr(field.id);
    const colClass = field.colSpan === 2 ? "md:col-span-2" : "";
    const err = errors[`attr_${field.id}`];
    return (
      <div key={field.id} className={colClass}>
        <label
          className="mb-1.5 block text-xs font-semibold text-[#1F2937]"
          htmlFor={`${idPrefix}-${field.id}`}
        >
          {field.label}
          {field.required && <span className="text-rose-600"> *</span>}
        </label>
        {field.type === "select" ? (
          <div className="relative flex items-center rounded-xl border border-[#D1D5DB] bg-white focus-within:border-[#0F4C45]">
            <select
              id={`${idPrefix}-${field.id}`}
              value={val}
              onChange={(e) => {
                setCustomAttr(field.id, e.target.value);
                if (err) setErrors((prev) => ({ ...prev, [`attr_${field.id}`]: "" }));
              }}
              className="w-full appearance-none bg-transparent py-2.5 pl-3.5 pr-9 text-sm text-[#111827] focus:outline-none"
            >
              <option value="">Select {field.label.toLowerCase()}</option>
              {(field.options || []).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-[#6B7280]" />
          </div>
        ) : field.type === "textarea" ? (
          <textarea
            id={`${idPrefix}-${field.id}`}
            rows={2}
            value={val}
            onChange={(e) => setCustomAttr(field.id, e.target.value)}
            placeholder={field.placeholder || ""}
            className="w-full resize-none rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F4C45] focus:outline-none"
          />
        ) : (
          <input
            id={`${idPrefix}-${field.id}`}
            type="text"
            inputMode={field.type === "number" ? "numeric" : "text"}
            value={val}
            onChange={(e) =>
              setCustomAttr(
                field.id,
                field.type === "number" ? e.target.value.replace(/[^\d]/g, "") : e.target.value
              )
            }
            placeholder={field.placeholder || ""}
            className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none ${
              err ? "border-rose-400" : "border-[#D1D5DB] focus:border-[#0F4C45]"
            }`}
          />
        )}
        {err && <p className="mt-1 text-xs font-medium text-rose-600">{err}</p>}
      </div>
    );
  };
  const [editingPackage, setEditingPackage] = useState<VendorPackageItem | null>(null);
  const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
  const [coverDragOver, setCoverDragOver] = useState(false);
  const [galleryDragOver, setGalleryDragOver] = useState(false);

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const businessDocInputRef = useRef<HTMLInputElement | null>(null);
  const ownerIdInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  // Load saved draft / resume registration state on mount
  useEffect(() => {
    let active = true;
    async function loadRegistration() {
      try {
        const res = await fetch("/api/v1/vendor/registration", {
          credentials: "include",
          cache: "no-store",
        });
        if (res.status === 401) {
          window.location.href = "/signup?account_type=vendor";
          return;
        }
        const json = await res.json().catch(() => null);
        if (!active) return;
        if (res.ok && json?.success && json.data) {
          const loaded = json.data.draft as VendorRegistrationDraft;
          setDraft(loaded);
          setMaxReachedStep(loaded.currentStep || 1);
          setUserEmail(json.data.userEmail || null);
          if (loaded.location && !COMMON_LOCATIONS.includes(loaded.location)) {
            setCustomLocationMode(true);
          }
          if (loaded.serviceArea && !COMMON_SERVICE_AREAS.includes(loaded.serviceArea)) {
            setCustomServiceAreaMode(true);
          }
        }
      } catch (e) {
        console.error("Failed to load registration draft:", e);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadRegistration();
    return () => {
      active = false;
    };
  }, []);

  const categoryConfig = useMemo(
    () => getRegistrationConfigForCategory(draft.categoryKey),
    [draft.categoryKey]
  );

  const selectedCategoryCard = useMemo(
    () => getCategoryCardByKey(draft.categoryKey),
    [draft.categoryKey]
  );

  // Starter package seeding only when entering Step 3 for the first time on a fresh category
  const ensureStarterPackagesIfEmpty = (targetDraft: VendorRegistrationDraft): VendorRegistrationDraft => {
    const cfg = getRegistrationConfigForCategory(targetDraft.categoryKey);
    if (
      cfg.servicesAndPricing.packagesEnabled &&
      targetDraft.packages.length === 0 &&
      !targetDraft.customAttributes?.packagesClearedByVendor
    ) {
      return {
        ...targetDraft,
        packages: cfg.servicesAndPricing.starterPackages.map((p) => ({
          ...p,
          id: `${p.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        })),
      };
    }
    return targetDraft;
  };

  const beginUpload = (target: string) =>
    setActiveUploads((prev) => ({ ...prev, [target]: (prev[target] || 0) + 1 }));

  const endUpload = (target: string) =>
    setActiveUploads((prev) => {
      const next = { ...prev };
      const rem = (next[target] || 0) - 1;
      if (rem <= 0) delete next[target];
      else next[target] = rem;
      return next;
    });

  const isUploading = (target: string) => (activeUploads[target] || 0) > 0;
  const hasActiveUploads = Object.keys(activeUploads).length > 0;

  const persistDraftToServer = async (
    nextDraft: VendorRegistrationDraft,
    action: "save_draft" | "submit" = "save_draft",
    syncScopes?: string[]
  ): Promise<{ ok: boolean; draft?: VendorRegistrationDraft; error?: string }> => {
    try {
      const res = await fetch("/api/v1/vendor/registration", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          draft: nextDraft,
          ...(syncScopes && syncScopes.length > 0 ? { syncScopes } : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        return {
          ok: false,
          error: json?.error?.message || "Could not save registration data. Please try again.",
        };
      }
      return { ok: true, draft: json.data?.draft };
    } catch (e: any) {
      return { ok: false, error: e?.message || "Network error while saving." };
    }
  };

  const navigateToStep = (step: RegistrationStepNumber, updatedDraft?: VendorRegistrationDraft) => {
    setErrors({});
    const base = updatedDraft || draft;
    const prepared = step === 3 ? ensureStarterPackagesIfEmpty(base) : base;
    setDraft({ ...prepared, currentStep: step });
    setMaxReachedStep((prev) => (step > prev ? step : prev));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  const handleSaveDraftClick = async () => {
    setSaving(true);
    const res = await persistDraftToServer(draft, "save_draft");
    setSaving(false);
    if (!res.ok) {
      showToast(res.error || "Failed to save draft.");
      return;
    }
    if (res.draft) setDraft(res.draft);
    showToast("Draft saved");
  };

  // File upload helper using existing /api/v1/vendor/upload endpoint
  const uploadFile = async (file: File, kind: "cover" | "gallery" | "document", docKey?: string) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", kind);
    if (docKey) fd.append("doc_key", docKey);
    if (draft.vendorId) fd.append("vendor_id", draft.vendorId);

    const res = await fetch("/api/v1/vendor/upload", {
      method: "POST",
      credentials: "include",
      body: fd,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.success || !json?.data?.url) {
      throw new Error(json?.error?.message || "File upload failed.");
    }
    return {
      id: String(json.data.id),
      url: String(json.data.url),
      path: json.data.path ? String(json.data.path) : undefined,
      name: String(json.data.name || file.name),
    };
  };

  // ---------------- Step Validations & Handlers ----------------

  const handleStep1SaveAndExit = async () => {
    if (draft.categoryKey) {
      setSaving(true);
      await persistDraftToServer(draft, "save_draft");
      setSaving(false);
    }
    window.location.href = "/vendor/login";
  };

  const handleStep1Continue = async () => {
    if (!draft.categoryKey) {
      setErrors({ categoryKey: "Please select a business category to continue." });
      return;
    }
    setErrors({});
    setSaving(true);
    const nextDraft: VendorRegistrationDraft = { ...draft, currentStep: 2 };
    const saved = await persistDraftToServer(nextDraft, "save_draft", ["vendor"]);
    setSaving(false);
    if (!saved.ok) {
      showToast(saved.error || "Could not save category selection.");
      return;
    }
    navigateToStep(2, saved.draft || nextDraft);
  };

  const validateStep2 = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (!draft.businessName.trim()) e.businessName = "Business name is required.";
    if (!draft.profileTitle.trim()) e.profileTitle = "Profile title is required.";
    if (!draft.businessDescription.trim()) e.businessDescription = "Business description is required.";
    if (!draft.location.trim()) e.location = "Location is required.";
    if (!draft.serviceArea.trim()) e.serviceArea = "Service area is required.";
    if (!draft.yearsExperience.trim()) e.yearsExperience = "Years of experience is required.";
    if (!draft.specialties.length) e.specialties = "Select at least one specialty.";
    return e;
  };

  const handleStep2Continue = async () => {
    const e = validateStep2();
    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }
    setSaving(true);
    const prepared = ensureStarterPackagesIfEmpty({ ...draft, currentStep: 3 });
    const saved = await persistDraftToServer(prepared, "save_draft", ["vendor", "profile"]);
    setSaving(false);
    if (!saved.ok) {
      showToast(saved.error || "Could not save business details.");
      return;
    }
    navigateToStep(3, saved.draft || prepared);
  };

  const validateStep3 = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (draft.servicesOffered.length === 0) {
      e.servicesOffered = "Select at least one service you offer.";
    }
    if (categoryConfig.servicesAndPricing.packagesEnabled) {
      if (draft.packages.length === 0 && !String(draft.startingPrice || "").trim()) {
        e.packages = "Add at least one package or enter a starting price.";
      }
    } else if (!String(draft.startingPrice || "").trim()) {
      e.startingPrice = "Please enter a starting price.";
    }
    return e;
  };

  const handleStep3Continue = async () => {
    const e = validateStep3();
    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }
    setSaving(true);
    const nextDraft: VendorRegistrationDraft = { ...draft, currentStep: 4 };
    const saved = await persistDraftToServer(nextDraft, "save_draft", [
      "vendor",
      "services",
      "packages",
    ]);
    setSaving(false);
    if (!saved.ok) {
      showToast(saved.error || "Could not save services and pricing.");
      return;
    }
    navigateToStep(4, saved.draft || nextDraft);
  };

  const handleCoverUpload = async (file: File | null | undefined) => {
    if (!file) return;
    if (!isValidPortfolioImage(file)) {
      setErrors((prev) => ({ ...prev, coverPhoto: "Unsupported format. Use JPG, JPEG, or PNG." }));
      return;
    }
    if (file.size > MAX_PORTFOLIO_BYTES) {
      setErrors((prev) => ({ ...prev, coverPhoto: "Cover photo must be 5 MB or smaller." }));
      return;
    }
    setErrors((prev) => {
      const next = { ...prev };
      delete next.coverPhoto;
      return next;
    });
    beginUpload("cover");
    try {
      const preparedFile = await optimizePortfolioImage(file, 1920, 0.86);
      const uploaded = await uploadFile(preparedFile, "cover");
      setDraft((prev) => ({ ...prev, coverPhoto: uploaded }));
      showToast("Cover photo uploaded");
    } catch (err: any) {
      setErrors((prev) => ({ ...prev, coverPhoto: err?.message || "Cover upload failed." }));
    } finally {
      endUpload("cover");
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  };

  const handleGalleryUpload = async (files: FileList | File[]) => {
    const list = Array.from(files || []);
    if (list.length === 0) return;

    const maxAllowed = categoryConfig.portfolio.maxGalleryPhotos;
    const remainingSlots = Math.max(0, maxAllowed - draft.galleryPhotos.length);
    if (remainingSlots === 0) {
      setErrors((prev) => ({ ...prev, galleryPhotos: `Maximum ${maxAllowed} gallery photos allowed.` }));
      return;
    }

    const toProcess = list.slice(0, remainingSlots);
    const validationErrors: string[] = [];
    const validFiles: File[] = [];

    for (const f of toProcess) {
      if (!isValidPortfolioImage(f)) {
        validationErrors.push(`${f.name}: use JPG, JPEG, or PNG.`);
      } else if (f.size > MAX_PORTFOLIO_BYTES) {
        validationErrors.push(`${f.name}: exceeds 5 MB limit.`);
      } else {
        validFiles.push(f);
      }
    }

    if (validationErrors.length > 0) {
      setErrors((prev) => ({ ...prev, galleryPhotos: validationErrors[0] }));
    } else {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.galleryPhotos;
        return next;
      });
    }

    if (validFiles.length === 0) return;

    beginUpload("gallery");
    const nextUploaded: VendorRegistrationDraft["galleryPhotos"] = [];
    try {
      const concurrency = Math.min(4, validFiles.length);
      let nextIdx = 0;
      let successCount = 0;
      let firstError = "";
      const tagForUpload = defaultPhotoTag || undefined;

      const worker = async () => {
        while (nextIdx < validFiles.length) {
          const i = nextIdx++;
          const rawFile = validFiles[i];
          try {
            const optimized = await optimizePortfolioImage(rawFile, 1600, 0.85);
            const item = await uploadFile(optimized, "gallery");
            const taggedItem = tagForUpload ? { ...item, categoryTag: tagForUpload } : item;
            nextUploaded.push(taggedItem);
            successCount++;
            setDraft((prev) => ({
              ...prev,
              galleryPhotos: [...prev.galleryPhotos, taggedItem],
            }));
          } catch (err: any) {
            if (!firstError) firstError = err?.message || "Gallery upload failed.";
          }
        }
      };

      await Promise.all(Array.from({ length: concurrency }, () => worker()));

      if (firstError) {
        setErrors((prev) => ({ ...prev, galleryPhotos: firstError }));
      }
      if (successCount > 0) {
        showToast(`${successCount} portfolio photo${successCount > 1 ? "s" : ""} uploaded`);
      }
    } finally {
      endUpload("gallery");
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  };

  const validateStep4 = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (!draft.coverPhoto?.url) e.coverPhoto = "Please upload a cover photo.";
    if (draft.galleryPhotos.length === 0) e.galleryPhotos = "Please upload at least one gallery photo.";
    if (!isValidVideoUrl(draft.videoLink)) {
      e.videoLink = "Please enter a valid YouTube, Vimeo, or HTTPS URL.";
    }
    return e;
  };

  const handleStep4Continue = async () => {
    const e = validateStep4();
    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }
    setSaving(true);
    const nextDraft: VendorRegistrationDraft = { ...draft, currentStep: 5 };
    const saved = await persistDraftToServer(nextDraft, "save_draft", [
      "vendor",
      "media",
    ]);
    setSaving(false);
    if (!saved.ok) {
      showToast(saved.error || "Could not save portfolio.");
      return;
    }
    navigateToStep(5, saved.draft || nextDraft);
  };

  const handleDocumentUpload = async (
    file: File | null | undefined,
    field: "businessProof" | "ownerIdProof"
  ) => {
    if (!file) return;
    if (!isValidVerificationDoc(file)) {
      setErrors((prev) => ({
        ...prev,
        [field]: "Accepted formats: PDF, JPG, JPEG, or PNG.",
      }));
      return;
    }
    if (file.size > MAX_DOC_BYTES) {
      setErrors((prev) => ({ ...prev, [field]: "Document size must be 10 MB or smaller." }));
      return;
    }
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
    beginUpload(field);
    try {
      const uploaded = await uploadFile(
        file,
        "document",
        field === "businessProof" ? "business_proof" : "owner_id_proof"
      );
      setDraft((prev) => ({
        ...prev,
        [field]: {
          name: file.name,
          url: uploaded.url,
          path: uploaded.path,
          mimeType: file.type,
          sizeBytes: file.size,
        },
      }));
      showToast("Verification document uploaded");
    } catch (err: any) {
      setErrors((prev) => ({ ...prev, [field]: err?.message || "Document upload failed." }));
    } finally {
      endUpload(field);
      if (field === "businessProof" && businessDocInputRef.current) {
        businessDocInputRef.current.value = "";
      }
      if (field === "ownerIdProof" && ownerIdInputRef.current) {
        ownerIdInputRef.current.value = "";
      }
    }
  };

  const validateStep5 = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (!draft.businessProof?.url) e.businessProof = "Please upload your business verification proof.";
    if (!draft.ownerIdProof?.url) e.ownerIdProof = "Please upload an owner identity document.";
    return e;
  };

  const handleStep5Continue = async () => {
    const e = validateStep5();
    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }
    setSaving(true);
    const nextDraft: VendorRegistrationDraft = { ...draft, currentStep: 6 };
    const saved = await persistDraftToServer(nextDraft, "save_draft", ["vendor", "documents"]);
    setSaving(false);
    if (!saved.ok) {
      showToast(saved.error || "Could not save verification documents.");
      return;
    }
    navigateToStep(6, saved.draft || nextDraft);
  };

  const handleStep6LooksGood = async () => {
    setSaving(true);
    const nextDraft: VendorRegistrationDraft = { ...draft, currentStep: 7 };
    const saved = await persistDraftToServer(nextDraft, "save_draft", [
      "vendor",
      "profile",
      "services",
      "packages",
      "media",
      "documents",
      "version",
    ]);
    setSaving(false);
    if (!saved.ok) {
      showToast(saved.error || "Could not save progress.");
      return;
    }
    navigateToStep(7, saved.draft || nextDraft);
  };

  // Checklist completion status for Step 7
  const checklistStatus = useMemo(() => {
    const hasBusinessDetails =
      Boolean(draft.categoryKey) &&
      Object.keys({
        ...(!draft.businessName.trim() ? { a: 1 } : {}),
        ...(!draft.profileTitle.trim() ? { b: 1 } : {}),
        ...(!draft.businessDescription.trim() ? { c: 1 } : {}),
        ...(!draft.location.trim() ? { d: 1 } : {}),
        ...(!draft.serviceArea.trim() ? { e: 1 } : {}),
        ...(!draft.yearsExperience.trim() ? { f: 1 } : {}),
        ...(draft.specialties.length === 0 ? { g: 1 } : {}),
      }).length === 0;
    const hasServices =
      draft.servicesOffered.length > 0 &&
      (draft.packages.length > 0 || Number(String(draft.startingPrice || "").replace(/[^\d]/g, "")) > 0);
    const hasPortfolio = Boolean(draft.coverPhoto?.url) && draft.galleryPhotos.length > 0;
    const hasDocs = Boolean(draft.businessProof?.url) && Boolean(draft.ownerIdProof?.url);

    return {
      hasBusinessDetails,
      hasServices,
      hasPortfolio,
      hasDocs,
      allComplete: hasBusinessDetails && hasServices && hasPortfolio && hasDocs,
    };
  }, [draft]);

  const handleFinalSubmit = async () => {
    if (!checklistStatus.allComplete || !draft.acceptedTerms || submitting) return;
    setSubmitting(true);
    const payloadDraft: VendorRegistrationDraft = {
      ...draft,
      currentStep: 7,
      applicationStatus: "pending_approval",
    };
    const res = await persistDraftToServer(payloadDraft, "submit");
    setSubmitting(false);

    if (!res.ok) {
      setErrors({ submit: res.error || "Submission failed. Please check required sections." });
      return;
    }
    setDraft((prev) => ({
      ...(res.draft || prev),
      applicationStatus: "pending_approval",
    }));
  };

  const computedPreviewStartingPrice = useMemo(() => {
    const pkgPrices = draft.packages
      .map((p) => Number(String(p.price || "").replace(/[^\d]/g, "")))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (pkgPrices.length > 0) return formatInr(Math.min(...pkgPrices));
    if (draft.startingPrice) return formatInr(draft.startingPrice);
    return "";
  }, [draft.packages, draft.startingPrice]);

  if (loading) {
    return (
      <RegistrationShell
        currentStep={1}
        maxReachedStep={1}
        isSubmitted={false}
        userEmail={userEmail}
        onSelectStep={() => {}}
      >
        <div className="flex min-h-[380px] flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#0F4C45]" />
          <p className="text-sm font-medium text-[#4B5563]">
            Loading your vendor registration workspace...
          </p>
        </div>
      </RegistrationShell>
    );
  }

  const isSubmitted = draft.applicationStatus === "pending_approval";

  return (
    <RegistrationShell
      currentStep={draft.currentStep}
      maxReachedStep={maxReachedStep}
      isSubmitted={isSubmitted}
      userEmail={userEmail}
      onSelectStep={(step) => navigateToStep(step)}
    >
      {/* FINAL SCREEN — APPROVAL PENDING (Not Step 8) */}
      {isSubmitted ? (
        <div className="relative w-full rounded-[28px] border border-[#E5E7EB] bg-[#FFFFFF]/95 px-6 py-12 text-center shadow-[0_24px_60px_rgba(15,76,69,0.08)] backdrop-blur-md sm:px-12 sm:py-14">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-[#E5E7EB] bg-[#FFFFFF] shadow-sm">
            <div className="relative">
              <Clock className="h-11 w-11 text-[#0F4C45]" strokeWidth={1.7} />
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#FFFFFF] bg-[#C8A96A] text-white">
                <Clock className="h-3.5 w-3.5 stroke-[2.5]" />
              </span>
            </div>
          </div>

          <div className="mx-auto max-w-lg">
            <h1 className="font-display text-[34px] font-bold tracking-tight text-[#0F4C45] sm:text-[42px]">
              Approval Pending
            </h1>
            <p className="mt-3 text-[17px] font-medium text-[#1F2937] sm:text-[18px]">
              Your application has been submitted successfully.
            </p>
            <p className="mt-3 text-[14px] leading-relaxed text-[#4B5563] sm:text-[15px]">
              Our CLOCHE team will review your documents and vendor profile. You will be notified once your vendor account is approved.
            </p>

            <div className="mt-8 flex justify-center">
              <Link
                href="/"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#0F4C45] px-8 py-3 text-[15px] font-semibold text-white shadow-[0_10px_24px_rgba(15,76,69,0.24)] transition-all hover:bg-[#0B3B2D]"
              >
                <span>Go to Home</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 border-t border-[#E5E7EB] pt-5 flex flex-col items-center gap-2">
              <img src="/logo.png" alt="CLOCHE" className="h-5 w-auto opacity-85" />
              <p className="font-display text-sm italic text-[#4B5563]">
                Thank you for joining the CLOCHE community!
              </p>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* ================= STEP 1 — SELECT YOUR BUSINESS CATEGORY ================= */}
          {draft.currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <div className="mb-2.5 flex items-center gap-2">
                  <img
                    src="/logo.png"
                    alt="CLOCHE"
                    className="h-6 w-auto object-contain"
                  />
                  <span className="font-display text-sm font-bold tracking-[0.08em] text-[#0F4C45]">
                    CLOCHE
                  </span>
                </div>
                <h2 className="font-display text-[26px] font-bold text-[#0F4C45] sm:text-[30px]">
                  Select Your Business Category
                </h2>
                <p className="mt-1 text-sm text-[#4B5563]">
                  Select the type of business you operate. We&apos;ll tailor the next steps to your business.
                </p>
              </div>

              {errors.categoryKey && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
                  {errors.categoryKey}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
                {STEP1_CATEGORIES.map((cat) => {
                  const isSelected = draft.categoryKey === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        setDraft((prev) => {
                          const switchingCategory =
                            Boolean(prev.categoryKey) && prev.categoryKey !== cat.key;
                          if (!switchingCategory) {
                            return {
                              ...prev,
                              categoryKey: cat.key,
                              customAttributes: {
                                ...prev.customAttributes,
                                packagesClearedByVendor: false,
                              },
                            };
                          }
                          // Reset category-scoped selections so unrelated fields from the previous category don't carry over
                          return {
                            ...prev,
                            categoryKey: cat.key,
                            specialties: [],
                            servicesOffered: [],
                            packages: [],
                            pricingNotes: "",
                            customAttributes: {
                              packagesClearedByVendor: false,
                            },
                          };
                        });
                        setDefaultPhotoTag("");
                        setErrors((prev) => {
                          const next = { ...prev };
                          delete next.categoryKey;
                          return next;
                        });
                      }}
                      className={`relative flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-2xl border px-2 py-3.5 text-center transition-all sm:min-h-[110px] sm:px-3 ${
                        isSelected
                          ? "border-2 border-[#0F4C45] bg-[#F0F6F4] shadow-[0_8px_20px_rgba(15,76,69,0.12)]"
                          : "border-[#E5E7EB] bg-[#FFFFFF] hover:border-[#C8A96A] hover:bg-[#F9FAFB]"
                      }`}
                    >
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#0F4C45] text-white shadow-xs"
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                      <span className={isSelected ? "text-[#0F4C45]" : "text-[#1F2937]"}>
                        {renderCategoryIcon(cat.iconKey, "h-6 w-6 sm:h-7 sm:w-7")}
                      </span>
                      <span
                        className={`text-[11.5px] leading-tight sm:text-[13px] ${
                          isSelected ? "font-semibold text-[#0F4C45]" : "font-medium text-[#1F2937]"
                        }`}
                      >
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col-reverse gap-3 pt-4 border-t border-[#E5E7EB] sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleStep1SaveAndExit}
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#D1D5DB] bg-white px-6 py-2.5 text-sm font-medium text-[#1F2937] transition-colors hover:border-[#0F4C45] hover:bg-[#F9FAFB] disabled:opacity-60"
                >
                  Save and Exit
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleStep1Continue}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0F4C45] px-8 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(15,76,69,0.22)] transition-all hover:bg-[#0B3B2D] disabled:opacity-60"
                >
                  <span>{saving ? "Saving..." : "Continue"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP 2 — BUSINESS DETAILS ================= */}
          {draft.currentStep === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-[26px] font-bold text-[#0F4C45] sm:text-[30px]">
                  Business Details
                </h2>
                <p className="mt-1 text-sm text-[#4B5563]">
                  {categoryConfig.businessDetails.subtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Business Name */}
                <div className={categoryConfig.businessDetails.leadPersonLabel ? "" : ""}>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]" htmlFor="reg-biz-name">
                    {categoryConfig.businessDetails.businessNameLabel} <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="reg-biz-name"
                    type="text"
                    value={draft.businessName}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, businessName: e.target.value }));
                      setErrors((prev) => ({ ...prev, businessName: "" }));
                    }}
                    placeholder={categoryConfig.businessDetails.businessNamePlaceholder}
                    className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none ${
                      errors.businessName ? "border-rose-400" : "border-[#D1D5DB] focus:border-[#0F4C45]"
                    }`}
                  />
                  {errors.businessName && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.businessName}</p>
                  )}
                </div>

                {/* Category-Specific Lead Contact / Director / Artist / Showroom Name */}
                {categoryConfig.businessDetails.leadPersonLabel && (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]" htmlFor="reg-lead-person">
                      {categoryConfig.businessDetails.leadPersonLabel}
                    </label>
                    <input
                      id="reg-lead-person"
                      type="text"
                      value={getCustomAttrStr("leadPersonName")}
                      onChange={(e) => setCustomAttr("leadPersonName", e.target.value)}
                      placeholder={categoryConfig.businessDetails.leadPersonPlaceholder || ""}
                      className="w-full rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F4C45] focus:outline-none"
                    />
                  </div>
                )}

                {/* Profile Title */}
                <div className={categoryConfig.businessDetails.leadPersonLabel ? "md:col-span-2" : ""}>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]" htmlFor="reg-prof-title">
                    {categoryConfig.businessDetails.profileTitleLabel} <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="reg-prof-title"
                    type="text"
                    value={draft.profileTitle}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, profileTitle: e.target.value }));
                      setErrors((prev) => ({ ...prev, profileTitle: "" }));
                    }}
                    placeholder={categoryConfig.businessDetails.profileTitlePlaceholder}
                    className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none ${
                      errors.profileTitle ? "border-rose-400" : "border-[#D1D5DB] focus:border-[#0F4C45]"
                    }`}
                  />
                  {errors.profileTitle && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.profileTitle}</p>
                  )}
                </div>

                {/* Business Description */}
                <div className="md:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]" htmlFor="reg-biz-desc">
                    Business description <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="reg-biz-desc"
                    rows={3}
                    maxLength={1000}
                    value={draft.businessDescription}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, businessDescription: e.target.value }));
                      setErrors((prev) => ({ ...prev, businessDescription: "" }));
                    }}
                    placeholder={categoryConfig.businessDetails.descriptionPlaceholder}
                    className={`w-full resize-none rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none ${
                      errors.businessDescription ? "border-rose-400" : "border-[#D1D5DB] focus:border-[#0F4C45]"
                    }`}
                  />
                  <div className="mt-1 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-rose-600">{errors.businessDescription || ""}</span>
                    <span className="text-[#6B7280]">{draft.businessDescription.length} / 1000</span>
                  </div>
                </div>

                {/* Location */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#1F2937]" htmlFor="reg-location">
                      Location <span className="text-rose-600">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setCustomLocationMode((prev) => !prev)}
                      className="text-[11px] font-semibold text-[#0F4C45] hover:underline"
                    >
                      {customLocationMode ? "Choose from list" : "Enter custom city"}
                    </button>
                  </div>
                  {customLocationMode ? (
                    <div className={`flex items-center gap-2 rounded-xl border bg-white px-3.5 ${errors.location ? "border-rose-400" : "border-[#D1D5DB] focus-within:border-[#0F4C45]"}`}>
                      <MapPin className="h-4 w-4 shrink-0 text-[#6B7280]" />
                      <input
                        id="reg-location"
                        type="text"
                        value={draft.location}
                        onChange={(e) => {
                          setDraft((prev) => ({ ...prev, location: e.target.value }));
                          setErrors((prev) => ({ ...prev, location: "" }));
                        }}
                        placeholder="e.g. Kochi, Kerala"
                        className="w-full bg-transparent py-2.5 text-sm text-[#111827] focus:outline-none"
                      />
                    </div>
                  ) : (
                    <div className={`relative flex items-center rounded-xl border bg-white ${errors.location ? "border-rose-400" : "border-[#D1D5DB] focus-within:border-[#0F4C45]"}`}>
                      <MapPin className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6B7280]" />
                      <select
                        id="reg-location"
                        value={draft.location}
                        onChange={(e) => {
                          setDraft((prev) => ({ ...prev, location: e.target.value }));
                          setErrors((prev) => ({ ...prev, location: "" }));
                        }}
                        className="w-full appearance-none bg-transparent py-2.5 pl-10 pr-9 text-sm text-[#111827] focus:outline-none"
                      >
                        <option value="">Select primary location</option>
                        {COMMON_LOCATIONS.map((loc) => (
                          <option key={loc} value={loc}>
                            {loc}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-[#6B7280]" />
                    </div>
                  )}
                  {errors.location && <p className="mt-1 text-xs font-medium text-rose-600">{errors.location}</p>}
                </div>

                {/* Service Area */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#1F2937]" htmlFor="reg-service-area">
                      Service area <span className="text-rose-600">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setCustomServiceAreaMode((prev) => !prev)}
                      className="text-[11px] font-semibold text-[#0F4C45] hover:underline"
                    >
                      {customServiceAreaMode ? "Choose from list" : "Enter custom area"}
                    </button>
                  </div>
                  {customServiceAreaMode ? (
                    <div className={`flex items-center gap-2 rounded-xl border bg-white px-3.5 ${errors.serviceArea ? "border-rose-400" : "border-[#D1D5DB] focus-within:border-[#0F4C45]"}`}>
                      <MapPin className="h-4 w-4 shrink-0 text-[#6B7280]" />
                      <input
                        id="reg-service-area"
                        type="text"
                        value={draft.serviceArea}
                        onChange={(e) => {
                          setDraft((prev) => ({ ...prev, serviceArea: e.target.value }));
                          setErrors((prev) => ({ ...prev, serviceArea: "" }));
                        }}
                        placeholder="e.g. Kochi - Ernakulam, Thrissur"
                        className="w-full bg-transparent py-2.5 text-sm text-[#111827] focus:outline-none"
                      />
                    </div>
                  ) : (
                    <div className={`relative flex items-center rounded-xl border bg-white ${errors.serviceArea ? "border-rose-400" : "border-[#D1D5DB] focus-within:border-[#0F4C45]"}`}>
                      <MapPin className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6B7280]" />
                      <select
                        id="reg-service-area"
                        value={draft.serviceArea}
                        onChange={(e) => {
                          setDraft((prev) => ({ ...prev, serviceArea: e.target.value }));
                          setErrors((prev) => ({ ...prev, serviceArea: "" }));
                        }}
                        className="w-full appearance-none bg-transparent py-2.5 pl-10 pr-9 text-sm text-[#111827] focus:outline-none"
                      >
                        <option value="">Select service area</option>
                        {COMMON_SERVICE_AREAS.map((area) => (
                          <option key={area} value={area}>
                            {area}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-[#6B7280]" />
                    </div>
                  )}
                  {errors.serviceArea && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.serviceArea}</p>
                  )}
                </div>

                {/* Years of Experience */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]" htmlFor="reg-exp">
                    Years of Experience <span className="text-rose-600">*</span>
                  </label>
                  <div className={`relative flex items-center rounded-xl border bg-white ${errors.yearsExperience ? "border-rose-400" : "border-[#D1D5DB] focus-within:border-[#0F4C45]"}`}>
                    <Calendar className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6B7280]" />
                    <select
                      id="reg-exp"
                      value={draft.yearsExperience}
                      onChange={(e) => {
                        setDraft((prev) => ({ ...prev, yearsExperience: e.target.value }));
                        setErrors((prev) => ({ ...prev, yearsExperience: "" }));
                      }}
                      className="w-full appearance-none bg-transparent py-2.5 pl-10 pr-9 text-sm text-[#111827] focus:outline-none"
                    >
                      <option value="">Select years of experience</option>
                      {categoryConfig.businessDetails.experienceOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-[#6B7280]" />
                  </div>
                  {errors.yearsExperience && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.yearsExperience}</p>
                  )}
                </div>

                {/* Specialties */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                    {categoryConfig.businessDetails.specialtiesLabel} <span className="text-rose-600">*</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {Array.from(
                      new Set([
                        ...categoryConfig.businessDetails.specialtyOptions,
                        ...draft.specialties,
                      ])
                    ).map((spec) => {
                      const active = draft.specialties.includes(spec);
                      return (
                        <button
                          key={spec}
                          type="button"
                          onClick={() => {
                            setDraft((prev) => ({
                              ...prev,
                              specialties: active
                                ? prev.specialties.filter((s) => s !== spec)
                                : [...prev.specialties, spec],
                            }));
                            setErrors((prev) => ({ ...prev, specialties: "" }));
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                            active
                              ? "border-[#0F4C45] bg-[#F0F6F4] text-[#0F4C45]"
                              : "border-[#D1D5DB] bg-white text-[#374151] hover:border-[#C8A96A]"
                          }`}
                        >
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded border ${
                              active
                                ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                                : "border-[#D1D5DB] bg-white"
                            }`}
                          >
                            {active && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                          <span>{spec}</span>
                        </button>
                      );
                    })}

                    {categoryConfig.businessDetails.allowCustomSpecialties && (
                      <button
                        type="button"
                        onClick={() => setShowCustomSpecialty((prev) => !prev)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#C8A96A] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F4C45] hover:bg-[#F3F4F6]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Specialty</span>
                      </button>
                    )}
                  </div>

                  {showCustomSpecialty && (
                    <div className="mt-2.5 flex gap-2">
                      <input
                        type="text"
                        value={customSpecialtyInput}
                        onChange={(e) => setCustomSpecialtyInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            const trimmed = customSpecialtyInput.trim();
                            if (trimmed && !draft.specialties.includes(trimmed)) {
                              setDraft((prev) => ({
                                ...prev,
                                specialties: [...prev.specialties, trimmed],
                              }));
                            }
                            setCustomSpecialtyInput("");
                            setShowCustomSpecialty(false);
                          }
                        }}
                        placeholder="Type custom specialty..."
                        className="flex-1 rounded-xl border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = customSpecialtyInput.trim();
                          if (trimmed && !draft.specialties.includes(trimmed)) {
                            setDraft((prev) => ({
                              ...prev,
                              specialties: [...prev.specialties, trimmed],
                            }));
                            setErrors((prev) => ({ ...prev, specialties: "" }));
                          }
                          setCustomSpecialtyInput("");
                          setShowCustomSpecialty(false);
                        }}
                        className="rounded-xl bg-[#0F4C45] px-3.5 py-1.5 text-xs font-semibold text-white"
                      >
                        Add
                      </button>
                    </div>
                  )}

                  {errors.specialties && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.specialties}</p>
                  )}
                </div>
              </div>

              {/* Category-Specific Structured Business Details Sections */}
              {categoryConfig.businessDetails.detailSections
                .filter((section) => {
                  if (draft.categoryKey === "photographer" && section.id === "videography-details") {
                    const scope = String(draft.customAttributes?.mediaServiceScope || "");
                    return scope === "Videography" || scope === "Both Photography and Videography";
                  }
                  return true;
                })
                .map((section) => {
                  if (draft.categoryKey === "photographer" && section.id === "service-scope") {
                    const scopeVal = String(draft.customAttributes?.mediaServiceScope || "");
                    return (
                      <div
                        key={section.id}
                        className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-4 sm:p-5"
                      >
                        <div className="mb-3">
                          <h3 className="font-display text-lg font-bold text-[#0F4C45]">
                            What services do you offer?
                          </h3>
                          <p className="text-xs text-[#4B5563]">
                            Select Photography, Videography, or Both Photography and Videography. Videography details remain completely optional for Photography-only studios.
                          </p>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                          {[
                            "Photography",
                            "Videography",
                            "Both Photography and Videography",
                          ].map((opt) => {
                            const selected = scopeVal === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => setCustomAttr("mediaServiceScope", opt)}
                                className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition-all ${
                                  selected
                                    ? "border-2 border-[#0F4C45] bg-[#F0F6F4] text-[#0F4C45] shadow-xs"
                                    : "border-[#D1D5DB] bg-white text-[#1F2937] hover:border-[#0F4C45]"
                                }`}
                              >
                                <span>{opt}</span>
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                    selected
                                      ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                                      : "border-[#D1D5DB] bg-white"
                                  }`}
                                >
                                  {selected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={section.id}
                      className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-4 sm:p-5"
                    >
                      <div className="mb-3">
                        <h3 className="font-display text-lg font-bold text-[#0F4C45]">
                          {section.title}
                        </h3>
                        {section.subtitle && (
                          <p className="text-xs text-[#4B5563]">{section.subtitle}</p>
                        )}
                      </div>
                      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                        {section.fields.map((field) => renderCategoryCustomField(field, `reg-${section.id}`))}
                      </div>
                    </div>
                  );
                })}

              {/* Category-Specific Capabilities / Facilities / Deliverables / Customisation Chips */}
              {categoryConfig.businessDetails.capabilityGroups
                .filter((group) => {
                  if (draft.categoryKey === "photographer" && group.id === "videographyOfferings") {
                    const scope = String(draft.customAttributes?.mediaServiceScope || "");
                    return scope === "Videography" || scope === "Both Photography and Videography";
                  }
                  return true;
                })
                .map((group) => {
                const selectedItems = getCustomAttrList(group.id);
                const allOptions = Array.from(new Set([...group.options, ...selectedItems]));
                const isAddingCustom = activeCapInputGroup === group.id;
                return (
                  <div
                    key={group.id}
                    className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-4 sm:p-5"
                  >
                    <div className="mb-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F4C45]">
                        {group.title}
                      </h3>
                      {group.subtitle && (
                        <p className="mt-0.5 text-xs text-[#4B5563]">{group.subtitle}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {allOptions.map((opt) => {
                        const active = selectedItems.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setCustomAttr(
                                group.id,
                                active
                                  ? selectedItems.filter((item) => item !== opt)
                                  : [...selectedItems, opt]
                              )
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                              active
                                ? "border-[#0F4C45] bg-[#F0F6F4] text-[#0F4C45]"
                                : "border-[#D1D5DB] bg-white text-[#374151] hover:border-[#C8A96A]"
                            }`}
                          >
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded border ${
                                active
                                  ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                                  : "border-[#D1D5DB] bg-white"
                              }`}
                            >
                              {active && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}

                      {group.allowCustom && (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveCapInputGroup(isAddingCustom ? null : group.id)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#C8A96A] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F4C45] hover:bg-[#F3F4F6]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Other</span>
                        </button>
                      )}
                    </div>

                    {isAddingCustom && (
                      <div className="mt-2.5 flex max-w-md gap-2">
                        <input
                          type="text"
                          value={customCapInputs[group.id] || ""}
                          onChange={(e) =>
                            setCustomCapInputs((prev) => ({ ...prev, [group.id]: e.target.value }))
                          }
                          placeholder={`Add custom ${group.title.toLowerCase()}...`}
                          className="flex-1 rounded-xl border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs focus:border-[#0F4C45] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = (customCapInputs[group.id] || "").trim();
                            if (val && !selectedItems.includes(val)) {
                              setCustomAttr(group.id, [...selectedItems, val]);
                            }
                            setCustomCapInputs((prev) => ({ ...prev, [group.id]: "" }));
                            setActiveCapInputGroup(null);
                          }}
                          className="rounded-xl bg-[#0F4C45] px-3.5 py-1.5 text-xs font-semibold text-white"
                        >
                          Add
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Buttons */}
              <div className="flex flex-col-reverse gap-3 pt-4 border-t border-[#E5E7EB] sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => navigateToStep(1)}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-6 py-2.5 text-sm font-medium text-[#1F2937] hover:border-[#0F4C45]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveDraftClick}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-6 py-2.5 text-sm font-medium text-[#1F2937] hover:border-[#0F4C45] disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    <span>Save as Draft</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleStep2Continue}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0F4C45] px-7 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(15,76,69,0.22)] hover:bg-[#0B3B2D] disabled:opacity-60"
                  >
                    <span>{saving ? "Saving..." : "Save & Continue"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 3 — SERVICES & PRICING ================= */}
          {draft.currentStep === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-[26px] font-bold text-[#0F4C45] sm:text-[30px]">
                  Services &amp; Pricing
                </h2>
                <p className="mt-1 text-sm text-[#4B5563]">
                  {categoryConfig.servicesAndPricing.subtitle}
                </p>
              </div>

              {/* Services Offered */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-[#1F2937]">
                  {categoryConfig.servicesAndPricing.servicesLabel} <span className="text-rose-600">*</span>
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from(
                    new Set([
                      ...categoryConfig.servicesAndPricing.serviceOptions
                        .filter((s) => {
                          if (draft.categoryKey !== "photographer") return true;
                          const scope = String(draft.customAttributes?.mediaServiceScope || "");
                          if (scope !== "Photography") return true;
                          const pureVideoServices = new Set([
                            "Wedding Films",
                            "Cinematic Wedding Videos",
                            "Highlight Videos",
                            "Full Wedding Coverage",
                            "Pre-wedding Films",
                          ]);
                          return !pureVideoServices.has(s.label);
                        })
                        .map((s) => s.label),
                      ...draft.servicesOffered,
                    ])
                  ).map((label) => {
                    const optMeta = categoryConfig.servicesAndPricing.serviceOptions.find(
                      (s) => s.label === label
                    );
                    const selected = draft.servicesOffered.includes(label);
                    return (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setDraft((prev) => ({
                            ...prev,
                            servicesOffered: selected
                              ? prev.servicesOffered.filter((s) => s !== label)
                              : [...prev.servicesOffered, label],
                          }));
                          setErrors((prev) => ({ ...prev, servicesOffered: "" }));
                        }}
                        className={`flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                          selected
                            ? "border-[#0F4C45] bg-[#F0F6F4] shadow-xs"
                            : "border-[#D1D5DB] bg-white hover:border-[#C8A96A]"
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {renderServiceIcon(optMeta?.icon || "camera")}
                          <span className="truncate text-[13px] font-medium text-[#111827]">
                            {label}
                          </span>
                        </span>
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            selected
                              ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                              : "border-[#D1D5DB] bg-white"
                          }`}
                        >
                          {selected && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {categoryConfig.servicesAndPricing.allowCustomServices && (
                  <div className="mt-2.5">
                    {!showCustomService ? (
                      <button
                        type="button"
                        onClick={() => setShowCustomService(true)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-4 py-1.5 text-xs font-semibold text-[#0F4C45] hover:border-[#0F4C45]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add More</span>
                      </button>
                    ) : (
                      <div className="flex max-w-md gap-2">
                        <input
                          type="text"
                          value={customServiceInput}
                          onChange={(e) => setCustomServiceInput(e.target.value)}
                          placeholder="Add a custom service..."
                          className="flex-1 rounded-xl border border-[#D1D5DB] bg-white px-3 py-2 text-xs focus:border-[#0F4C45] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = customServiceInput.trim();
                            if (val && !draft.servicesOffered.includes(val)) {
                              setDraft((prev) => ({
                                ...prev,
                                servicesOffered: [...prev.servicesOffered, val],
                              }));
                              setErrors((prev) => ({ ...prev, servicesOffered: "" }));
                            }
                            setCustomServiceInput("");
                            setShowCustomService(false);
                          }}
                          className="rounded-xl bg-[#0F4C45] px-4 py-2 text-xs font-semibold text-white"
                        >
                          Add
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {errors.servicesOffered && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.servicesOffered}</p>
                )}
              </div>

              {/* Starting Price & Category Rate Guide */}
              <div className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]" htmlFor="reg-start-price">
                      {categoryConfig.servicesAndPricing.startingPriceLabel}{" "}
                      {categoryConfig.servicesAndPricing.startingPriceRequired && (
                        <span className="text-rose-600">*</span>
                      )}
                    </label>
                    <div className="flex items-center rounded-xl border border-[#D1D5DB] bg-white px-3.5 focus-within:border-[#0F4C45]">
                      <span className="mr-1.5 text-sm font-semibold text-[#4B5563]">₹</span>
                      <input
                        id="reg-start-price"
                        type="text"
                        inputMode="numeric"
                        value={draft.startingPrice}
                        onChange={(e) => {
                          setDraft((prev) => ({
                            ...prev,
                            startingPrice: e.target.value.replace(/[^\d]/g, ""),
                          }));
                          setErrors((prev) => ({ ...prev, startingPrice: "" }));
                        }}
                        placeholder={
                          draft.packages.length > 0
                            ? String(
                                Math.min(
                                  ...draft.packages.map((p) => Number(p.price) || 45000)
                                )
                              )
                            : categoryConfig.servicesAndPricing.startingPricePlaceholder
                        }
                        className="w-full bg-transparent py-2.5 text-sm text-[#111827] focus:outline-none"
                      />
                    </div>
                    {errors.startingPrice && (
                      <p className="mt-1 text-xs font-medium text-rose-600">{errors.startingPrice}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]" htmlFor="reg-pricing-notes">
                      {categoryConfig.servicesAndPricing.pricingNotesLabel}
                    </label>
                    <input
                      id="reg-pricing-notes"
                      type="text"
                      value={draft.pricingNotes}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, pricingNotes: e.target.value }))
                      }
                      placeholder={categoryConfig.servicesAndPricing.pricingNotesPlaceholder}
                      className="w-full rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F4C45] focus:outline-none"
                    />
                  </div>
                </div>

                {categoryConfig.servicesAndPricing.rateGuideFields &&
                  categoryConfig.servicesAndPricing.rateGuideFields.length > 0 && (
                    <div className="grid grid-cols-1 gap-3.5 border-t border-[#E5E7EB] pt-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      {categoryConfig.servicesAndPricing.rateGuideFields.map((field) =>
                        renderCategoryCustomField(field, "reg-rate")
                      )}
                    </div>
                  )}
              </div>

              {/* Packages / Products / Spaces Grid */}
              {categoryConfig.servicesAndPricing.packagesEnabled && (
                <div>
                  <div className="mb-2 flex items-end justify-between">
                    <div>
                      <label className="block text-xs font-semibold text-[#1F2937]">
                        {categoryConfig.servicesAndPricing.packagesLabel} <span className="text-rose-600">*</span>
                      </label>
                      <p className="text-xs text-[#4B5563]">
                        {categoryConfig.servicesAndPricing.packagesHelpText}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {draft.packages.map((pkg) => {
                      const structuredSpecs = formatPackageDetailSummary(pkg, draft.categoryKey);
                      return (
                      <div
                        key={pkg.id}
                        className={`relative flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                          pkg.isPopular
                            ? "border-[#0F4C45] bg-[#F0F6F4] shadow-sm"
                            : "border-[#E5E7EB] bg-white"
                        }`}
                      >
                        <div className="mb-2 flex flex-wrap items-center gap-1.5">
                          {pkg.isPopular && (
                            <span className="inline-block w-fit rounded-full bg-[#0F4C45] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                              Popular
                            </span>
                          )}
                          {pkg.details?.collectionSide && (
                            <span className="inline-block w-fit rounded-full border border-[#C8A96A] bg-[#FFFFFF] px-2.5 py-0.5 text-[10px] font-semibold text-[#0F4C45]">
                              {String(pkg.details.collectionSide)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <h3 className="font-display text-lg font-bold text-[#111827]">
                              {pkg.name}
                            </h3>
                            <p className="mt-0.5 font-sans text-xl font-bold text-[#0F4C45]">
                              {formatInr(pkg.price)}
                            </p>
                            {pkg.description && (
                              <p className="mt-1 line-clamp-2 text-xs text-[#4B5563]">
                                {pkg.description}
                              </p>
                            )}
                            {(structuredSpecs.length > 0 || pkg.inclusions.length > 0) && (
                              <ul className="mt-2.5 space-y-1">
                                {structuredSpecs.slice(0, 5).map((specLine, idx) => (
                                  <li
                                    key={`spec-${idx}`}
                                    className="flex items-start gap-1.5 text-xs font-medium text-[#0F4C45]"
                                  >
                                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F4C45]" />
                                    <span>{specLine}</span>
                                  </li>
                                ))}
                                {pkg.inclusions.map((inc, idx) => (
                                  <li
                                    key={`inc-${idx}`}
                                    className="flex items-start gap-1.5 text-xs text-[#1F2937]"
                                  >
                                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F4C45]" />
                                    <span>{inc}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          {pkg.previewImage && (
                            <img
                              src={pkg.previewImage}
                              alt={pkg.name}
                              className="h-20 w-24 shrink-0 rounded-xl object-cover border border-[#E5E7EB]"
                            />
                          )}
                        </div>

                        <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#F3F4F6] pt-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPackage(pkg);
                              setIsPackageModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:border-[#0F4C45] hover:text-[#0F4C45]"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDraft((prev) => {
                                const nextPkgs = prev.packages.filter((item) => item.id !== pkg.id);
                                return {
                                  ...prev,
                                  packages: nextPkgs,
                                  customAttributes: {
                                    ...prev.customAttributes,
                                    packagesClearedByVendor: nextPkgs.length === 0,
                                  },
                                };
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        setEditingPackage(null);
                        setIsPackageModalOpen(true);
                      }}
                      className="flex min-h-[168px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#D1D5DB] bg-[#FFFFFF] p-6 text-center text-[#0F4C45] transition-colors hover:border-[#0F4C45] hover:bg-[#F9FAFB]"
                    >
                      <Plus className="h-6 w-6" />
                      <span className="text-sm font-semibold">
                        Add {categoryConfig.servicesAndPricing.packageEntitySingular}
                      </span>
                    </button>
                  </div>

                  {errors.packages && (
                    <p className="mt-2 text-xs font-medium text-rose-600">{errors.packages}</p>
                  )}
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex flex-col-reverse gap-3 pt-4 border-t border-[#E5E7EB] sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => navigateToStep(2)}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-6 py-2.5 text-sm font-medium text-[#1F2937] hover:border-[#0F4C45]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveDraftClick}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-6 py-2.5 text-sm font-medium text-[#1F2937] hover:border-[#0F4C45] disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    <span>Save as Draft</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleStep3Continue}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0F4C45] px-7 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(15,76,69,0.22)] hover:bg-[#0B3B2D] disabled:opacity-60"
                  >
                    <span>{saving ? "Saving..." : "Save & Continue"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 4 — UPLOAD PORTFOLIO ================= */}
          {draft.currentStep === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-[26px] font-bold text-[#0F4C45] sm:text-[30px]">
                  Upload Portfolio
                </h2>
                <p className="mt-1 text-sm text-[#4B5563]">
                  Showcase your work and give couples a glimpse of your style.
                </p>
              </div>

              {/* Cover Photo */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-[#1F2937]">
                  Cover Photo <span className="text-rose-600">*</span>
                </label>

                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => handleCoverUpload(e.target.files?.[0])}
                />

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setCoverDragOver(true);
                    }}
                    onDragLeave={() => setCoverDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setCoverDragOver(false);
                      handleCoverUpload(e.dataTransfer.files?.[0]);
                    }}
                    onClick={() => coverInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        coverInputRef.current?.click();
                      }
                    }}
                    className={`flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
                      coverDragOver
                        ? "border-[#0F4C45] bg-[#F0F6F4]"
                        : "border-[#D1D5DB] bg-[#FFFFFF] hover:border-[#0F4C45]"
                    }`}
                  >
                    {isUploading("cover") ? (
                      <Loader2 className="h-7 w-7 animate-spin text-[#0F4C45]" />
                    ) : (
                      <UploadCloud className="h-7 w-7 text-[#0F4C45]" />
                    )}
                    <p className="mt-2 text-sm font-medium text-[#1F2937]">
                      Drag and drop your cover photo here
                    </p>
                    <p className="text-xs text-[#4B5563]">
                      or <span className="font-semibold text-[#0F4C45] underline">Browse Files</span>
                    </p>
                    <p className="mt-1.5 text-[11px] text-[#6B7280]">
                      {categoryConfig.portfolio.coverRecommendation} | JPG, JPEG, PNG
                    </p>
                  </div>

                  {draft.coverPhoto?.url ? (
                    <div className="relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
                      <img
                        src={draft.coverPhoto.url}
                        alt="Cover preview"
                        className="h-44 w-full object-cover"
                      />
                      <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => coverInputRef.current?.click()}
                          className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#0F4C45] shadow-sm hover:bg-white"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, coverPhoto: null }))}
                          aria-label="Remove cover photo"
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-rose-600 shadow-sm hover:bg-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex min-h-[140px] items-center justify-center rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] text-xs text-[#6B7280]">
                      Cover photo preview will appear here
                    </div>
                  )}
                </div>

                {errors.coverPhoto && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.coverPhoto}</p>
                )}
              </div>

              {/* Gallery Photos */}
              <div>
                <div className="mb-2 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Gallery Photos <span className="text-rose-600">*</span>
                  </label>
                  {categoryConfig.portfolio.photoCategories.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-[#6B7280]">Tag uploads as:</span>
                      <select
                        value={defaultPhotoTag}
                        onChange={(e) => setDefaultPhotoTag(e.target.value)}
                        aria-label="Default portfolio category tag"
                        className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F4C45] focus:border-[#0F4C45] focus:outline-none"
                      >
                        <option value="">General ({categoryConfig.displayName})</option>
                        {categoryConfig.portfolio.photoCategories.map((tag) => (
                          <option key={tag} value={tag}>
                            {tag}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {categoryConfig.portfolio.photoCategories.length > 0 && (
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {categoryConfig.portfolio.photoCategories.map((tag) => {
                      const isPicked = defaultPhotoTag === tag;
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setDefaultPhotoTag(isPicked ? "" : tag)}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                            isPicked
                              ? "border-[#0F4C45] bg-[#F0F6F4] text-[#0F4C45]"
                              : "border-[#E5E7EB] bg-[#FFFFFF] text-[#4B5563] hover:border-[#0F4C45]"
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                )}

                <input
                  ref={galleryInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/jpg,image/png,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => e.target.files && handleGalleryUpload(e.target.files)}
                />

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setGalleryDragOver(true);
                    }}
                    onDragLeave={() => setGalleryDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setGalleryDragOver(false);
                      handleGalleryUpload(e.dataTransfer.files);
                    }}
                    onClick={() => galleryInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        galleryInputRef.current?.click();
                      }
                    }}
                    className={`lg:col-span-5 flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-4 text-center transition-colors ${
                      galleryDragOver
                        ? "border-[#0F4C45] bg-[#F0F6F4]"
                        : "border-[#D1D5DB] bg-[#FFFFFF] hover:border-[#0F4C45]"
                    }`}
                  >
                    {isUploading("gallery") ? (
                      <Loader2 className="h-7 w-7 animate-spin text-[#0F4C45]" />
                    ) : (
                      <UploadCloud className="h-7 w-7 text-[#0F4C45]" />
                    )}
                    <p className="mt-1.5 text-sm font-medium text-[#1F2937]">
                      Drag and drop photos here
                    </p>
                    <p className="text-xs text-[#4B5563]">
                      or <span className="font-semibold text-[#0F4C45] underline">Browse Files</span>
                    </p>
                    <p className="mt-1 text-[11px] text-[#6B7280]">
                      Supported formats: JPG, JPEG, PNG | Max size: 5 MB each
                    </p>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                    {draft.galleryPhotos.map((photo) => (
                      <div
                        key={photo.id}
                        className="group relative aspect-square overflow-hidden rounded-xl border border-[#E5E7EB] bg-white"
                      >
                        <img
                          src={photo.url}
                          alt={photo.name || "Portfolio photo"}
                          className="h-full w-full object-cover"
                        />
                        {categoryConfig.portfolio.photoCategories.length > 0 && (
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/40 to-transparent px-1.5 pb-1 pt-3">
                            <select
                              value={photo.categoryTag || ""}
                              onChange={(e) => {
                                const nextTag = e.target.value;
                                setDraft((prev) => ({
                                  ...prev,
                                  galleryPhotos: prev.galleryPhotos.map((p) =>
                                    p.id === photo.id ? { ...p, categoryTag: nextTag || undefined } : p
                                  ),
                                }));
                              }}
                              aria-label="Photo category tag"
                              className="w-full truncate rounded bg-white/90 px-1 py-0.5 text-[10px] font-semibold text-[#0F4C45] focus:outline-none"
                            >
                              <option value="">General</option>
                              {categoryConfig.portfolio.photoCategories.map((tag) => (
                                <option key={tag} value={tag}>
                                  {tag}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              galleryPhotos: prev.galleryPhotos.filter((p) => p.id !== photo.id),
                            }))
                          }
                          aria-label={`Remove ${photo.name || "photo"}`}
                          className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-[#1F2937] shadow-sm hover:text-rose-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}

                    {draft.galleryPhotos.length < categoryConfig.portfolio.maxGalleryPhotos && (
                      <button
                        type="button"
                        onClick={() => galleryInputRef.current?.click()}
                        className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-[#D1D5DB] bg-[#FFFFFF] text-xs font-semibold text-[#0F4C45] transition-colors hover:border-[#0F4C45] hover:bg-[#F3F4F6]"
                      >
                        <Plus className="h-5 w-5" />
                        <span>Add More</span>
                      </button>
                    )}
                  </div>
                </div>

                {errors.galleryPhotos && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.galleryPhotos}</p>
                )}
              </div>

              {/* Optional Video Link */}
              {categoryConfig.portfolio.supportsVideoLink && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]" htmlFor="reg-video-link">
                    {categoryConfig.portfolio.videoLabel}
                  </label>
                  <div
                    className={`flex items-center gap-2.5 rounded-xl border bg-white px-3.5 ${
                      errors.videoLink
                        ? "border-rose-400"
                        : "border-[#D1D5DB] focus-within:border-[#0F4C45]"
                    }`}
                  >
                    <Play className="h-4 w-4 shrink-0 text-[#0F4C45]" />
                    <input
                      id="reg-video-link"
                      type="url"
                      value={draft.videoLink}
                      onChange={(e) => {
                        setDraft((prev) => ({ ...prev, videoLink: e.target.value }));
                        setErrors((prev) => ({ ...prev, videoLink: "" }));
                      }}
                      placeholder={categoryConfig.portfolio.videoPlaceholder}
                      className="w-full bg-transparent py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[#6B7280]">
                    Add a video of your work, if available.
                  </p>
                  {errors.videoLink && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.videoLink}</p>
                  )}
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex flex-col-reverse gap-3 pt-4 border-t border-[#E5E7EB] sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => navigateToStep(3)}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-6 py-2.5 text-sm font-medium text-[#1F2937] hover:border-[#0F4C45]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveDraftClick}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-6 py-2.5 text-sm font-medium text-[#1F2937] hover:border-[#0F4C45] disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    <span>Save as Draft</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving || hasActiveUploads}
                    onClick={handleStep4Continue}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0F4C45] px-8 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(15,76,69,0.22)] hover:bg-[#0B3B2D] disabled:opacity-60"
                  >
                    <span>{saving ? "Saving..." : "Continue"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 5 — IDENTITY VERIFICATION ================= */}
          {draft.currentStep === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-[26px] font-bold text-[#0F4C45] sm:text-[30px]">
                  Identity Verification
                </h2>
                <p className="mt-1 text-sm text-[#4B5563]">
                  Help us verify your business identity.
                </p>
              </div>

              <input
                ref={businessDocInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                className="hidden"
                onChange={(e) => handleDocumentUpload(e.target.files?.[0], "businessProof")}
              />
              <input
                ref={ownerIdInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                className="hidden"
                onChange={(e) => handleDocumentUpload(e.target.files?.[0], "ownerIdProof")}
              />

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {/* Business Proof */}
                <div className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-5">
                  <div className="mb-3">
                    <h3 className="text-sm font-bold text-[#111827]">
                      Business Proof <span className="text-rose-600">*</span>
                    </h3>
                    <p className="mt-0.5 text-xs text-[#4B5563]">
                      {categoryConfig.verification?.businessProofHint ||
                        "Upload Business Registration Certificate, GST Certificate, Trade License or applicable business proof."}
                    </p>
                  </div>

                  {draft.businessProof?.url ? (
                    <div className="rounded-xl border border-[#C8DCD6] bg-white p-3.5">
                      <div className="flex items-center gap-3">
                        {draft.businessProof.mimeType?.startsWith("image/") ? (
                          <img
                            src={draft.businessProof.url}
                            alt={draft.businessProof.name}
                            className="h-12 w-12 rounded-lg object-cover border border-[#E5E7EB]"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#F0F6F4] text-[#0F4C45]">
                            <FileText className="h-6 w-6" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[#111827]">
                            {draft.businessProof.name}
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#0F4C45]">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Uploaded securely
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => businessDocInputRef.current?.click()}
                          className="rounded-lg border border-[#D1D5DB] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F4C45] hover:bg-[#F3F4F6]"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, businessProof: null }))}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => businessDocInputRef.current?.click()}
                      className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#D1D5DB] bg-white px-4 py-6 text-center transition-colors hover:border-[#0F4C45]"
                    >
                      {isUploading("businessProof") ? (
                        <Loader2 className="h-6 w-6 animate-spin text-[#0F4C45]" />
                      ) : (
                        <UploadCloud className="h-6 w-6 text-[#0F4C45]" />
                      )}
                      <span className="text-xs font-semibold text-[#0F4C45]">
                        Upload Business Proof
                      </span>
                      <span className="text-[11px] text-[#6B7280]">
                        PDF, JPG, JPEG, PNG (Max 10 MB)
                      </span>
                    </button>
                  )}

                  {errors.businessProof && (
                    <p className="mt-2 text-xs font-medium text-rose-600">{errors.businessProof}</p>
                  )}
                </div>

                {/* Owner ID Proof */}
                <div className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-5">
                  <div className="mb-3">
                    <h3 className="text-sm font-bold text-[#111827]">
                      Owner ID Proof <span className="text-rose-600">*</span>
                    </h3>
                    <p className="mt-0.5 text-xs text-[#4B5563]">
                      Upload applicable owner identity document (Aadhaar Card, PAN Card, Passport or Driving Licence).
                    </p>
                  </div>

                  {draft.ownerIdProof?.url ? (
                    <div className="rounded-xl border border-[#C8DCD6] bg-white p-3.5">
                      <div className="flex items-center gap-3">
                        {draft.ownerIdProof.mimeType?.startsWith("image/") ? (
                          <img
                            src={draft.ownerIdProof.url}
                            alt={draft.ownerIdProof.name}
                            className="h-12 w-12 rounded-lg object-cover border border-[#E5E7EB]"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#F0F6F4] text-[#0F4C45]">
                            <FileCheck2 className="h-6 w-6" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[#111827]">
                            {draft.ownerIdProof.name}
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#0F4C45]">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Uploaded securely
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => ownerIdInputRef.current?.click()}
                          className="rounded-lg border border-[#D1D5DB] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F4C45] hover:bg-[#F3F4F6]"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, ownerIdProof: null }))}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => ownerIdInputRef.current?.click()}
                      className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#D1D5DB] bg-white px-4 py-6 text-center transition-colors hover:border-[#0F4C45]"
                    >
                      {isUploading("ownerIdProof") ? (
                        <Loader2 className="h-6 w-6 animate-spin text-[#0F4C45]" />
                      ) : (
                        <UploadCloud className="h-6 w-6 text-[#0F4C45]" />
                      )}
                      <span className="text-xs font-semibold text-[#0F4C45]">
                        Upload Owner ID Proof
                      </span>
                      <span className="text-[11px] text-[#6B7280]">
                        PDF, JPG, JPEG, PNG (Max 10 MB)
                      </span>
                    </button>
                  )}

                  {errors.ownerIdProof && (
                    <p className="mt-2 text-xs font-medium text-rose-600">{errors.ownerIdProof}</p>
                  )}
                </div>
              </div>

              {/* Exact Privacy Assurance Notice */}
              <div className="flex items-start gap-3 rounded-2xl border border-[#C8DCD6] bg-[#F0F6F4] px-4 py-3.5 text-xs leading-relaxed text-[#0F4C45]">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0F4C45]" />
                <p>
                  Your documents are securely stored and used only for verification purposes. They will not be displayed publicly on your vendor profile.
                </p>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-col-reverse gap-3 pt-4 border-t border-[#E5E7EB] sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => navigateToStep(4)}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-6 py-2.5 text-sm font-medium text-[#1F2937] hover:border-[#0F4C45]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveDraftClick}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-6 py-2.5 text-sm font-medium text-[#1F2937] hover:border-[#0F4C45] disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    <span>Save as Draft</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving || hasActiveUploads}
                    onClick={handleStep5Continue}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0F4C45] px-7 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(15,76,69,0.22)] hover:bg-[#0B3B2D] disabled:opacity-60"
                  >
                    <span>{saving ? "Saving..." : "Submit Documents"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 6 — PROFILE PREVIEW ================= */}
          {draft.currentStep === 6 && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-[26px] font-bold text-[#0F4C45] sm:text-[30px]">
                    Profile Preview
                  </h2>
                  <p className="mt-1 text-sm text-[#4B5563]">
                    Here&apos;s how your profile will appear on Cloche. Please review and make sure everything looks perfect.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigateToStep(2)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-4 py-2 text-xs font-semibold text-[#1F2937] hover:border-[#0F4C45]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit Details</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToStep(4)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-4 py-2 text-xs font-semibold text-[#1F2937] hover:border-[#0F4C45]"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>Edit Photos</span>
                  </button>
                </div>
              </div>

              {/* Dynamic Preview Card (100% from saved vendor state) */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Main Storefront Card */}
                <div className="lg:col-span-8 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs">
                  {/* Cover Banner */}
                  <div className="relative h-40 w-full bg-[#F3F4F6] sm:h-48">
                    {draft.coverPhoto?.url ? (
                      <img
                        src={draft.coverPhoto.url}
                        alt={`${draft.businessName || "Vendor"} cover`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-[#6B7280]">
                        No cover photo uploaded yet
                      </div>
                    )}
                  </div>

                  <div className="relative px-5 pb-5 pt-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                      <div className="-mt-12 flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full border-4 border-white bg-[#FFFFFF] shadow-md">
                        <img src="/logo.png" alt="CLOCHE" className="h-7 w-auto" />
                        <span className="mt-0.5 font-display text-[9px] font-bold tracking-wider text-[#0F4C45]">
                          CLOCHE
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-2xl font-bold text-[#0F4C45]">
                          {draft.businessName || "Your Business Name"}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5EEEB] px-2.5 py-0.5 text-xs font-semibold text-[#0F4C45]">
                            {selectedCategoryCard && renderCategoryIcon(selectedCategoryCard.iconKey, "h-3.5 w-3.5")}
                            <span>{selectedCategoryCard?.label || "Vendor"}</span>
                          </span>
                          {draft.profileTitle && (
                            <span className="text-xs font-medium text-[#4B5563]">
                              {draft.profileTitle}
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#374151]">
                          {draft.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-[#0F4C45]" />
                              {draft.location}
                            </span>
                          )}
                          {computedPreviewStartingPrice && (
                            <span className="font-semibold text-[#0F4C45]">
                              Starting from {computedPreviewStartingPrice}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {draft.businessDescription && (
                      <div className="mt-4">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#6B7280] lg:hidden">
                          About Us
                        </h4>
                        <p className="mt-1 text-xs leading-relaxed text-[#374151] sm:text-[13px]">
                          {draft.businessDescription}
                        </p>
                      </div>
                    )}

                    {(draft.specialties.length > 0 || draft.serviceArea || draft.yearsExperience || getCustomAttrStr("leadPersonName")) && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {getCustomAttrStr("leadPersonName") && (
                          <span className="rounded-full border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
                            Lead: {getCustomAttrStr("leadPersonName")}
                          </span>
                        )}
                        {draft.yearsExperience && (
                          <span className="rounded-full border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
                            {draft.yearsExperience} experience
                          </span>
                        )}
                        {draft.serviceArea && (
                          <span className="rounded-full border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
                            Serves: {draft.serviceArea}
                          </span>
                        )}
                        {draft.specialties.map((spec) => (
                          <span
                            key={spec}
                            className="rounded-full border border-[#C8DCD6] bg-[#F0F6F4] px-2.5 py-0.5 text-[11px] font-medium text-[#0F4C45]"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Category-Specific Specs & Capabilities Summary */}
                    {(categoryConfig.businessDetails.detailSections.some((sec) =>
                      sec.fields.some((f) => Boolean(getCustomAttrStr(f.id)))
                    ) ||
                      categoryConfig.businessDetails.capabilityGroups.some(
                        (g) => getCustomAttrList(g.id).length > 0
                      )) && (
                      <div className="mt-4 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-3.5 space-y-2.5">
                        <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
                          {categoryConfig.businessDetails.detailSections.flatMap((sec) =>
                            sec.fields
                              .filter((f) => Boolean(getCustomAttrStr(f.id)))
                              .map((f) => (
                                <div key={f.id} className="text-xs">
                                  <span className="font-semibold text-[#4B5563]">{f.label}: </span>
                                  <span className="text-[#111827]">{getCustomAttrStr(f.id)}</span>
                                </div>
                              ))
                          )}
                        </div>
                        {categoryConfig.businessDetails.capabilityGroups.map((g) => {
                          const items = getCustomAttrList(g.id);
                          if (items.length === 0) return null;
                          return (
                            <div key={g.id} className="pt-1">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C45]">
                                {g.title}:{" "}
                              </span>
                              <span className="text-xs text-[#374151]">{items.join(" • ")}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Gallery Strip */}
                    {draft.galleryPhotos.length > 0 && (
                      <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-5">
                        {draft.galleryPhotos.slice(0, 4).map((photo) => (
                          <div
                            key={photo.id}
                            className="relative aspect-square overflow-hidden rounded-xl border border-[#E5E7EB]"
                          >
                            <img
                              src={photo.url}
                              alt={photo.name || "Portfolio gallery"}
                              className="h-full w-full object-cover"
                            />
                            {photo.categoryTag && (
                              <span className="absolute inset-x-1 bottom-1 truncate rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-medium text-white">
                                {photo.categoryTag}
                              </span>
                            )}
                          </div>
                        ))}
                        {draft.galleryPhotos.length > 4 && (
                          <div className="flex aspect-square items-center justify-center rounded-xl bg-[#4B5563] text-sm font-bold text-white">
                            +{draft.galleryPhotos.length - 4}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Services Offered & Packages */}
                <div className="lg:col-span-4 space-y-4">
                  <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
                    <h4 className="font-display text-lg font-bold text-[#0F4C45]">
                      {categoryConfig.servicesAndPricing.servicesLabel}
                    </h4>
                    {draft.servicesOffered.length > 0 ? (
                      <ul className="mt-2.5 space-y-2">
                        {draft.servicesOffered.map((svc) => (
                          <li key={svc} className="flex items-center gap-2 text-xs font-medium text-[#1F2937]">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F4C45]" />
                            <span>{svc}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-[#6B7280]">No services selected.</p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
                    <h4 className="font-display text-lg font-bold text-[#0F4C45]">
                      {categoryConfig.servicesAndPricing.packagesLabel}
                    </h4>
                    {draft.packages.length > 0 ? (
                      <div className="mt-2.5 divide-y divide-[#F3F4F6]">
                        {draft.packages.map((pkg) => {
                          const specs = formatPackageDetailSummary(pkg, draft.categoryKey);
                          const summaryLines = [...specs, ...pkg.inclusions];
                          return (
                            <div key={pkg.id} className="py-2.5 first:pt-0 last:pb-0">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-xs font-bold text-[#111827]">{pkg.name}</span>
                                <span className="text-xs font-bold text-[#0F4C45]">
                                  {formatInr(pkg.price)}
                                </span>
                              </div>
                              {summaryLines.length > 0 && (
                                <p className="mt-0.5 text-[11px] text-[#4B5563]">
                                  {summaryLines.join(" • ")}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : computedPreviewStartingPrice ? (
                      <p className="mt-2 text-xs text-[#1F2937]">
                        Starting from {computedPreviewStartingPrice}
                      </p>
                    ) : (
                      <p className="mt-2 text-xs text-[#6B7280]">No packages added.</p>
                    )}
                    {draft.pricingNotes && (
                      <p className="mt-2.5 border-t border-[#F3F4F6] pt-2 text-[11px] text-[#4B5563]">
                        {draft.pricingNotes}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-col-reverse gap-3 pt-4 border-t border-[#E5E7EB] sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => navigateToStep(5)}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-6 py-2.5 text-sm font-medium text-[#1F2937] hover:border-[#0F4C45]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveDraftClick}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-6 py-2.5 text-sm font-medium text-[#1F2937] hover:border-[#0F4C45] disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    <span>Save as Draft</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleStep6LooksGood}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0F4C45] px-8 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(15,76,69,0.22)] hover:bg-[#0B3B2D] disabled:opacity-60"
                  >
                    <span>{saving ? "Saving..." : "Looks Good"}</span>
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 7 — SUBMIT FOR APPROVAL ================= */}
          {draft.currentStep === 7 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-[28px] font-bold text-[#0F4C45] sm:text-[34px]">
                  Ready to Submit?
                </h2>
                <p className="mt-1 text-sm text-[#4B5563]">
                  You&apos;re almost there! Please review your details one last time before submitting for approval.
                </p>
              </div>

              {errors.submit && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                  {errors.submit}
                </div>
              )}

              {/* Completion Checklist Card */}
              <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F0F6F4]">
                <div className="flex items-center justify-center gap-2 border-b border-[#E5E7EB] bg-[#F0F6F4] px-4 py-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0F4C45] text-white">
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                  <span className="font-display text-lg font-bold text-[#0F4C45]">
                    Registration Checklist
                  </span>
                </div>

                <div className="grid grid-cols-1 divide-y divide-[#E5E7EB] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  {/* Business Details */}
                  <div className="flex flex-col items-center justify-center p-5 text-center">
                    <FileText className="h-8 w-8 text-[#0F4C45]" strokeWidth={1.6} />
                    <p className="mt-2 text-sm font-semibold text-[#111827]">
                      Business Details
                    </p>
                    {checklistStatus.hasBusinessDetails && checklistStatus.hasServices ? (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C45]">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Business Details – Added</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigateToStep(checklistStatus.hasBusinessDetails ? 3 : 2)}
                        className="mt-1 text-xs font-semibold text-amber-700 underline"
                      >
                        Complete required fields
                      </button>
                    )}
                  </div>

                  {/* Portfolio */}
                  <div className="flex flex-col items-center justify-center p-5 text-center">
                    <ImageIcon className="h-8 w-8 text-[#0F4C45]" strokeWidth={1.6} />
                    <p className="mt-2 text-sm font-semibold text-[#111827]">
                      Portfolio
                    </p>
                    {checklistStatus.hasPortfolio ? (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C45]">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Portfolio – Added</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigateToStep(4)}
                        className="mt-1 text-xs font-semibold text-amber-700 underline"
                      >
                        Upload portfolio photos
                      </button>
                    )}
                  </div>

                  {/* Verification Documents */}
                  <div className="flex flex-col items-center justify-center p-5 text-center">
                    <ShieldCheck className="h-8 w-8 text-[#0F4C45]" strokeWidth={1.6} />
                    <p className="mt-2 text-sm font-semibold text-[#111827]">
                      Verification Documents
                    </p>
                    {checklistStatus.hasDocs ? (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C45]">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Verification Documents – Added</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigateToStep(5)}
                        className="mt-1 text-xs font-semibold text-amber-700 underline"
                      >
                        Upload verification proofs
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Terms Confirmation Checkbox */}
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3.5 text-sm text-[#111827]">
                <input
                  type="checkbox"
                  checked={draft.acceptedTerms}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, acceptedTerms: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#0F4C45]"
                />
                <span>
                  I confirm these details are accurate and accept the{" "}
                  <Link
                    href="/content/vendor-agreement"
                    target="_blank"
                    className="font-semibold text-[#0F4C45] underline"
                  >
                    vendor terms
                  </Link>
                  .
                </span>
              </label>

              {/* Footer Actions */}
              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => navigateToStep(6)}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-6 py-2.5 text-sm font-medium text-[#1F2937] hover:border-[#0F4C45]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Review</span>
                </button>
                <button
                  type="button"
                  disabled={!checklistStatus.allComplete || !draft.acceptedTerms || submitting}
                  onClick={handleFinalSubmit}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0F4C45] px-8 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(15,76,69,0.25)] transition-all hover:bg-[#0B3B2D] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>{submitting ? "Submitting..." : "Submit for Approval"}</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Package Add / Edit Modal */}
      {isPackageModalOpen && (
        <PackageEditorModal
          initialPackage={editingPackage}
          categoryConfig={categoryConfig}
          onClose={() => {
            setIsPackageModalOpen(false);
            setEditingPackage(null);
          }}
          onSave={(savedPkg) => {
            setDraft((prev) => {
              const exists = prev.packages.some((p) => p.id === savedPkg.id);
              const nextPkgs = exists
                ? prev.packages.map((p) => (p.id === savedPkg.id ? savedPkg : p))
                : [...prev.packages, savedPkg];
              return {
                ...prev,
                packages: nextPkgs,
                customAttributes: {
                  ...prev.customAttributes,
                  packagesClearedByVendor: false,
                },
              };
            });
            setErrors((prev) => ({ ...prev, packages: "" }));
            setIsPackageModalOpen(false);
            setEditingPackage(null);
          }}
        />
      )}

      {/* Non-blocking Status Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[#0F4C45] px-4 py-2.5 text-xs font-semibold text-white shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 text-[#C8A96A]" />
          <span>{toastMsg}</span>
        </div>
      )}
    </RegistrationShell>
  );
}
