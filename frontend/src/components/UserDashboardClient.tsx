"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Eye,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Settings,
  Sparkles,
  Store,
  Trash2,
  User,
  X,
} from "lucide-react";
import { removeWishlistItem, syncWishlistWithServer, WishlistItem } from "@/lib/wishlistStore";
import { getSavedInspirations, removeSavedInspiration, SavedInspirationItem } from "@/lib/inspirationStore";
import { fetchAuthenticatedUserProfile, resolveUserDisplayName } from "@/lib/userStore";
import { logout } from "@/app/actions/auth";

type DashboardTab =
  | "overview"
  | "profile"
  | "saved-vendors"
  | "saved-venues"
  | "saved-collections"
  | "saved-inspirations"
  | "checklist"
  | "budget"
  | "enquiries"
  | "settings";

interface ChecklistItem {
  id: string;
  task: string;
  category: string;
  completed: boolean;
}

interface BudgetItem {
  id: string;
  category: string;
  estimated: number;
  actual: number;
}

interface UserDashboardClientProps {
  initialTab?: DashboardTab;
}

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: "chk-1", task: "Finalize Wedding Date & City", category: "General", completed: false },
  { id: "chk-2", task: "Shortlist & Book Main Venue", category: "Venues", completed: false },
  { id: "chk-3", task: "Book Lead Photographer & Videographer", category: "Photography", completed: false },
  { id: "chk-4", task: "Book Bridal Makeup Artist", category: "Makeup", completed: false },
  { id: "chk-5", task: "Select Stage Decorator & Florist", category: "Decor", completed: false },
  { id: "chk-6", task: "Finalize Feast / Sadya Menu with Caterer", category: "Catering", completed: false },
  { id: "chk-7", task: "Order Custom E-Invites & Cards", category: "Invites", completed: false },
];

export function UserDashboardClient({ initialTab }: UserDashboardClientProps = {}) {
  const normalizedInitial: DashboardTab =
    initialTab === "profile" ? "overview" : initialTab || "overview";
  const [activeTab, setActiveTab] = useState<DashboardTab>(normalizedInitial);

  // Authenticated User Profile State
  const [userId, setUserId] = useState("");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [weddingDate, setWeddingDate] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Settings Feedback
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);
  const [settingsErrorMsg, setSettingsErrorMsg] = useState<string | null>(null);

  // Saved Data States (populated strictly from authenticated user's session & stores)
  const [savedVendors, setSavedVendors] = useState<WishlistItem[]>([]);
  const [savedVenues, setSavedVenues] = useState<WishlistItem[]>([]);
  const [savedInspirations, setSavedInspirations] = useState<SavedInspirationItem[]>([]);
  const [selectedInspiration, setSelectedInspiration] = useState<SavedInspirationItem | null>(null);
  const [enquiries, setEnquiries] = useState<any[]>([]);

  // Checklist & Budget Planner
  const [checklist, setChecklist] = useState<ChecklistItem[]>(DEFAULT_CHECKLIST);
  const [newTaskInput, setNewTaskInput] = useState("");
  const [totalBudget, setTotalBudget] = useState(0);
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([]);
  const [newCategoryInput, setNewCategoryInput] = useState("");
  const [newEstimatedInput, setNewEstimatedInput] = useState("");
  const [newActualInput, setNewActualInput] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab") as DashboardTab | null;
      if (
        tabParam &&
        [
          "overview",
          "profile",
          "saved-vendors",
          "saved-venues",
          "saved-collections",
          "saved-inspirations",
          "checklist",
          "budget",
          "enquiries",
          "settings",
        ].includes(tabParam)
      ) {
        setActiveTab(tabParam === "profile" ? "overview" : tabParam);
      }
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function initUserDashboard() {
      try {
        // 1. Load live settings & authenticated user identity from backend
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
        setUserId(resolvedId);
        setUserName(resolvedName || resolveUserDisplayName());
        setUserEmail(resolvedEmail);
        setPhone(resolvedPhone);
        setCity(resolvedCity);
        setWeddingDate(resolvedDate);
        setAvatarUrl(resolvedAvatar);

        // Keep localStorage aligned strictly with the authenticated user
        try {
          const prevStoredId = localStorage.getItem("userId") || "";
          if (prevStoredId && resolvedId && prevStoredId !== resolvedId) {
            localStorage.removeItem("cloche_wishlist");
            localStorage.removeItem("cloche_user_checklist");
            localStorage.removeItem("cloche_user_budget_items");
            localStorage.removeItem("cloche_user_total_budget");
          }
          if (resolvedId) localStorage.setItem("userId", resolvedId);
          if (resolvedName) localStorage.setItem("userName", resolvedName);
          if (resolvedEmail) localStorage.setItem("userEmail", resolvedEmail);
          if (resolvedPhone) localStorage.setItem("userPhone", resolvedPhone);
        } catch {}

        // 2. Sync favorites from server for this authenticated user
        const items = await syncWishlistWithServer();
        if (!mounted) return;
        setSavedVendors(
          items.filter(
            (i) =>
              (i.category || "").toLowerCase() !== "venue" &&
              (i.category || "").toLowerCase() !== "venues"
          )
        );
        setSavedVenues(
          items.filter(
            (i) =>
              (i.category || "").toLowerCase() === "venue" ||
              (i.category || "").toLowerCase() === "venues"
          )
        );

        if (dashRes?.success && Array.isArray(dashRes.data?.inquiries)) {
          setEnquiries(dashRes.data.inquiries);
        }

        // 3. Load inspirations & user-scoped checklist/budget
        try {
          setSavedInspirations(getSavedInspirations());
        } catch {}

        const scopeKey = resolvedId ? `_${resolvedId}` : "";
        try {
          const savedChecklist =
            localStorage.getItem(`cloche_user_checklist${scopeKey}`) ||
            localStorage.getItem("cloche_user_checklist");
          if (savedChecklist) {
            const parsed = JSON.parse(savedChecklist);
            if (Array.isArray(parsed) && parsed.length > 0) setChecklist(parsed);
          }
          const savedBudget =
            localStorage.getItem(`cloche_user_budget_items${scopeKey}`) ||
            localStorage.getItem("cloche_user_budget_items");
          if (savedBudget) {
            const parsed = JSON.parse(savedBudget);
            if (Array.isArray(parsed)) setBudgetItems(parsed);
          }
          const savedTotalBudget =
            localStorage.getItem(`cloche_user_total_budget${scopeKey}`) ||
            localStorage.getItem("cloche_user_total_budget");
          if (savedTotalBudget !== null && !Number.isNaN(Number(savedTotalBudget))) {
            setTotalBudget(Number(savedTotalBudget));
          }
        } catch {}
      } catch (e) {
        console.error("Dashboard init error:", e);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    initUserDashboard();

    const handleInspirationsSync = () => setSavedInspirations(getSavedInspirations());
    window.addEventListener("cloche_saved_inspirations_updated", handleInspirationsSync);
    return () => {
      mounted = false;
      window.removeEventListener("cloche_saved_inspirations_updated", handleInspirationsSync);
    };
  }, []);

  const savedCollections = useMemo(() => {
    const studioOrBoutique = [...savedVendors, ...savedVenues].filter((item) => {
      const cat = String(item.category || "").toLowerCase();
      return (
        cat.includes("studio") ||
        cat.includes("bridal") ||
        cat.includes("groom") ||
        cat.includes("boutique") ||
        cat.includes("jewel") ||
        cat.includes("venue")
      );
    });
    return studioOrBoutique;
  }, [savedVendors, savedVenues]);

  const handleSelectTab = (tabId: DashboardTab) => {
    setActiveTab(tabId);
    setSettingsSavedMsg(null);
    setSettingsErrorMsg(null);
    if (typeof window !== "undefined") {
      const url = tabId === "overview" ? "/user/dashboard" : `/user/dashboard?tab=${tabId}`;
      window.history.pushState({}, "", url);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/v1/auth/logout", {
        method: "POST",
        credentials: "include",
      }).catch(() => null);
      await logout().catch(() => null);
    } finally {
      if (typeof window !== "undefined") {
        try {
          localStorage.clear();
        } catch {}
        window.location.href = "/";
      }
    }
  };

  const handleRemoveVendor = (id: string | number) => {
    const updated = removeWishlistItem(id);
    setSavedVendors(
      updated.filter(
        (i) =>
          (i.category || "").toLowerCase() !== "venue" &&
          (i.category || "").toLowerCase() !== "venues"
      )
    );
    setSavedVenues(
      updated.filter(
        (i) =>
          (i.category || "").toLowerCase() === "venue" ||
          (i.category || "").toLowerCase() === "venues"
      )
    );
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
  }, [savedInspirations, selectedInspirationIndex]);

  const handleNextInspiration = useCallback(() => {
    if (savedInspirations.length <= 1 || selectedInspirationIndex === -1) return;
    const nextIdx = (selectedInspirationIndex + 1) % savedInspirations.length;
    setSelectedInspiration(savedInspirations[nextIdx]);
  }, [savedInspirations, selectedInspirationIndex]);

  const scopeSuffix = userId ? `_${userId}` : "";

  const handleToggleChecklist = (id: string) => {
    setChecklist((prev) => {
      const updated = prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      );
      try {
        localStorage.setItem(`cloche_user_checklist${scopeSuffix}`, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskInput.trim()) return;
    setChecklist((prev) => {
      const updated = [
        ...prev,
        { id: `chk-${Date.now()}`, task: newTaskInput.trim(), category: "General", completed: false },
      ];
      try {
        localStorage.setItem(`cloche_user_checklist${scopeSuffix}`, JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setNewTaskInput("");
  };

  const handleAddBudgetItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryInput.trim() || !newEstimatedInput) return;
    const updated = [
      ...budgetItems,
      {
        id: `b-${Date.now()}`,
        category: newCategoryInput.trim(),
        estimated: Number(newEstimatedInput) || 0,
        actual: newActualInput ? Number(newActualInput) || 0 : 0,
      },
    ];
    setBudgetItems(updated);
    try {
      localStorage.setItem(`cloche_user_budget_items${scopeSuffix}`, JSON.stringify(updated));
    } catch {}
    setNewCategoryInput("");
    setNewEstimatedInput("");
    setNewActualInput("");
  };

  const handleRemoveBudgetItem = (id: string) => {
    const updated = budgetItems.filter((i) => i.id !== id);
    setBudgetItems(updated);
    try {
      localStorage.setItem(`cloche_user_budget_items${scopeSuffix}`, JSON.stringify(updated));
    } catch {}
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedMsg(null);
    setSettingsErrorMsg(null);
    try {
      const res = await fetch("/api/v1/customer/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          profile: {
            full_name: userName.trim(),
            name: userName.trim(),
            phone: phone.trim(),
            city: city.trim(),
            wedding_date: weddingDate,
          },
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        try {
          localStorage.setItem("userName", userName.trim());
          localStorage.setItem("userPhone", phone.trim());
          localStorage.setItem("userCity", city.trim());
          localStorage.setItem("weddingDate", weddingDate);
        } catch {}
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

  const completedTasks = checklist.filter((i) => i.completed).length;
  const checklistProgress =
    checklist.length > 0 ? Math.round((completedTasks / checklist.length) * 100) : 0;

  const displayName = userName || "Welcome";
  const initialLetter = displayName.charAt(0).toUpperCase() || "C";

  // 4 Signature Hub Cards matching reference layout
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
    <div className="min-h-screen w-full flex flex-col bg-[#FAF2E3] font-sans text-[#1F1C18] pb-20 md:pb-0">
      {/* ── DASHBOARD TOP EMERALD HEADER BAR (DESKTOP & MOBILE) ── */}
      <header className="sticky top-0 z-40 flex items-center justify-between px-4 sm:px-8 lg:px-10 py-2.5 md:py-3.5 bg-[#0B3B2D] text-white shadow-sm border-b border-white/10">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="relative flex items-center justify-center w-10 h-9 md:w-12 md:h-10">
            <img
              src="/logo.png"
              alt="Cloche Logo"
              className="w-full h-full object-contain scale-[1.7] origin-center"
            />
          </div>
          <span className="font-display text-[19px] md:text-[24px] font-bold tracking-wider text-[#E6CFA0]">
            CLOCHE
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href="/messages"
            aria-label="Messages"
            className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            title="Messages"
          >
            <MessageSquare className="w-4 h-4 text-[#E6CFA0]" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            data-testid="dashboard-logout-btn"
            className="rounded-full border border-[#D4B87C]/60 bg-transparent hover:bg-white/10 px-4 py-1.5 text-xs md:text-[13px] font-medium text-[#F7F3EC] transition-colors cursor-pointer disabled:opacity-60"
          >
            {isLoggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </header>

      {/* ── MAIN SHELL: LEFT EMERALD SIDEBAR (DESKTOP) + CONTENT CANVAS ── */}
      <div className="flex-1 flex flex-col md:flex-row max-w-[1440px] w-full mx-auto">
        {/* Desktop Emerald Left Sidebar */}
        <aside className="hidden md:flex md:w-64 lg:w-72 shrink-0 flex-col justify-between bg-[#0B3B2D] text-white p-6 relative overflow-hidden">
          <div className="relative z-10 space-y-6">
            {/* Avatar & Greeting */}
            <div className="flex flex-col items-center text-center pt-2 space-y-2.5">
              <div className="relative">
                <div className="w-24 h-24 rounded-full border-2 border-[#DFC99B] bg-[#165341] overflow-hidden flex items-center justify-center shadow-lg">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-display text-3xl font-bold text-[#E6CFA0]">
                      {initialLetter}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectTab("settings")}
                  aria-label="Edit profile"
                  className="absolute bottom-0.5 right-0.5 w-7 h-7 rounded-full bg-[#FAF2E3] text-[#0B3B2D] border border-[#DFC99B] flex items-center justify-center shadow cursor-pointer hover:scale-105 transition-transform"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <h2
                  data-testid="dashboard-user-name"
                  className="font-display text-lg font-bold text-[#FAF2E3] leading-snug"
                >
                  {isLoading && !userName ? "Loading..." : displayName}
                </h2>
                <p className="text-xs text-[#DFC99B]/85">Welcome back!</p>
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
                        ? "bg-[#DFBA6A] text-[#0B3B2D] font-semibold shadow-sm"
                        : "text-[#F7F3EC]/90 hover:bg-white/10"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Quick Planning Links */}
            <div className="pt-4 border-t border-white/10 space-y-1">
              <button
                type="button"
                onClick={() => handleSelectTab("checklist")}
                className={`w-full flex items-center justify-between px-4 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                  activeTab === "checklist"
                    ? "bg-white/15 text-[#E6CFA0] font-semibold"
                    : "text-[#F7F3EC]/75 hover:bg-white/10"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <CheckSquare className="w-3.5 h-3.5" /> Wedding Checklist
                </span>
                <span className="text-[11px] opacity-80">{checklistProgress}%</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectTab("budget")}
                className={`w-full flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                  activeTab === "budget"
                    ? "bg-white/15 text-[#E6CFA0] font-semibold"
                    : "text-[#F7F3EC]/75 hover:bg-white/10"
                }`}
              >
                <DollarSign className="w-3.5 h-3.5" /> Budget Planner
              </button>
              <Link
                href="/messages"
                className="w-full flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs text-[#F7F3EC]/75 hover:bg-white/10 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Messages &amp; Enquiries
              </Link>
            </div>
          </div>

          {/* Subtle Botanical Gold Lines Decoration */}
          <svg
            aria-hidden="true"
            viewBox="0 0 220 140"
            className="pointer-events-none select-none w-48 text-[#C8A96A]/25 mt-6 -mb-4 -ml-4"
            fill="none"
          >
            <path d="M10 135 C 40 90, 90 50, 175 20" stroke="currentColor" strokeWidth="1.5" />
            <path d="M35 100 C 30 70, 52 60, 62 72 C 52 84, 42 94, 35 100 Z" stroke="currentColor" strokeWidth="1.2" />
            <path d="M72 72 C 88 52, 108 58, 98 76 C 88 80, 78 78, 72 72 Z" stroke="currentColor" strokeWidth="1.2" />
            <path d="M112 46 C 122 25, 146 32, 134 50 C 124 54, 116 52, 112 46 Z" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </aside>

        {/* Main Content Canvas */}
        <main className="flex-1 min-w-0 bg-[#FAF2E3]">
          {/* Mobile Arched Floral Profile Banner (when on overview) */}
          {activeTab === "overview" && (
            <div className="md:hidden relative overflow-hidden bg-[#F7EEDB] pt-5 pb-6 px-5 text-center border-b border-[#E7D8BA]">
              <img
                src="/images/user-dashboard-floral.jpg"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-35"
              />
              <div className="relative z-10 flex flex-col items-center space-y-2">
                <div className="relative">
                  <div className="w-20 h-20 rounded-full border-2 border-[#D4B87C] bg-[#0B3B2D] overflow-hidden flex items-center justify-center shadow-md">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-display text-2xl font-bold text-[#E6CFA0]">
                        {initialLetter}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectTab("settings")}
                    aria-label="Edit profile"
                    className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-white text-[#0B3B2D] border border-[#D4B87C] flex items-center justify-center shadow cursor-pointer"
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
                  <p className="text-xs text-[#5E5242]">Welcome back!</p>
                </div>
                <Heart className="w-3.5 h-3.5 fill-[#B8924C] text-[#B8924C]" />
              </div>
            </div>
          )}

          <div className="p-4 sm:p-6 lg:p-8 space-y-6">
            {/* Sub-tab Back Bar */}
            {activeTab !== "overview" && (
              <div className="flex items-center justify-between gap-3 pb-1">
                <button
                  type="button"
                  onClick={() => handleSelectTab("overview")}
                  className="inline-flex items-center gap-2 rounded-full bg-white border border-[#DFC99B] px-4 py-2 text-xs font-semibold text-[#0F4C45] hover:bg-[#FCF8F0] cursor-pointer shadow-2xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Dashboard
                </button>
                <span className="text-xs font-medium text-[#6C5E4B]">
                  Signed in as <strong>{displayName}</strong>
                </span>
              </div>
            )}

            {/* ── VIEW 1: PERSONAL DASHBOARD OVERVIEW ── */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                {/* Personal Dashboard Header Banner (Desktop with right-side white roses) */}
                <div className="relative rounded-3xl overflow-hidden border border-[#E7D8BA] bg-[#FAF4E8] p-5 sm:p-7 md:p-8 text-center md:text-left shadow-xs">
                  <img
                    src="/images/user-dashboard-floral.jpg"
                    alt=""
                    aria-hidden="true"
                    className="hidden md:block pointer-events-none select-none absolute inset-y-0 right-0 w-3/5 h-full object-cover object-right opacity-85"
                  />
                  <div className="hidden md:block pointer-events-none absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-[#FAF4E8] via-[#FAF4E8]/95 to-transparent" />

                  <div className="relative z-10 max-w-md mx-auto md:mx-0 space-y-2">
                    <h1 className="font-display italic text-2xl sm:text-3xl lg:text-[34px] font-bold text-[#0F4C45] leading-tight">
                      Your Personal
                      <br className="md:hidden" /> Dashboard
                    </h1>
                    <p className="text-xs sm:text-sm text-[#4F463A]">
                      Manage your saved items and profile easily from here.
                    </p>
                    <div className="flex items-center justify-center md:justify-start gap-2 pt-1">
                      <span className="h-px w-10 bg-[#D7C096]" />
                      <Heart className="w-3.5 h-3.5 fill-[#B8924C] text-[#B8924C]" />
                      <span className="h-px w-10 bg-[#D7C096]" />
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
                        className="group rounded-2xl sm:rounded-3xl border border-[#DFC99B]/80 bg-[#FCF7EC] hover:bg-white p-4 sm:p-6 text-center shadow-2xs hover:shadow-md transition-all flex flex-col items-center justify-between space-y-2.5 cursor-pointer"
                      >
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45] flex items-center justify-center group-hover:scale-105 transition-transform relative">
                          <Icon className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={1.7} />
                          {typeof card.count === "number" && card.count > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#0F4C45] text-white text-[10px] font-bold flex items-center justify-center">
                              {card.count}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1">
                          <h3 className="font-display font-bold text-sm sm:text-lg text-[#0F4C45]">
                            {card.title}
                          </h3>
                          <p className="text-[11px] sm:text-xs text-[#6B5F4F] leading-snug">
                            {card.subtitle}
                          </p>
                        </div>

                        <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-[#9A712C] border-b border-[#D4B87C]/60 pb-0.5 group-hover:text-[#0F4C45]">
                          <span>{card.cta}</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Bottom CTA Floral Banner */}
                <div className="relative rounded-3xl overflow-hidden border border-[#DFC99B]/80 bg-[#F9F1DF] p-6 sm:p-8 text-center shadow-xs">
                  <img
                    src="/images/user-dashboard-floral.jpg"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-30"
                  />
                  <div className="relative z-10 space-y-3">
                    <h2 className="font-display italic text-xl sm:text-2xl font-bold text-[#0F4C45]">
                      Plan Your Perfect Wedding{" "}
                      <span className="not-italic font-sans text-xs sm:text-sm font-medium text-[#5A4F3F] block sm:inline">
                        with CLOCHE
                      </span>
                    </h2>
                    <div>
                      <Link
                        href="/vendors"
                        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#C8A153] to-[#B78B3B] hover:opacity-95 text-white text-xs sm:text-sm font-semibold px-6 py-2.5 shadow-sm transition-all"
                      >
                        <span>Explore Vendors</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── VIEW 2: SAVED VENDORS ── */}
            {(activeTab === "saved-vendors" || activeTab === "saved-venues") && (
              <div className="bg-white rounded-3xl border border-[#E7D8BA] p-5 sm:p-7 space-y-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE4CE] pb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F4C45]">
                      {activeTab === "saved-venues" ? "Saved Venues" : "Saved Vendors"}
                    </h2>
                    <p className="text-xs text-[#6B5F4F]">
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
                        className="rounded-2xl border border-[#E7D8BA] bg-[#FCF7EC] p-4 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={
                              item.image ||
                              "/images/vendors-fallback.png"
                            }
                            alt={item.name}
                            onError={(e) => {
                              e.currentTarget.src = "/images/venues-cover.png";
                            }}
                            className="w-14 h-14 rounded-xl object-cover shrink-0 bg-[#EFE4CE]"
                          />
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#9A712C]">
                              {item.category || "Vendor"}
                            </span>
                            <h3 className="font-serif font-bold text-sm text-[#1F1C18] truncate">
                              {item.name}
                            </h3>
                            <p className="text-xs text-[#6B5F4F] flex items-center gap-1 truncate">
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
                            onClick={() => handleRemoveVendor(item.id)}
                            className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            title="Remove"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 space-y-3">
                    <Building2 className="w-9 h-9 text-[#C8A153] mx-auto opacity-75" />
                    <p className="text-sm font-semibold text-[#1F1C18]">No saved vendors yet</p>
                    <p className="text-xs text-[#6B5F4F] max-w-sm mx-auto">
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
              <div className="bg-white rounded-3xl border border-[#E7D8BA] p-5 sm:p-7 space-y-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE4CE] pb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F4C45] flex items-center gap-2">
                      Saved Inspirations
                      <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                    </h2>
                    <p className="text-xs text-[#6B5F4F]">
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
                        onClick={() => setSelectedInspiration(item)}
                        className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-[#E7D8BA] cursor-pointer group bg-[#FAF2E3]"
                      >
                        <img
                          src={item.image}
                          alt={item.title || "Saved Inspiration"}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <button
                          type="button"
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
                    <ImageIcon className="w-9 h-9 text-[#C8A153] mx-auto opacity-75" />
                    <p className="text-sm font-semibold text-[#1F1C18]">No saved inspirations yet</p>
                    <p className="text-xs text-[#6B5F4F] max-w-sm mx-auto">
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
              <div className="bg-white rounded-3xl border border-[#E7D8BA] p-5 sm:p-7 space-y-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE4CE] pb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F4C45]">
                      Saved Collections
                    </h2>
                    <p className="text-xs text-[#6B5F4F]">
                      Your shortlisted bridal studios, groom studios, wedding collections, and venues.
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
                        key={item.id}
                        className="rounded-2xl border border-[#E7D8BA] bg-[#FCF7EC] overflow-hidden flex flex-col justify-between"
                      >
                        <div className="aspect-[16/10] bg-[#EFE4CE] overflow-hidden">
                          <img
                            src={item.image || "/images/wedding-studio-cover.png"}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-4 space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#9A712C]">
                            {item.category || "Collection"}
                          </span>
                          <h3 className="font-serif font-bold text-base text-[#1F1C18] truncate">
                            {item.name}
                          </h3>
                          <div className="flex items-center justify-between pt-2 border-t border-[#E7D8BA]/60">
                            <Link
                              href={item.href || "/collections"}
                              className="text-xs font-bold text-[#0F4C45] hover:underline"
                            >
                              View Collection →
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleRemoveVendor(item.id)}
                              className="text-xs text-rose-600 hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 space-y-3">
                    <Sparkles className="w-9 h-9 text-[#C8A153] mx-auto opacity-75" />
                    <p className="text-sm font-semibold text-[#1F1C18]">No saved collections yet</p>
                    <p className="text-xs text-[#6B5F4F] max-w-sm mx-auto">
                      Explore curated Bridal, Groom, and Wedding Studio couture collections on CLOCHE.
                    </p>
                    <Link
                      href="/collections"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C45] text-white text-xs font-semibold px-5 py-2.5"
                    >
                      Explore Collections <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* ── VIEW 5: PROFILE SETTINGS ── */}
            {activeTab === "settings" && (
              <div className="bg-white rounded-3xl border border-[#E7D8BA] p-5 sm:p-7 space-y-5 shadow-xs">
                <div className="border-b border-[#EFE4CE] pb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F4C45]">
                      Profile Settings
                    </h2>
                    <p className="text-xs text-[#6B5F4F]">
                      Manage your personal details saved on your CLOCHE account.
                    </p>
                  </div>
                  <span className="text-xs text-[#6B5F4F]">{userEmail}</span>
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
                    <label className="block text-xs font-semibold text-[#5E5242] mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      className="w-full rounded-xl border border-[#DFD4C2] bg-[#FCF7EC] px-3.5 py-2.5 text-sm text-[#1F1C18] outline-none focus:border-[#0F4C45] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5E5242] mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      readOnly
                      value={userEmail}
                      className="w-full rounded-xl border border-[#E7D8BA] bg-[#F5EFE2] px-3.5 py-2.5 text-sm text-[#6B5F4F] outline-none cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5E5242] mb-1.5">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-[#DFD4C2] bg-[#FCF7EC] px-3.5 py-2.5 text-sm text-[#1F1C18] outline-none focus:border-[#0F4C45] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5E5242] mb-1.5">
                      Preferred City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Kochi, Kerala"
                      className="w-full rounded-xl border border-[#DFD4C2] bg-[#FCF7EC] px-3.5 py-2.5 text-sm text-[#1F1C18] outline-none focus:border-[#0F4C45] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5E5242] mb-1.5">
                      Wedding Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={weddingDate}
                      onChange={(e) => setWeddingDate(e.target.value)}
                      className="w-full rounded-xl border border-[#DFD4C2] bg-[#FCF7EC] px-3.5 py-2.5 text-sm text-[#1F1C18] outline-none focus:border-[#0F4C45] focus:bg-white"
                    />
                  </div>

                  <div className="md:col-span-2 pt-2">
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="inline-flex items-center gap-2 rounded-full bg-[#0F4C45] hover:bg-[#0B3B2D] px-6 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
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

            {/* ── VIEW 6: CHECKLIST ── */}
            {activeTab === "checklist" && (
              <div className="bg-white rounded-3xl border border-[#E7D8BA] p-5 sm:p-7 space-y-5 shadow-xs">
                <div className="flex items-center justify-between border-b border-[#EFE4CE] pb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F4C45]">Wedding Checklist</h2>
                    <p className="text-xs text-[#6B5F4F]">
                      {completedTasks} of {checklist.length} tasks completed ({checklistProgress}%)
                    </p>
                  </div>
                </div>
                <form onSubmit={handleAddChecklist} className="flex gap-2">
                  <input
                    type="text"
                    value={newTaskInput}
                    onChange={(e) => setNewTaskInput(e.target.value)}
                    placeholder="Add a wedding planning task..."
                    className="flex-1 rounded-xl border border-[#DFD4C2] bg-[#FCF7EC] px-3.5 py-2 text-sm outline-none focus:border-[#0F4C45]"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0F4C45] text-white px-4 py-2 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Add
                  </button>
                </form>
                <div className="space-y-2">
                  {checklist.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-[#EFE4CE] bg-[#FCF7EC] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={() => handleToggleChecklist(item.id)}
                        className="h-4 w-4 accent-[#0F4C45]"
                      />
                      <span
                        className={`text-sm ${
                          item.completed ? "line-through text-[#8D7F6B]" : "text-[#1F1C18]"
                        }`}
                      >
                        {item.task}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* ── VIEW 7: BUDGET PLANNER ── */}
            {activeTab === "budget" && (
              <div className="bg-white rounded-3xl border border-[#E7D8BA] p-5 sm:p-7 space-y-5 shadow-xs">
                <div className="border-b border-[#EFE4CE] pb-4">
                  <h2 className="font-display text-xl font-bold text-[#0F4C45]">Budget Planner</h2>
                  <p className="text-xs text-[#6B5F4F]">Track your wedding expenses clearly.</p>
                </div>
                <div className="max-w-xs">
                  <label className="block text-xs font-semibold text-[#5E5242] mb-1">
                    Total Planned Budget (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={totalBudget || ""}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      setTotalBudget(val);
                      try {
                        localStorage.setItem(`cloche_user_total_budget${scopeSuffix}`, String(val));
                      } catch {}
                    }}
                    placeholder="e.g. 500000"
                    className="w-full rounded-xl border border-[#DFD4C2] bg-[#FCF7EC] px-3.5 py-2 text-sm outline-none focus:border-[#0F4C45]"
                  />
                </div>
                <form onSubmit={handleAddBudgetItem} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={newCategoryInput}
                    onChange={(e) => setNewCategoryInput(e.target.value)}
                    placeholder="Category (e.g. Venue)"
                    className="rounded-xl border border-[#DFD4C2] bg-[#FCF7EC] px-3 py-2 text-xs outline-none"
                  />
                  <input
                    type="number"
                    value={newEstimatedInput}
                    onChange={(e) => setNewEstimatedInput(e.target.value)}
                    placeholder="Estimated (₹)"
                    className="rounded-xl border border-[#DFD4C2] bg-[#FCF7EC] px-3 py-2 text-xs outline-none"
                  />
                  <input
                    type="number"
                    value={newActualInput}
                    onChange={(e) => setNewActualInput(e.target.value)}
                    placeholder="Actual (₹)"
                    className="rounded-xl border border-[#DFD4C2] bg-[#FCF7EC] px-3 py-2 text-xs outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0F4C45] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Add Expense
                  </button>
                </form>
                <div className="space-y-2">
                  {budgetItems.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-[#EFE4CE] bg-[#FCF7EC] text-xs"
                    >
                      <span className="font-semibold text-[#1F1C18]">{b.category}</span>
                      <div className="flex items-center gap-3">
                        <span>Est: ₹{b.estimated.toLocaleString("en-IN")}</span>
                        <span>Actual: ₹{b.actual.toLocaleString("en-IN")}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveBudgetItem(b.id)}
                          className="text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── VIEW 8: ENQUIRIES ── */}
            {activeTab === "enquiries" && (
              <div className="bg-white rounded-3xl border border-[#E7D8BA] p-5 sm:p-7 space-y-4 shadow-xs">
                <div className="flex items-center justify-between border-b border-[#EFE4CE] pb-4">
                  <h2 className="font-display text-xl font-bold text-[#0F4C45]">Enquiries &amp; Quotes</h2>
                  <Link href="/messages" className="text-xs font-bold text-[#0F4C45] hover:underline">
                    Open Messages →
                  </Link>
                </div>
                {enquiries.length > 0 ? (
                  <div className="space-y-3">
                    {enquiries.map((inq: any, i: number) => (
                      <div key={inq.id || i} className="p-4 rounded-2xl border border-[#E7D8BA] bg-[#FCF7EC] text-xs space-y-1">
                        <div className="font-bold text-sm text-[#0F4C45]">{inq.vendors?.name || inq.vendor_name || "Vendor Enquiry"}</div>
                        <p className="text-[#5E5242]">{inq.message || inq.notes || "Inquiry submitted"}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#6B5F4F]">No enquiries submitted yet.</p>
                )}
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
