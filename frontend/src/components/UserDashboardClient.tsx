"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Building2,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  LogOut,
  MapPin,
  Pencil,
  Settings,
  Sparkles,
  Store,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import {
  getWishlistItems,
  removeWishlistItem,
  syncWishlistWithServer,
  WishlistItem,
} from "@/lib/wishlistStore";
import {
  getSavedCollections,
  removeSavedCollection,
  syncSavedCollectionsWithServer,
  type SavedCollectionItem,
} from "@/lib/savedCollectionsStore";
import {
  getSavedInspirations,
  removeSavedInspiration,
  syncSavedInspirationsWithServer,
  SavedInspirationItem,
} from "@/lib/inspirationStore";
import {
  SAVED_EVENTS,
  SAVED_STORAGE_KEYS,
  bindCrossTabSavedListener,
  clearAllSavedCaches,
} from "@/lib/savedSync";
import { fetchAuthenticatedUserProfile, resolveUserDisplayName } from "@/lib/userStore";
import { logout } from "@/app/actions/auth";

type DashboardTab =
  | "overview"
  | "profile"
  | "saved-vendors"
  | "saved-venues"
  | "saved-collections"
  | "saved-inspirations"
  | "settings";

interface UserDashboardClientProps {
  initialTab?: string;
  initialUser?: {
    id?: string;
    name?: string;
    email?: string;
  } | null;
}

const VALID_TABS: DashboardTab[] = [
  "overview",
  "profile",
  "saved-vendors",
  "saved-venues",
  "saved-collections",
  "saved-inspirations",
  "settings",
];

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

function normalizeTab(raw?: string | null): DashboardTab {
  if (!raw || raw === "profile") return "overview";
  return VALID_TABS.includes(raw as DashboardTab) ? (raw as DashboardTab) : "overview";
}

export function UserDashboardClient({ initialTab, initialUser }: UserDashboardClientProps = {}) {
  const [activeTab, setActiveTab] = useState<DashboardTab>(() => normalizeTab(initialTab));

  // Authenticated User Profile State
  const [userId, setUserId] = useState(() => initialUser?.id || "");
  const [userName, setUserName] = useState(() => initialUser?.name || "");
  const [userEmail, setUserEmail] = useState(() => initialUser?.email || "");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [weddingDate, setWeddingDate] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Profile Photo Upload / Preview / Replace / Remove State
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Profile Text Settings Feedback
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);
  const [settingsErrorMsg, setSettingsErrorMsg] = useState<string | null>(null);

  // Saved Data States (populated strictly from authenticated user's session & stores)
  const [savedVendors, setSavedVendors] = useState<WishlistItem[]>([]);
  const [savedVenues, setSavedVenues] = useState<WishlistItem[]>([]);
  const [savedCollections, setSavedCollections] = useState<SavedCollectionItem[]>([]);
  const [savedInspirations, setSavedInspirations] = useState<SavedInspirationItem[]>([]);
  const [selectedInspiration, setSelectedInspiration] = useState<SavedInspirationItem | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam) {
        setActiveTab(normalizeTab(tabParam));
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) {
        URL.revokeObjectURL(pendingPreviewUrl);
      }
    };
  }, [pendingPreviewUrl]);

  useEffect(() => {
    let mounted = true;

    async function initUserDashboard() {
      // Immediately hydrate user display name from freshly-set auth cookie & local saved caches
      try {
        const cookieMatch = document.cookie.match(/(?:^|;\s*)user_data=([^;]+)/);
        if (cookieMatch?.[1]) {
          const parsedUser = JSON.parse(decodeURIComponent(cookieMatch[1]));
          if (parsedUser?.id) setUserId(String(parsedUser.id));
          if (parsedUser?.name || parsedUser?.fullName) {
            setUserName(String(parsedUser.fullName || parsedUser.name).trim());
          }
          if (parsedUser?.email) setUserEmail(String(parsedUser.email).trim());
        }
      } catch {}

      const cachedVendors = getWishlistItems();
      setSavedVendors(cachedVendors);
      setSavedVenues(
        cachedVendors.filter(
          (i) =>
            (i.category || "").toLowerCase() === "venue" ||
            (i.category || "").toLowerCase() === "venues"
        )
      );
      setSavedCollections(getSavedCollections());
      setSavedInspirations(getSavedInspirations());

      try {
        // Start all 5 server syncs concurrently rather than waiting in a 2-step waterfall
        const savedSyncPromise = Promise.all([
          syncWishlistWithServer(),
          syncSavedCollectionsWithServer(),
          syncSavedInspirationsWithServer(),
        ]);

        const [settingsRes, dashRes] = await Promise.all([
          fetch("/api/v1/customer/settings", { cache: "no-store", credentials: "include" })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch("/api/v1/customer/dashboard", { cache: "no-store", credentials: "include" })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ]);

        if (!mounted) return;

        let resolvedId = "";
        let resolvedName = "";
        let resolvedEmail = "";
        let resolvedPhone = "";
        let resolvedCity = "";
        let resolvedDate = "";
        let resolvedAvatar = "";

        if (settingsRes?.success && settingsRes.data) {
          const d = settingsRes.data;
          resolvedId = String(d.id || "");
          resolvedName = String(d.full_name || d.name || "").trim();
          resolvedEmail = String(d.email || "").trim();
          resolvedPhone = String(d.phone || "").trim();
          resolvedCity = String(d.city || "").trim();
          resolvedDate = String(d.wedding_date || "").trim();
          resolvedAvatar = String(d.avatar_url || "").trim();
        }

        if (dashRes?.success && dashRes.data?.user) {
          const u = dashRes.data.user;
          resolvedId = resolvedId || String(u.userId || u.id || "");
          resolvedName = resolvedName || String(u.fullName || u.name || "").trim();
          resolvedEmail = resolvedEmail || String(u.email || "").trim();
          resolvedPhone = resolvedPhone || String(u.phone || "").trim();
          resolvedCity = resolvedCity || String(u.city || "").trim();
          resolvedDate = resolvedDate || String(u.weddingDate || "").trim();
          resolvedAvatar = resolvedAvatar || String(u.avatarUrl || u.avatar_url || "").trim();
        }

        if (!resolvedName || !resolvedEmail) {
          const fallbackProfile = await fetchAuthenticatedUserProfile().catch(() => null);
          if (fallbackProfile) {
            if (!resolvedName && fallbackProfile.name && fallbackProfile.name !== "User") {
              resolvedName = fallbackProfile.name;
            }
            if (!resolvedEmail && fallbackProfile.email) resolvedEmail = fallbackProfile.email;
            if (!resolvedPhone && fallbackProfile.phone) resolvedPhone = fallbackProfile.phone;
            if (!resolvedCity && fallbackProfile.city) resolvedCity = fallbackProfile.city;
            if (!resolvedDate && fallbackProfile.weddingDate) resolvedDate = fallbackProfile.weddingDate;
          }
        }

        if (!resolvedName && resolvedEmail.includes("@")) {
          const part = resolvedEmail.split("@")[0];
          resolvedName = part.charAt(0).toUpperCase() + part.slice(1);
        }

        if (!mounted) return;
        const finalName = resolvedName || resolveUserDisplayName();
        setUserId(resolvedId);
        setUserName(finalName);
        setUserEmail(resolvedEmail);
        setPhone(resolvedPhone);
        setCity(resolvedCity);
        setWeddingDate(resolvedDate);
        setAvatarUrl(resolvedAvatar);
        setAvatarLoadError(false);
        setIsLoading(false);

        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("cloche_customer_profile_updated", {
              detail: { name: finalName, avatarUrl: resolvedAvatar },
            })
          );
        }

        // Scope localStorage cleanly to active authenticated user
        try {
          const prevStoredId = localStorage.getItem("userId") || "";
          if (prevStoredId && resolvedId && prevStoredId !== resolvedId) {
            clearAllSavedCaches();
          }
          if (resolvedId) localStorage.setItem("userId", resolvedId);
          if (finalName) localStorage.setItem("userName", finalName);
          if (resolvedEmail) localStorage.setItem("userEmail", resolvedEmail);
          if (resolvedPhone) localStorage.setItem("userPhone", resolvedPhone);
        } catch {}

        const [vendorItems, collectionItems, inspirationItems] = await savedSyncPromise;
        if (!mounted) return;
        setSavedVendors(vendorItems);
        setSavedVenues(
          vendorItems.filter(
            (i) =>
              (i.category || "").toLowerCase() === "venue" ||
              (i.category || "").toLowerCase() === "venues"
          )
        );
        setSavedCollections(collectionItems);
        setSavedInspirations(inspirationItems);
      } catch (e) {
        console.error("Dashboard init error:", e);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    initUserDashboard();

    const unbindVendors = bindCrossTabSavedListener(
      SAVED_EVENTS.vendors,
      SAVED_STORAGE_KEYS.vendors,
      () => {
        const items = getWishlistItems();
        setSavedVendors(items);
        setSavedVenues(
          items.filter(
            (i) =>
              (i.category || "").toLowerCase() === "venue" ||
              (i.category || "").toLowerCase() === "venues"
          )
        );
      }
    );
    const unbindCollections = bindCrossTabSavedListener(
      SAVED_EVENTS.collections,
      SAVED_STORAGE_KEYS.collections,
      () => {
        setSavedCollections(getSavedCollections());
      }
    );
    const unbindInspirations = bindCrossTabSavedListener(
      SAVED_EVENTS.inspirations,
      SAVED_STORAGE_KEYS.inspirations,
      () => {
        setSavedInspirations(getSavedInspirations());
      }
    );

    const handleFocusRefreshCollections = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      syncSavedCollectionsWithServer()
        .then((items) => {
          if (mounted) setSavedCollections(items);
        })
        .catch(() => null);
    };

    if (typeof window !== "undefined") {
      window.addEventListener("focus", handleFocusRefreshCollections);
      document.addEventListener("visibilitychange", handleFocusRefreshCollections);
    }

    return () => {
      mounted = false;
      unbindVendors();
      unbindCollections();
      unbindInspirations();
      if (typeof window !== "undefined") {
        window.removeEventListener("focus", handleFocusRefreshCollections);
        document.removeEventListener("visibilitychange", handleFocusRefreshCollections);
      }
    };
  }, []);

  const handleSelectTab = (tabId: DashboardTab) => {
    setActiveTab(tabId);
    setSettingsSavedMsg(null);
    setSettingsErrorMsg(null);
    setPhotoFeedback(null);
    if (tabId === "saved-collections") {
      syncSavedCollectionsWithServer().then(setSavedCollections).catch(() => null);
    } else if (tabId === "saved-vendors") {
      syncWishlistWithServer().then(setSavedVendors).catch(() => null);
    } else if (tabId === "saved-inspirations") {
      syncSavedInspirationsWithServer().then(setSavedInspirations).catch(() => null);
    }
    if (typeof window !== "undefined") {
      const url = tabId === "overview" ? "/user/dashboard" : `/user/dashboard?tab=${tabId}`;
      window.history.pushState({}, "", url);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      clearAllSavedCaches();
      localStorage.clear();
      document.cookie = "user_role=; Max-Age=0; path=/";
      document.cookie = "user_data=; Max-Age=0; path=/";
      document.cookie = "cloche_auth_token=; Max-Age=0; path=/";
      document.cookie = "auth_token=; Max-Age=0; path=/";
    } catch {}
    try {
      await Promise.race([
        fetch("/api/v1/auth/logout", {
          method: "POST",
          credentials: "include",
          keepalive: true,
        }).catch(() => null),
        new Promise((resolve) => setTimeout(resolve, 350)),
      ]);
    } finally {
      if (typeof window !== "undefined") {
        window.location.replace("/");
      }
    }
  };

  // Profile Photo Selection (Gallery / Computer File OR Mobile Camera)
  const handleSelectPhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setPhotoFeedback(null);

    const mime = String(file.type || "").toLowerCase();
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    const validExt = ["jpg", "jpeg", "png", "webp"].includes(ext);
    if (!ALLOWED_IMAGE_TYPES.includes(mime) && !(mime === "" && validExt)) {
      setPhotoFeedback({
        type: "error",
        text: "Please select a valid JPG, PNG, or WebP image.",
      });
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoFeedback({
        type: "error",
        text: "Image size must be 5 MB or smaller.",
      });
      return;
    }

    if (pendingPreviewUrl) {
      URL.revokeObjectURL(pendingPreviewUrl);
    }

    const previewObjectUrl = URL.createObjectURL(file);
    setPendingFile(file);
    setPendingPreviewUrl(previewObjectUrl);
  };

  const handleCancelPhotoPreview = () => {
    if (pendingPreviewUrl) {
      URL.revokeObjectURL(pendingPreviewUrl);
    }
    setPendingFile(null);
    setPendingPreviewUrl(null);
    setPhotoFeedback(null);
  };

  const handleSaveSelectedPhoto = async () => {
    if (!pendingFile) return;
    setUploadingAvatar(true);
    setPhotoFeedback(null);

    try {
      const fd = new FormData();
      fd.append("file", pendingFile);

      const res = await fetch("/api/v1/customer/avatar", {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json?.data?.avatarUrl) {
        throw new Error(json?.error?.message || "Could not upload profile photo.");
      }

      const savedUrl = String(json.data.avatarUrl);
      setAvatarUrl(savedUrl);
      setAvatarLoadError(false);
      if (pendingPreviewUrl) {
        URL.revokeObjectURL(pendingPreviewUrl);
      }
      setPendingFile(null);
      setPendingPreviewUrl(null);
      setPhotoFeedback({
        type: "success",
        text: "Profile photo updated successfully.",
      });

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("cloche_customer_profile_updated", {
            detail: { name: displayName, avatarUrl: savedUrl },
          })
        );
      }
    } catch (err: any) {
      setPhotoFeedback({
        type: "error",
        text: err?.message || "Failed to save profile photo.",
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setRemovingAvatar(true);
    setPhotoFeedback(null);
    try {
      const res = await fetch("/api/v1/customer/avatar", {
        method: "DELETE",
        credentials: "include",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.error?.message || "Failed to remove profile photo.");
      }

      if (pendingPreviewUrl) {
        URL.revokeObjectURL(pendingPreviewUrl);
      }
      setPendingFile(null);
      setPendingPreviewUrl(null);
      setAvatarUrl("");
      setAvatarLoadError(false);
      setPhotoFeedback({
        type: "success",
        text: "Profile photo removed.",
      });

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("cloche_customer_profile_updated", {
            detail: { name: displayName, avatarUrl: "" },
          })
        );
      }
    } catch (err: any) {
      setPhotoFeedback({
        type: "error",
        text: err?.message || "Could not remove profile photo.",
      });
    } finally {
      setRemovingAvatar(false);
    }
  };

  const handleRemoveVendor = (id: string | number) => {
    const updated = removeWishlistItem(id);
    setSavedVendors(updated);
    setSavedVenues(
      updated.filter(
        (i) =>
          (i.category || "").toLowerCase() === "venue" ||
          (i.category || "").toLowerCase() === "venues"
      )
    );
  };

  const handleRemoveCollection = (collectionId: string | number) => {
    const updated = removeSavedCollection(collectionId);
    setSavedCollections(updated);
  };

  const handleRemoveInspiration = (id: string | number) => {
    const updated = removeSavedInspiration(id);
    setSavedInspirations(updated);
    if (selectedInspiration && String(selectedInspiration.id) === String(id)) {
      setSelectedInspiration(updated.length > 0 ? updated[0] : null);
    }
  };

  const selectedInspirationIndex = useMemo(() => {
    if (!selectedInspiration) return -1;
    return savedInspirations.findIndex((item) => String(item.id) === String(selectedInspiration.id));
  }, [selectedInspiration, savedInspirations]);

  const handlePrevInspiration = useCallback(() => {
    if (savedInspirations.length <= 1 || selectedInspirationIndex === -1) return;
    const prevIdx = (selectedInspirationIndex - 1 + savedInspirations.length) % savedInspirations.length;
    setSelectedInspiration(savedInspirations[prevIdx]);
  }, [selectedInspiration, savedInspirations, selectedInspirationIndex]);

  const handleNextInspiration = useCallback(() => {
    if (savedInspirations.length <= 1 || selectedInspirationIndex === -1) return;
    const nextIdx = (selectedInspirationIndex + 1) % savedInspirations.length;
    setSelectedInspiration(savedInspirations[nextIdx]);
  }, [savedInspirations, selectedInspirationIndex]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedMsg(null);
    setSettingsErrorMsg(null);
    try {
      const cleanName = userName.trim();
      const res = await fetch("/api/v1/customer/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          profile: {
            full_name: cleanName,
            name: cleanName,
            phone: phone.trim(),
            city: city.trim(),
            wedding_date: weddingDate,
          },
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        try {
          localStorage.setItem("userName", cleanName);
          localStorage.setItem("userPhone", phone.trim());
          localStorage.setItem("userCity", city.trim());
          localStorage.setItem("weddingDate", weddingDate);
        } catch {}
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("cloche_customer_profile_updated", {
              detail: { name: cleanName, avatarUrl },
            })
          );
        }
        setSettingsSavedMsg("Your profile details have been saved.");
      } else {
        setSettingsErrorMsg(data?.error?.message || "Failed to save profile settings.");
      }
    } catch {
      setSettingsErrorMsg("Network error while saving settings.");
    } finally {
      setSavingSettings(false);
    }
  };

  const sidebarNavItems: Array<{
    id: DashboardTab;
    label: string;
    icon: React.ElementType;
  }> = [
    { id: "overview", label: "Dashboard", icon: LayoutGrid },
    { id: "saved-vendors", label: "Saved Vendors", icon: Bookmark },
    { id: "saved-inspirations", label: "Saved Inspirations", icon: ImageIcon },
    { id: "saved-collections", label: "Saved Collections", icon: Sparkles },
    { id: "settings", label: "Profile Settings", icon: Settings },
  ];

  const displayName = userName.trim() || "User";
  const initialLetter = displayName.charAt(0).toUpperCase() || "U";
  const hasSavedPhoto = Boolean(avatarUrl && !avatarLoadError);
  const shownAvatarSrc = pendingPreviewUrl || (hasSavedPhoto ? avatarUrl : "");

  const renderAvatarVisual = (
    containerClass: string,
    letterClass: string,
    testId?: string
  ) => (
    <div
      data-testid={testId}
      className={`${containerClass} rounded-full overflow-hidden flex items-center justify-center shrink-0 select-none`}
    >
      {shownAvatarSrc ? (
        <img
          src={shownAvatarSrc}
          alt={displayName}
          onError={() => {
            if (!pendingPreviewUrl) {
              setAvatarLoadError(true);
            }
          }}
          className="w-full h-full object-cover"
        />
      ) : (
        <span data-testid={testId ? `${testId}-initial` : undefined} className={letterClass}>
          {initialLetter}
        </span>
      )}
    </div>
  );

  // 4 Feature Cards Grid (Wedding Checklist, Budget Planner, Messages & Inquiry removed strictly)
  const hubCards: Array<{
    id: DashboardTab;
    title: string;
    subtitle: string;
    cta: string;
    icon: React.ElementType;
    count?: number;
  }> = [
    {
      id: "saved-vendors",
      title: "Saved Vendors",
      subtitle: "Explore your saved vendors",
      cta: "View All",
      icon: Store,
      count: savedVendors.length,
    },
    {
      id: "saved-inspirations",
      title: "Saved Inspirations",
      subtitle: "Your favourite ideas",
      cta: "View All",
      icon: ImageIcon,
      count: savedInspirations.length,
    },
    {
      id: "saved-collections",
      title: "Saved Collections",
      subtitle: "Your curated collections",
      cta: "View All",
      icon: Sparkles,
      count: savedCollections.length,
    },
    {
      id: "settings",
      title: "Profile Settings",
      subtitle: "Update your profile details",
      cta: "Edit Profile",
      icon: User,
    },
  ];

  return (
    <div className="min-h-screen w-full flex flex-col bg-white font-sans text-[#111827] pb-20 md:pb-0">
      {/* Hidden File Inputs shared by Mobile & Desktop Profile Photo Uploader */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleSelectPhotoFile}
        data-testid="profile-photo-gallery-input"
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="user"
        onChange={handleSelectPhotoFile}
        data-testid="profile-photo-camera-input"
        className="hidden"
      />

      {/* ── MAIN SHELL: LEFT EMERALD SIDEBAR (DESKTOP) + CONTENT CANVAS (Shared <Header /> stays on top via RootLayout) ── */}
      <div className="flex-1 flex flex-col md:flex-row max-w-[1440px] w-full mx-auto">
        {/* Desktop Royal Green Left Sidebar */}
        <aside className="hidden md:flex md:w-64 lg:w-72 shrink-0 flex-col justify-between bg-[#0F4C45] text-white border-r border-[#C8A96A]/35 p-6 relative overflow-hidden">
          <div className="relative z-10 space-y-6">
            {/* Avatar & Greeting */}
            <div className="flex flex-col items-center text-center pt-2 space-y-2.5">
              <div className="relative">
                {renderAvatarVisual(
                  "w-24 h-24 border-2 border-[#C8A96A] bg-[#0B3B2D] shadow-lg",
                  "font-display text-3xl font-bold text-[#C8A96A]",
                  "desktop-sidebar-avatar"
                )}
                <button
                  type="button"
                  onClick={() => handleSelectTab("settings")}
                  aria-label="Edit profile photo"
                  className="absolute bottom-0.5 right-0.5 w-7 h-7 rounded-full bg-white text-[#0F4C45] border border-[#C8A96A] flex items-center justify-center shadow cursor-pointer hover:scale-105 transition-transform"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <h2
                  data-testid="dashboard-user-name"
                  className="font-display text-lg font-bold text-white leading-snug"
                >
                  {isLoading && !userName ? "Loading..." : displayName}
                </h2>
                <p className="text-xs text-[#C8A96A]">Welcome back!</p>
              </div>
            </div>

            {/* Primary Nav Items */}
            <nav className="space-y-1.5 pt-2">
              {sidebarNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[13.5px] font-medium transition-all cursor-pointer ${
                      isActive
                        ? "bg-white text-[#0F4C45] font-semibold shadow-sm border-l-4 border-[#C8A96A]"
                        : "text-white/90 hover:bg-white/10"
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[#0F4C45]" : "text-[#C8A96A]"}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Logout Option inside Sidebar */}
            <div className="pt-4 border-t border-[#C8A96A]/30">
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                data-testid="dashboard-logout-btn"
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl border border-[#C8A96A]/45 text-[13px] font-medium text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-60"
              >
                <LogOut className="w-4 h-4 text-[#C8A96A] shrink-0" />
                <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
              </button>
            </div>
          </div>

          {/* Subtle Botanical Gold Lines Decoration */}
          <svg
            aria-hidden="true"
            viewBox="0 0 220 140"
            className="pointer-events-none select-none w-48 text-[#C8A96A]/30 mt-6 -mb-4 -ml-4"
            fill="none"
          >
            <path d="M10 135 C 40 90, 90 50, 175 20" stroke="currentColor" strokeWidth="1.5" />
            <path d="M35 100 C 30 70, 52 60, 62 72 C 52 84, 42 94, 35 100 Z" stroke="currentColor" strokeWidth="1.2" />
            <path d="M72 72 C 88 52, 108 58, 98 76 C 88 80, 78 78, 72 72 Z" stroke="currentColor" strokeWidth="1.2" />
            <path d="M112 46 C 122 25, 146 32, 134 50 C 124 54, 116 52, 112 46 Z" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </aside>

        {/* Main Content Canvas */}
        <main className="flex-1 min-w-0 bg-white">
          {/* Mobile Profile Header Card (Overview) */}
          {activeTab === "overview" && (
            <div className="md:hidden relative overflow-hidden bg-white pt-5 pb-6 px-5 text-center border-b border-[#C8A96A]/45">
              <img
                src="/images/user-dashboard-floral.jpg"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-25"
              />
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                data-testid="mobile-dashboard-logout-btn"
                className="relative z-20 ml-auto mb-1 flex items-center gap-1 rounded-full border border-[#C8A96A]/55 bg-white px-3 py-1 text-[11px] font-semibold text-[#0F4C45] shadow-2xs cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                <span>{isLoggingOut ? "..." : "Logout"}</span>
              </button>

              <div className="relative z-10 flex flex-col items-center space-y-2">
                <div className="relative">
                  {renderAvatarVisual(
                    "w-20 h-20 border-2 border-[#C8A96A] bg-[#0F4C45] shadow-md",
                    "font-display text-2xl font-bold text-[#C8A96A]",
                    "mobile-overview-avatar"
                  )}
                  <button
                    type="button"
                    onClick={() => handleSelectTab("settings")}
                    aria-label="Edit profile photo"
                    className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-white text-[#0F4C45] border border-[#C8A96A] flex items-center justify-center shadow cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                </div>

                <div>
                  <h2
                    data-testid="mobile-dashboard-user-name"
                    className="font-display text-lg font-bold text-[#0F4C45]"
                  >
                    {isLoading && !userName ? "Loading..." : displayName}
                  </h2>
                  <p className="text-xs text-[#4B5563]">Welcome back!</p>
                </div>
                <Heart className="w-3.5 h-3.5 fill-[#C8A96A] text-[#C8A96A]" />
              </div>
            </div>
          )}

          <div className="p-4 sm:p-6 lg:p-8 space-y-6">
            {/* Sub-tab Back Bar */}
            {activeTab !== "overview" && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <button
                  type="button"
                  onClick={() => handleSelectTab("overview")}
                  className="inline-flex items-center gap-2 rounded-full bg-white border border-[#C8A96A]/55 px-4 py-2 text-xs font-semibold text-[#0F4C45] hover:bg-[#F9FAFB] cursor-pointer shadow-2xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Dashboard
                </button>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#4B5563]">
                    Signed in as <strong>{displayName}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="md:hidden inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0F4C45] cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" /> Logout
                  </button>
                </div>
              </div>
            )}

            {/* ── VIEW 1: PERSONAL DASHBOARD OVERVIEW ── */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="relative rounded-3xl overflow-hidden border border-[#C8A96A]/50 border-t-2 border-t-[#C8A96A] bg-white p-5 sm:p-7 md:p-8 text-center md:text-left shadow-xs">
                  <img
                    src="/images/user-dashboard-floral.jpg"
                    alt=""
                    aria-hidden="true"
                    className="hidden md:block pointer-events-none select-none absolute inset-y-0 right-0 w-3/5 h-full object-cover object-right opacity-45"
                  />
                  <div className="hidden md:block pointer-events-none absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-white via-white/95 to-transparent" />

                  <div className="relative z-10 max-w-md mx-auto md:mx-0 space-y-2">
                    <h1
                      style={{ fontFamily: '"Times New Roman", Times, serif' }}
                      className="not-italic text-2xl sm:text-3xl lg:text-[34px] font-bold text-[#0F4C45] leading-tight"
                    >
                      Your Personal
                      <br className="md:hidden" /> Dashboard
                    </h1>
                    <p className="text-xs sm:text-sm text-[#4B5563]">
                      Manage your saved items and profile easily from here.
                    </p>
                    <div className="flex items-center justify-center md:justify-start gap-2 pt-1">
                      <span className="h-px w-12 bg-[#C8A96A]" />
                      <Heart className="w-3.5 h-3.5 fill-[#C8A96A] text-[#C8A96A]" />
                      <span className="h-px w-12 bg-[#C8A96A]" />
                    </div>
                  </div>
                </div>

                {/* 2x2 Feature Cards Grid (Saved Vendors, Saved Inspirations, Saved Collections, Profile Settings) */}
                <div className="grid grid-cols-2 gap-3.5 sm:gap-5">
                  {hubCards.map((card) => {
                    const Icon = card.icon;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        data-testid={`dashboard-card-${card.id}`}
                        onClick={() => handleSelectTab(card.id)}
                        className="group rounded-2xl sm:rounded-3xl border border-[#C8A96A]/45 bg-white hover:border-[#0F4C45] hover:ring-1 hover:ring-[#C8A96A]/50 p-4 sm:p-6 text-center shadow-2xs hover:shadow-md transition-all flex flex-col items-center justify-between space-y-2.5 cursor-pointer"
                      >
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#0F4C45] text-[#C8A96A] border border-[#C8A96A]/55 shadow-xs flex items-center justify-center group-hover:scale-105 transition-transform relative">
                          <Icon className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={1.7} />
                          {typeof card.count === "number" && card.count > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#C8A96A] text-[#0F4C45] border border-white text-[10px] font-extrabold flex items-center justify-center">
                              {card.count}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1">
                          <h3 className="font-display font-bold text-sm sm:text-lg text-[#0F4C45]">
                            {card.title}
                          </h3>
                          <p className="text-[11px] sm:text-xs text-[#4B5563] leading-snug">
                            {card.subtitle}
                          </p>
                        </div>

                        <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-[#0F4C45] border-b-2 border-[#C8A96A] pb-0.5 group-hover:text-[#0B3B2D]">
                          <span>{card.cta}</span>
                          <ArrowRight className="w-3 h-3 text-[#C8A96A]" />
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Bottom CTA Floral Banner */}
                <div className="relative rounded-3xl overflow-hidden border border-[#C8A96A]/50 bg-white p-6 sm:p-8 text-center shadow-xs">
                  <img
                    src="/images/user-dashboard-floral.jpg"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-25"
                  />
                  <div className="relative z-10 space-y-3">
                    <h2 className="font-display italic text-xl sm:text-2xl font-bold text-[#0F4C45]">
                      Plan Your Perfect Wedding{" "}
                      <span className="not-italic font-sans text-xs sm:text-sm font-medium text-[#4B5563] block sm:inline">
                        with CLOCHE
                      </span>
                    </h2>
                    <div>
                      <Link
                        href="/vendors"
                        className="inline-flex items-center gap-2 rounded-full bg-[#0F4C45] hover:bg-[#0B3B2D] border border-[#C8A96A]/45 text-white text-xs sm:text-sm font-semibold px-6 py-2.5 shadow-sm transition-all"
                      >
                        <span>Explore Vendors</span>
                        <ArrowRight className="w-4 h-4 text-[#C8A96A]" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── VIEW 2: SAVED VENDORS ── */}
            {(activeTab === "saved-vendors" || activeTab === "saved-venues") && (
              <div className="bg-white rounded-3xl border border-[#C8A96A]/45 p-5 sm:p-7 space-y-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C8A96A]/35 pb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F4C45]">
                      {activeTab === "saved-venues" ? "Saved Venues" : "Saved Vendors"}
                    </h2>
                    <p className="text-xs text-[#4B5563]">
                      Shortlisted wedding partners saved to your account ({userEmail || displayName}).
                    </p>
                  </div>
                  <Link href="/vendors" className="text-xs font-bold text-[#0F4C45] hover:underline">
                    Explore More Vendors →
                  </Link>
                </div>

                {(activeTab === "saved-venues" ? savedVenues : savedVendors).length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(activeTab === "saved-venues" ? savedVenues : savedVendors).map((item) => (
                      <div
                        key={item.id}
                        data-testid={`saved-vendor-card-${item.id}`}
                        className="rounded-2xl border border-[#C8A96A]/35 hover:border-[#0F4C45]/50 bg-white p-4 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.image || "/images/venues-cover.png"}
                            alt={item.name}
                            onError={(e) => {
                              e.currentTarget.src = "/images/venues-cover.png";
                            }}
                            className="w-14 h-14 rounded-xl object-cover shrink-0 bg-[#F3F4F6]"
                          />
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F4C45]">
                              {item.category || "Vendor"}
                            </span>
                            <h3 className="font-serif font-bold text-sm text-[#111827] truncate">
                              {item.name}
                            </h3>
                            <p className="text-xs text-[#4B5563] flex items-center gap-1 truncate">
                              <MapPin className="w-3 h-3 text-[#0F4C45] shrink-0" />
                              {item.city || item.location || "Kerala"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <Link
                            href={item.href || "/vendors"}
                            className="p-2 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B2D]"
                            title="View Vendor"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            data-testid={`remove-saved-vendor-${item.id}`}
                            onClick={() => handleRemoveVendor(item.id)}
                            className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            title="Remove"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 space-y-3">
                    <Building2 className="w-9 h-9 text-[#C8A96A] mx-auto opacity-85" />
                    <p className="text-sm font-semibold text-[#111827]">No saved vendors yet</p>
                    <p className="text-xs text-[#4B5563] max-w-sm mx-auto">
                      Bookmark your favourite photographers, studios, venues, and wedding partners while browsing CLOCHE.
                    </p>
                    <Link
                      href="/vendors"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C45] text-white text-xs font-semibold px-5 py-2.5"
                    >
                      Browse Vendors <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* ── VIEW 3: SAVED INSPIRATIONS ── */}
            {activeTab === "saved-inspirations" && (
              <div className="bg-white rounded-3xl border border-[#C8A96A]/45 p-5 sm:p-7 space-y-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C8A96A]/35 pb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F4C45] flex items-center gap-2">
                      Saved Inspirations
                      <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                    </h2>
                    <p className="text-xs text-[#4B5563]">
                      Wedding looks, decor concepts, and ideas you liked.
                    </p>
                  </div>
                  <Link href="/inspiration" className="text-xs font-bold text-[#0F4C45] hover:underline">
                    Explore Inspiration →
                  </Link>
                </div>

                {savedInspirations.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                    {savedInspirations.map((item) => (
                      <div
                        key={item.id}
                        data-testid={`saved-inspiration-card-${item.id}`}
                        onClick={() => setSelectedInspiration(item)}
                        className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-[#E5E7EB] cursor-pointer group bg-[#F3F4F6]"
                      >
                        <img
                          src={item.image}
                          alt={item.title || "Saved Inspiration"}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <button
                          type="button"
                          data-testid={`remove-saved-inspiration-${item.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveInspiration(item.id);
                          }}
                          className="absolute top-2.5 right-2.5 p-2 rounded-full bg-white/95 text-rose-500 shadow hover:bg-rose-50 cursor-pointer"
                          aria-label="Remove inspiration"
                        >
                          <Heart className="w-4 h-4 fill-rose-500" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 space-y-3">
                    <ImageIcon className="w-9 h-9 text-[#C8A96A] mx-auto opacity-85" />
                    <p className="text-sm font-semibold text-[#111827]">No saved inspirations yet</p>
                    <p className="text-xs text-[#4B5563] max-w-sm mx-auto">
                      Tap the heart icon on any wedding inspiration photo to save it to your board.
                    </p>
                    <Link
                      href="/inspiration"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C45] text-white text-xs font-semibold px-5 py-2.5"
                    >
                      Explore Inspiration <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* ── VIEW 4: SAVED COLLECTIONS ── */}
            {activeTab === "saved-collections" && (
              <div className="bg-white rounded-3xl border border-[#C8A96A]/45 p-5 sm:p-7 space-y-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C8A96A]/35 pb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F4C45]">
                      Saved Collections
                    </h2>
                    <p className="text-xs text-[#4B5563]">
                      Individual Bridal Studio, Groom Studio, Wedding Studio, and Jewellery collections you saved.
                    </p>
                  </div>
                  <Link href="/collections" className="text-xs font-bold text-[#0F4C45] hover:underline">
                    Browse Collections →
                  </Link>
                </div>

                {savedCollections.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {savedCollections.map((item) => (
                      <div
                        key={item.collectionId}
                        data-testid={`saved-collection-card-${item.collectionId}`}
                        className="rounded-2xl border border-[#C8A96A]/35 hover:border-[#0F4C45]/50 bg-white overflow-hidden flex flex-col justify-between transition-colors"
                      >
                        <div>
                          <div className="relative aspect-[16/10] bg-[#F3F4F6] overflow-hidden">
                            <img
                              src={item.image || "/images/wedding-studio-cover.png"}
                              alt={item.collectionName}
                              onError={(e) => {
                                e.currentTarget.src = "/images/wedding-studio-cover.png";
                              }}
                              className={`w-full h-full object-cover ${
                                item.isAvailable ? "" : "opacity-80 grayscale-[15%]"
                              }`}
                            />
                            <span
                              data-testid={`saved-collection-status-${item.collectionId}`}
                              className={`absolute top-2.5 right-2.5 text-[10px] font-extrabold px-2.5 py-1 rounded-full shadow-xs inline-flex items-center gap-1 ${
                                item.isDeleted
                                  ? "bg-slate-600 text-white"
                                  : item.isAvailable
                                    ? "bg-emerald-600 text-white"
                                    : "bg-amber-600 text-white"
                              }`}
                            >
                              {item.isAvailable ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              {item.availabilityStatus}
                            </span>
                            <button
                              type="button"
                              data-testid={`remove-saved-collection-${item.collectionId}`}
                              onClick={() => handleRemoveCollection(item.collectionId)}
                              aria-label={`Remove ${item.collectionName} from saved collections`}
                              className="absolute top-2.5 left-2.5 p-2 rounded-full bg-white/95 text-rose-500 shadow hover:bg-rose-50 cursor-pointer"
                              title="Remove from Saved Collections"
                            >
                              <Heart className="w-4 h-4 fill-rose-500" />
                            </button>
                          </div>

                          <div className="p-4 space-y-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F4C45] block">
                              {item.category || "Collection"}
                            </span>
                            <h3 className="font-serif font-bold text-base text-[#111827] truncate">
                              {item.collectionName}
                            </h3>
                            <p className="text-xs font-medium text-[#4B5563] truncate">
                              by {item.vendorName}
                            </p>
                          </div>
                        </div>

                        <div className="px-4 pb-4 pt-2.5 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                          <Link
                            href={item.vendorHref || "/vendors"}
                            className="text-xs font-bold text-[#0F4C45] hover:underline truncate"
                          >
                            View Vendor Profile →
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleRemoveCollection(item.collectionId)}
                            className="text-xs text-rose-600 hover:underline cursor-pointer shrink-0"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 space-y-3">
                    <Sparkles className="w-9 h-9 text-[#C8A96A] mx-auto opacity-85" />
                    <p className="text-sm font-semibold text-[#111827]">No saved collections yet</p>
                    <p className="text-xs text-[#4B5563] max-w-sm mx-auto">
                      Tap the heart on individual Bridal Studio, Groom Studio, Wedding Studio, or Jewellery collections to save them here.
                    </p>
                    <Link
                      href="/collections"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C45] text-white text-xs font-semibold px-5 py-2.5"
                    >
                      Browse Collections <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* ── VIEW 5: PROFILE SETTINGS (WITH WHATSAPP/INSTAGRAM-STYLE PHOTO MANAGEMENT) ── */}
            {activeTab === "settings" && (
              <div className="bg-white rounded-3xl border border-[#C8A96A]/45 p-5 sm:p-7 space-y-6 shadow-xs">
                <div className="border-b border-[#C8A96A]/35 pb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F4C45]">
                      Profile Settings
                    </h2>
                    <p className="text-xs text-[#4B5563]">
                      Manage your profile photo and personal details saved on your CLOCHE account.
                    </p>
                  </div>
                  <span className="text-xs text-[#4B5563]">{userEmail}</span>
                </div>

                {/* WhatsApp / Instagram Style Profile Photo Card */}
                <div
                  data-testid="profile-photo-manager"
                  className="rounded-2xl border border-[#C8A96A]/40 bg-white p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                    <div className="relative mx-auto sm:mx-0 shrink-0">
                      {renderAvatarVisual(
                        "w-24 h-24 sm:w-28 sm:h-28 border-2 border-[#C8A96A] bg-[#0F4C45] shadow-md",
                        "font-display text-3xl sm:text-4xl font-bold text-[#C8A96A]",
                        "settings-profile-avatar"
                      )}
                      {pendingPreviewUrl && (
                        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0F4C45] px-2 py-0.5 text-[10px] font-bold text-white shadow">
                          Preview
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-3 text-center sm:text-left">
                      <div>
                        <h3 className="font-display text-base font-bold text-[#0F4C45]">
                          Profile Photo
                        </h3>
                        <p className="text-xs text-[#4B5563] mt-0.5">
                          {pendingPreviewUrl
                            ? "Previewing your selected photo. Save to update across all your devices."
                            : hasSavedPhoto
                              ? "Your current profile photo is visible across your dashboard and account."
                              : `No photo uploaded yet — showing "${initialLetter}" for ${displayName}.`}
                        </p>
                      </div>

                      {/* Photo Selection / Preview / Replace / Remove Controls */}
                      {pendingPreviewUrl ? (
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                          <button
                            type="button"
                            disabled={uploadingAvatar}
                            onClick={handleSaveSelectedPhoto}
                            data-testid="save-avatar-btn"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C45] hover:bg-[#0B3B2D] px-5 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {uploadingAvatar ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            {uploadingAvatar ? "Saving Photo..." : "Save Photo"}
                          </button>

                          <button
                            type="button"
                            disabled={uploadingAvatar}
                            onClick={handleCancelPhotoPreview}
                            data-testid="cancel-avatar-preview-btn"
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] px-4 py-2.5 text-xs font-semibold text-[#374151] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => galleryInputRef.current?.click()}
                            data-testid="choose-photo-gallery-btn"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C45] hover:bg-[#0B3B2D] px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            {hasSavedPhoto ? "Change Photo" : "Upload Photo"}
                          </button>

                          <button
                            type="button"
                            onClick={() => cameraInputRef.current?.click()}
                            data-testid="capture-photo-camera-btn"
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#0F4C45] bg-white hover:bg-[#0F4C45]/5 px-4 py-2.5 text-xs font-semibold text-[#0F4C45] transition-colors cursor-pointer"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            Take Photo
                          </button>

                          {hasSavedPhoto && (
                            <button
                              type="button"
                              disabled={removingAvatar}
                              onClick={handleRemoveAvatar}
                              data-testid="remove-avatar-btn"
                              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 px-4 py-2.5 text-xs font-semibold text-rose-700 transition-colors cursor-pointer disabled:opacity-60"
                            >
                              {removingAvatar ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                              Remove Photo
                            </button>
                          )}
                        </div>
                      )}

                      <p className="text-[11px] text-[#6B7280]">
                        Supports JPG, PNG, or WebP up to 5 MB.
                      </p>
                    </div>
                  </div>

                  {photoFeedback && (
                    <div
                      data-testid="avatar-feedback-msg"
                      className={`rounded-xl px-4 py-2.5 text-xs font-medium flex items-center gap-2 ${
                        photoFeedback.type === "success"
                          ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                          : "border border-rose-200 bg-rose-50 text-rose-800"
                      }`}
                    >
                      {photoFeedback.type === "success" && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      )}
                      <span>{photoFeedback.text}</span>
                    </div>
                  )}
                </div>

                {settingsSavedMsg && (
                  <div
                    data-testid="profile-settings-saved"
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>{settingsSavedMsg}</span>
                  </div>
                )}

                {settingsErrorMsg && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                    {settingsErrorMsg}
                  </div>
                )}

                <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#111827] outline-none focus:border-[#0F4C45]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      readOnly
                      value={userEmail}
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#F3F4F6] px-3.5 py-2.5 text-sm text-[#6B7280] outline-none cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#111827] outline-none focus:border-[#0F4C45]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Preferred City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Kochi, Kerala"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#111827] outline-none focus:border-[#0F4C45]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Wedding Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={weddingDate}
                      onChange={(e) => setWeddingDate(e.target.value)}
                      className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#111827] outline-none focus:border-[#0F4C45]"
                    />
                  </div>

                  <div className="md:col-span-2 pt-2">
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="inline-flex items-center gap-2 rounded-full bg-[#0F4C45] hover:bg-[#0B3B2D] border border-[#C8A96A]/45 px-6 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {savingSettings ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      Save Profile Details
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Inspiration Modal */}
      {selectedInspiration && (
        <div
          className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedInspiration(null)}
        >
          <button
            type="button"
            onClick={() => setSelectedInspiration(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {savedInspirations.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrevInspiration();
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNextInspiration();
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
          <img
            src={selectedInspiration.image}
            alt={selectedInspiration.title || "Saved Inspiration"}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[90vw] object-contain rounded-2xl"
          />
        </div>
      )}
    </div>
  );
}
