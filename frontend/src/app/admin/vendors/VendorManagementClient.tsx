"use client";

import { useState, useMemo, useEffect } from "react";
import { 
  Search, ShieldCheck, CheckCircle2, Ban, Eye, Store, Camera
} from "lucide-react";
import {
  VendorVerificationModal,
  type VendorSummarySeed,
} from "@/components/admin/VendorVerificationModal";

export type VendorRecord = {
  id: string | number;
  boutique_name: string;
  owner_name?: string;
  category: string;
  email: string;
  phone?: string;
  city?: string;
  plan?: string;
  created_at?: string;
  status: "active" | "pending" | "suspended" | "rejected";
  publicationStatus?: "draft" | "under_review" | "published" | "changes_requested";
  description?: string;
  rating?: number;
};

const CATEGORY_TABS = [
  "All Categories",
  "Bridal Studio",
  "Groom Studio",
  "Wedding Studio",
  "Photographers",
  "Makeup Artists",
  "Wedding Venues",
  "Wedding Planners",
  "Catering & Feasts",
  "Decor & Planning",
  "Mehendi Artists",
  "Invitations & Gifts",
  "Jewellery"
];

const MOCK_REGISTERED_VENDORS: VendorRecord[] = [
  {
    id: "photographer-1",
    boutique_name: "Memory Lanes Photography",
    owner_name: "Rahul Nair",
    category: "Photographers",
    email: "info@memorylanes.in",
    phone: "+91 98470 12345",
    city: "Kozhikode, Kerala",
    plan: "Premium Partner",
    created_at: "2026-03-15",
    status: "active",
    description: "Candid wedding & pre-wedding photography specializing in luxury destination celebrations across Kerala.",
    rating: 4.9
  },
  {
    id: "photographer-2",
    boutique_name: "Magic Motion Media",
    owner_name: "Anand Krishna",
    category: "Photographers",
    email: "contact@magicmotion.com",
    phone: "+91 98950 67890",
    city: "Kochi, Kerala",
    plan: "Professional Monthly",
    created_at: "2026-04-02",
    status: "active",
    description: "Cinematic wedding films and high-end bridal portraiture.",
    rating: 4.8
  },
  {
    id: "photographer-3",
    boutique_name: "Frames & Stories",
    owner_name: "Vishnu Varma",
    category: "Photographers",
    email: "vishnu@framesandstories.in",
    phone: "+91 97441 22334",
    city: "Trivandrum, Kerala",
    plan: "Early Partner",
    created_at: "2026-05-10",
    status: "pending",
    description: "Fine art wedding photography capturing emotional moments and timeless memories.",
    rating: 4.7
  },
  {
    id: "boutique-1",
    boutique_name: "Aurelia Brides",
    owner_name: "Fanas Rin",
    category: "Bridal Boutiques",
    email: "meharoofanasrin20@gmail.com",
    phone: "+91 95678 11223",
    city: "Ernakulam, Kerala",
    plan: "Early Partner",
    created_at: "2026-02-10",
    status: "active",
    description: "Custom bridal lehengas, silk saris, and contemporary wedding ensembles.",
    rating: 5.0
  },
  {
    id: "boutique-2",
    boutique_name: "Bohemian Bridal Rental",
    owner_name: "Shifana V",
    category: "Bridal Boutiques",
    email: "bohemianbridals@gmail.com",
    phone: "+91 94471 88990",
    city: "Taliparamba, Kannur",
    plan: "Professional Monthly",
    created_at: "2026-03-22",
    status: "active",
    description: "Rental luxury bridal wear and designer wedding gowns.",
    rating: 4.8
  },
  {
    id: "groom-1",
    boutique_name: "Royal Groom Couture",
    owner_name: "Muhammed Shaban",
    category: "Groom Wear",
    email: "shabanmuhammed26@gmail.com",
    phone: "+91 73066 33171",
    city: "Malappuram, Kerala",
    plan: "Premium Partner",
    created_at: "2026-01-18",
    status: "active",
    description: "Designer suits, sherwanis, and bespoke ethnic attire for grooms.",
    rating: 4.9
  },
  {
    id: "makeup-1",
    boutique_name: "Faces by Leena Bhushan",
    owner_name: "Leena Bhushan",
    category: "Makeup Artists",
    email: "info@facesbyleena.com",
    phone: "+91 98112 33445",
    city: "Kochi, Kerala",
    plan: "Premium Partner",
    created_at: "2026-02-01",
    status: "active",
    description: "HD bridal makeup, airbrush styling, and traditional reception glam.",
    rating: 4.9
  },
  {
    id: "makeup-2",
    boutique_name: "Makeup by Parul Garg",
    owner_name: "Parul Garg",
    category: "Makeup Artists",
    email: "parul@parulgargmakeup.com",
    phone: "+91 99990 12345",
    city: "Kozhikode, Kerala",
    plan: "Professional Monthly",
    created_at: "2026-03-11",
    status: "active",
    description: "Flawless celebrity-style bridal makeover and hair design.",
    rating: 4.8
  },
  {
    id: "venue-1",
    boutique_name: "Grand Solitaire Island Resort",
    owner_name: "Events Manager",
    category: "Wedding Venues",
    email: "events.kochi@solitaire.com",
    phone: "+91 484 266 1234",
    city: "Bolgatty Island, Kochi",
    plan: "Enterprise Luxury",
    created_at: "2025-11-20",
    status: "active",
    description: "Waterfront luxury convention center and grand banquet lawns.",
    rating: 5.0
  },
  {
    id: "venue-2",
    boutique_name: "Seaside Haven Resort",
    owner_name: "Reservations Team",
    category: "Wedding Venues",
    email: "weddings.kovalam@seasidehaven.com",
    phone: "+91 471 305 1234",
    city: "Kovalam, Trivandrum",
    plan: "Enterprise Luxury",
    created_at: "2025-12-05",
    status: "active",
    description: "Cliff-top beach resort ideal for royal destination weddings.",
    rating: 4.9
  },
  {
    id: "catering-1",
    boutique_name: "Vinayaka Catering Services",
    owner_name: "Venkatesh Iyer",
    category: "Catering & Feasts",
    email: "orders@vinayakacatering.com",
    phone: "+91 98460 55443",
    city: "Kochi, Kerala",
    plan: "Premium Partner",
    created_at: "2026-01-10",
    status: "active",
    description: "Authentic traditional Kerala Sadya served on banana leaf & multi-cuisine buffet spreads.",
    rating: 4.9
  },
  {
    id: "decor-1",
    boutique_name: "Flora Wedding Decorators",
    owner_name: "Deepak Thomas",
    category: "Decor & Planning",
    email: "deepak@floradecor.in",
    phone: "+91 98951 99887",
    city: "Kottayam, Kerala",
    plan: "Professional Monthly",
    created_at: "2026-03-08",
    status: "active",
    description: "Grand floral mandap designs, ambient lighting, and theme wedding setups.",
    rating: 4.8
  },
  {
    id: "mehendi-1",
    boutique_name: "Mehendi by Reshma",
    owner_name: "Reshma Khan",
    category: "Mehendi Artists",
    email: "reshma.henna@gmail.com",
    phone: "+91 97455 66778",
    city: "Malappuram, Kerala",
    plan: "Early Partner",
    created_at: "2026-04-19",
    status: "active",
    description: "Intricate Arabic, Rajasthani, and personalized bridal henna designs.",
    rating: 4.8
  },
  {
    id: "invitations-1",
    boutique_name: "Krafted Cards & Invites",
    owner_name: "Sanjay Kumar",
    category: "Invitations & Gifts",
    email: "hello@kraftedcards.com",
    phone: "+91 98471 33221",
    city: "Thrissur, Kerala",
    plan: "Early Partner",
    created_at: "2026-04-25",
    status: "pending",
    description: "Gold foil luxury wedding invitations, digital e-cards, and customized favor boxes.",
    rating: 4.7
  },
  {
    id: "jewellery-1",
    boutique_name: "Malabar Gold & Diamonds",
    owner_name: "Boutique Manager",
    category: "Jewellery",
    email: "support@malabargold.com",
    phone: "+91 495 272 1234",
    city: "Kozhikode, Kerala",
    plan: "Enterprise Luxury",
    created_at: "2025-10-10",
    status: "active",
    description: "Traditional Kerala bridal gold jewelry, uncut diamond polki sets, and antique temple collections.",
    rating: 5.0
  }
];

type VendorManagementProps = {
  backendVendors: any[];
};

export function VendorManagementClient({ backendVendors }: VendorManagementProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All Categories");
  const [selectedStatus, setSelectedStatus] = useState<string>("All Vendors");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeVendor, setActiveVendor] = useState<VendorRecord | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [vendorList, setVendorList] = useState<VendorRecord[]>(() => {
    return backendVendors.map((b) => ({
      id: b.id,
      boutique_name: b.boutique_name || b.name || "Partner Vendor",
      owner_name: b.owner_name || "Owner",
      category: b.category || "Bridal Studio",
      email: b.email || "vendor@cloche.com",
      phone: b.phone || "+91 98765 43210",
      city: b.city || b.location || "Kerala, India",
      plan: b.plan || "Early Partner",
      created_at: b.created_at || "2026-04-01",
      status:
        b.status === "suspended"
          ? "suspended"
          : b.status === "rejected"
          ? "rejected"
          : b.status === "pending"
          ? "pending"
          : "active",
      publicationStatus: b.publicationStatus || b.publication_status,
      description: b.about || b.description || "Registered luxury vendor on Cloche marketplace.",
      rating: b.rating || 4.9
    }));
  });

  useEffect(() => {
    async function loadAllBackendVendors() {
      try {
        const res = await fetch("/api/v1/admin/vendors?status=all&limit=200", {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            const mapped: VendorRecord[] = json.data.map((b: Partial<VendorRecord> & Record<string, unknown>) => ({
              id: b.id as string | number,
              boutique_name: String(b.boutique || b.boutique_name || "Partner Vendor"),
              owner_name: String(b.ownerName || b.owner_name || "Owner"),
              category: String(b.category || "Vendor"),
              email: String(b.email || ""),
              phone: String(b.phone || ""),
              city: String(b.origin || b.city || "Kerala, India"),
              plan: String(b.plan || "Partner"),
              created_at: String(b.date || b.created_at || ""),
              status: (
                b.status === "suspended"
                  ? "suspended"
                  : b.status === "rejected"
                  ? "rejected"
                  : b.status === "pending"
                  ? "pending"
                  : "active"
              ) as VendorRecord["status"],
              publicationStatus: (b.publicationStatus || b.publication_status) as VendorRecord["publicationStatus"],
              description: String(b.about || b.description || "Registered partner application."),
              rating: 5.0,
            }));

            setVendorList((prev) => {
              const liveIds = new Set(mapped.map((p) => String(p.id)));
              const remaining = prev.filter((item) => !liveIds.has(String(item.id)));
              return [...mapped, ...remaining];
            });
          }
        }
      } catch (err) {
        console.error("Failed to load vendor management directory:", err);
      }
    }
    loadAllBackendVendors();
  }, []);

  // Filter vendors based on Category, Status, and Search Query
  const filteredVendors = useMemo(() => {
    return vendorList.filter((v) => {
      // Category filter
      if (selectedCategory !== "All Categories") {
        const catLower = v.category.toLowerCase();
        const selLower = selectedCategory.toLowerCase();

        if (selLower.includes("photographer")) {
          if (!catLower.includes("photo") && !catLower.includes("video")) return false;
        } else if (selLower.includes("bridal")) {
          if (!catLower.includes("bridal") && !catLower.includes("boutique") && !catLower.includes("bride")) return false;
        } else if (selLower.includes("groom")) {
          if (!catLower.includes("groom") && !catLower.includes("suit")) return false;
        } else if (selLower.includes("wedding studio")) {
          if (!catLower.includes("wedding studio") && !catLower.includes("wedding story") && !catLower.includes("bridal and groom")) return false;
        } else if (selLower.includes("wedding planner")) {
          if (!catLower.includes("planner")) return false;
        } else if (selLower.includes("makeup")) {
          if (!catLower.includes("makeup") && !catLower.includes("hair") && !catLower.includes("beauty")) return false;
        } else if (selLower.includes("venue")) {
          if (!catLower.includes("venue") && !catLower.includes("hall") && !catLower.includes("resort")) return false;
        } else if (selLower.includes("catering")) {
          if (!catLower.includes("cater") && !catLower.includes("food") && !catLower.includes("sadya")) return false;
        } else if (selLower.includes("decor")) {
          if (!catLower.includes("decor") && !catLower.includes("floral")) return false;
        } else if (selLower.includes("mehendi")) {
          if (!catLower.includes("mehendi") && !catLower.includes("henna")) return false;
        } else if (selLower.includes("invitation")) {
          if (!catLower.includes("invitation") && !catLower.includes("card") && !catLower.includes("gift")) return false;
        } else if (selLower.includes("jewel")) {
          if (!catLower.includes("jewel") && !catLower.includes("gold")) return false;
        } else {
          if (!catLower.includes(selLower)) return false;
        }
      }

      // Status filter
      if (selectedStatus === "Active" && v.status !== "active") return false;
      if (selectedStatus === "Pending Approval" && v.status !== "pending") return false;
      if (selectedStatus === "Rejected" && v.status !== "rejected") return false;
      if (selectedStatus === "Suspended" && v.status !== "suspended") return false;

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = v.boutique_name.toLowerCase().includes(q);
        const matchOwner = (v.owner_name || "").toLowerCase().includes(q);
        const matchEmail = v.email.toLowerCase().includes(q);
        const matchCity = (v.city || "").toLowerCase().includes(q);
        const matchCat = v.category.toLowerCase().includes(q);

        if (!matchName && !matchOwner && !matchEmail && !matchCity && !matchCat) {
          return false;
        }
      }

      return true;
    });
  }, [vendorList, selectedCategory, selectedStatus, searchQuery]);

  const handleDeleteVendor = (id: string | number) => {
    if (confirm("Are you sure you want to remove this vendor from the database?")) {
      setVendorList((prev) => prev.filter((item) => item.id !== id));
      if (activeVendor?.id === id) setActiveVendor(null);
    }
  };

  const handleVendorDecision = async (
    id: string | number,
    action: "approve" | "reject" | "suspend",
    reason?: string
  ) => {
    const newStatus: VendorRecord["status"] =
      action === "approve" ? "active" : action === "reject" ? "rejected" : "suspended";
    const newPubStatus: VendorRecord["publicationStatus"] =
      action === "approve" ? "published" : "draft";

    const res = await fetch("/api/v1/admin/vendors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ vendorId: String(id), action, reason }),
    });
    const json = await res.json();
    if (!res.ok || !json?.success) {
      setActionNotice(json?.error?.message || `Unable to ${action} vendor.`);
      setTimeout(() => setActionNotice(null), 4000);
      return;
    }

    setVendorList((prev) =>
      prev.map((item) =>
        String(item.id) === String(id)
          ? { ...item, status: newStatus, publicationStatus: newPubStatus }
          : item
      )
    );
    setActiveVendor(null);
    setActionNotice(
      action === "approve"
        ? "Vendor approved, published, and official CLOCHE notification sent."
        : `Vendor ${action}ed successfully.`
    );
    setTimeout(() => setActionNotice(null), 4000);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end pb-4 gap-4 border-b border-gold/10">
        <div>
          <h1 className="text-3xl font-display text-charcoal font-semibold">Vendor Management</h1>
          <p className="text-sm text-charcoal/70 mt-1">
            Filter, inspect, approve, and manage registered wedding vendors across Kerala.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-2 bg-emerald/10 text-emerald px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" /> {filteredVendors.length} Vendors Listed
          </span>
        </div>
      </div>

      {/* Action Notice Banner */}
      {actionNotice && (
        <div className="bg-[#0F4C45] text-[#FAF7F2] px-5 py-3 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-sm">
          <span>{actionNotice}</span>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            className="text-white/70 hover:text-white underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Category Pills Bar */}
      <div className="space-y-3">
        <label className="text-xs font-bold uppercase tracking-wider text-charcoal/60 block">Filter By Vendor Category</label>
        <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
          {CATEGORY_TABS.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-[#0F4C45] text-white shadow-md shadow-[#0F4C45]/20"
                    : "bg-white text-charcoal/70 hover:bg-gold/10 hover:text-charcoal border border-gold/15"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Filter & Search */}
      <div className="flex flex-col sm:flex-row justify-between gap-4 bg-white p-4 rounded-2xl border border-gold/15 shadow-sm">
        <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 hide-scrollbar">
          {["All Vendors", "Active", "Pending Approval", "Rejected", "Suspended"].map((tab) => (
            <button
              key={tab}
              onClick={() => setSelectedStatus(tab)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-colors ${
                selectedStatus === tab
                  ? "bg-charcoal text-white"
                  : "bg-gray-100 text-charcoal/70 hover:bg-gray-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        
        <div className="relative flex-1 sm:max-w-xs">
          <input
            type="text"
            placeholder="Search by vendor, city, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#FBF8F1] border border-gold/20 rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald text-charcoal placeholder:text-charcoal/40"
          />
          <Search className="w-4 h-4 text-charcoal/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Vendors Table */}
      <div className="bg-white rounded-2xl border border-gold/15 shadow-sm overflow-hidden">
        {filteredVendors.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Store className="w-12 h-12 text-charcoal/30 mx-auto" />
            <h3 className="text-lg font-display text-charcoal">No vendors found</h3>
            <p className="text-sm text-charcoal/60">No vendor matches the selected category or search filters.</p>
            <button
              onClick={() => {
                setSelectedCategory("All Categories");
                setSelectedStatus("All Vendors");
                setSearchQuery("");
              }}
              className="text-xs text-emerald font-bold uppercase tracking-wider hover:underline pt-2"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8F6F0] border-b border-gold/10 text-xs uppercase tracking-wider text-charcoal/60 font-semibold">
                  <th className="p-4 pl-6">Vendor / Business</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Contact</th>
                  <th className="p-4">Location</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right pr-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/10">
                {filteredVendors.map((v) => (
                  <tr key={v.id} className="hover:bg-[#FBF8F1] transition-colors group">
                    <td className="p-4 pl-6">
                      <div 
                        className="flex items-center gap-3 cursor-pointer"
                        onClick={() => setActiveVendor(v)}
                      >
                        <div className="w-10 h-10 rounded-full bg-emerald/10 text-emerald flex items-center justify-center font-bold shrink-0">
                          {v.category.toLowerCase().includes("photo") ? (
                            <Camera className="w-5 h-5" />
                          ) : (
                            <Store className="w-5 h-5" />
                          )}
                        </div>
                        <div>
                          <h4 className="font-display font-medium text-charcoal group-hover:text-emerald transition-colors">{v.boutique_name}</h4>
                          <p className="text-xs text-charcoal/50">Owner: {v.owner_name || "Partner"} • ID: #{v.id}</p>
                        </div>
                      </div>
                    </td>

                    <td className="p-4">
                      <span className="inline-block bg-gold/15 text-charcoal font-semibold px-2.5 py-1 rounded-md text-xs">
                        {v.category}
                      </span>
                    </td>

                    <td className="p-4">
                      <div className="text-xs text-charcoal font-medium">{v.email}</div>
                      <div className="text-[11px] text-charcoal/60">{v.phone || "N/A"}</div>
                    </td>

                    <td className="p-4">
                      <span className="text-xs text-charcoal">{v.city || "Kerala, India"}</span>
                    </td>

                    <td className="p-4">
                      <div className="flex flex-col gap-1 items-start">
                        {v.status === "active" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald/10 text-emerald">
                            <CheckCircle2 className="w-3 h-3" /> Active
                          </span>
                        ) : v.status === "pending" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-600 border border-amber-200">
                            Pending
                          </span>
                        ) : v.status === "rejected" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-50 text-red-700 border border-red-200">
                            Rejected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-50 text-red-600 border border-red-200">
                            Suspended
                          </span>
                        )}
                        {v.publicationStatus === "under_review" && (
                          <span className="inline-block text-[11px] font-medium text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded border border-amber-200">
                            Submitted for review
                          </span>
                        )}
                        {v.publicationStatus === "draft" && (
                          <span className="inline-block text-[11px] font-medium text-charcoal/60 bg-gray-100 px-2 py-0.5 rounded border border-gray-200">
                            Signup in progress
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="p-4 pr-6 text-right space-x-2">
                      <button
                        onClick={() => setActiveVendor(v)}
                        className="inline-flex items-center gap-1.5 bg-[#0F4C45] text-white hover:bg-[#0C3D38] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#C8A96A]" /> Review &amp; Verify
                      </button>
                      
                      <button
                        onClick={() => handleDeleteVendor(v.id)}
                        className="inline-flex items-center gap-1 bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Complete Verification & ID Proof Modal */}
      {activeVendor && (
        <VendorVerificationModal
          vendorId={activeVendor.id}
          summarySeed={activeVendor as VendorSummarySeed}
          onClose={() => setActiveVendor(null)}
          onDecision={handleVendorDecision}
        />
      )}

    </div>
  );
}
