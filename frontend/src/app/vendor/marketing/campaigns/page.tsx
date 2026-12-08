"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { getStoredCampaigns, updateCampaignStatus, Campaign } from "@/lib/adStore";
import { Megaphone, Play, Pause, AlertCircle, CheckCircle2, Eye, MousePointerClick, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/Button";

export default function VendorCampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  useEffect(() => {
    setCampaigns(getStoredCampaigns());
  }, []);

  const handleTogglePause = (id: string, currentStatus: Campaign["status"]) => {
    const nextStatus = currentStatus === "active" ? "paused" : "active";
    updateCampaignStatus(id, nextStatus);
    setCampaigns(getStoredCampaigns());
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end pb-4 gap-4 border-b border-[#0F4C45]/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#0F4C45] font-medium">My Ad Campaigns</h1>
          <p className="text-sm text-[#0F4C45]/65 mt-1">
            Track performance, pause or resume running advertisements, and review campaign approvals.
          </p>
        </div>

        <Link
          href="/vendor/marketing/buy"
          className="bg-[#0F4C45] text-[#FFFFFF] px-5 py-2.5 rounded-xl text-xs font-medium uppercase tracking-wider hover:bg-[#0B3934] transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4 text-[#C49A45]" /> Create New Campaign
        </Link>
      </div>

      {/* Submenu Pills */}
      <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
        <Link href="/vendor/marketing" className="bg-[#FFFFFF] text-[#0F4C45]/75 hover:border-[#C49A45] border border-[#0F4C45]/15 px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider whitespace-nowrap">
          Overview
        </Link>
        <Link href="/vendor/marketing/buy" className="bg-[#FFFFFF] text-[#0F4C45]/75 hover:border-[#C49A45] border border-[#0F4C45]/15 px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider whitespace-nowrap">
          Buy Advertisement
        </Link>
        <Link href="/vendor/marketing/campaigns" className="bg-[#0F4C45] text-[#FFFFFF] px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider whitespace-nowrap">
          My Campaigns ({campaigns.length})
        </Link>
        <Link href="/vendor/marketing/analytics" className="bg-[#FFFFFF] text-[#0F4C45]/75 hover:border-[#C49A45] border border-[#0F4C45]/15 px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider whitespace-nowrap">
          Analytics
        </Link>
        <Link href="/vendor/marketing/payments" className="bg-[#FFFFFF] text-[#0F4C45]/75 hover:border-[#C49A45] border border-[#0F4C45]/15 px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider whitespace-nowrap">
          Payment History
        </Link>
      </div>

      {/* Campaigns Table */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#0F4C45]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0F4C45]/[0.025] border-b border-[#C49A45]/30 text-xs uppercase tracking-wider text-[#0F4C45]/65 font-medium">
                <th className="p-4 pl-6">Campaign &amp; Placement</th>
                <th className="p-4">Package</th>
                <th className="p-4">Duration</th>
                <th className="p-4">Impressions / Clicks</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0F4C45]/10 text-xs">
              {campaigns.map((camp) => (
                <tr key={camp.id} className="hover:bg-[#C49A45]/[0.04] transition-colors">
                  <td className="p-4 pl-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-9 rounded-lg overflow-hidden shrink-0 border border-[#C49A45]/30">
                        <img src={camp.desktopBanner} alt={camp.title} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <div className="font-medium text-[#0F4C45] text-sm">{camp.title}</div>
                        <div className="text-[11px] text-[#0F4C45]/60">{camp.placement} • {camp.targetDistrict || "All Kerala"}</div>
                      </div>
                    </div>
                  </td>

                  <td className="p-4">
                    <span className="border border-[#C49A45]/35 bg-[#FFFFFF] text-[#0F4C45] font-medium px-2.5 py-1 rounded-md">
                      {camp.packageName}
                    </span>
                  </td>

                  <td className="p-4 text-[#0F4C45]/80 font-normal">
                    {camp.startDate} to {camp.endDate}
                  </td>

                  <td className="p-4">
                    <div className="font-medium text-[#0F4C45]">{camp.impressions.toLocaleString()} views</div>
                    <div className="text-[#0F4C45]/70 font-normal">{camp.clicks} clicks ({camp.ctr}% CTR)</div>
                  </td>

                  <td className="p-4">
                    {camp.status === "active" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium uppercase tracking-wider bg-[#0F4C45] text-[#FFFFFF]">
                        <CheckCircle2 className="w-3 h-3 text-[#C49A45]" /> Active
                      </span>
                    ) : camp.status === "pending" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium uppercase tracking-wider bg-[#C49A45]/[0.12] text-[#0F4C45] border border-[#C49A45]/45">
                        <AlertCircle className="w-3 h-3 text-[#C49A45]" /> Pending Review
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium uppercase tracking-wider bg-[#FFFFFF] border border-[#0F4C45]/15 text-[#0F4C45]/65">
                        {camp.status}
                      </span>
                    )}
                  </td>

                  <td className="p-4 pr-6 text-right space-x-2">
                    {camp.status === "active" && (
                      <button
                        onClick={() => handleTogglePause(camp.id, camp.status)}
                        className="border border-[#C49A45]/45 bg-[#FFFFFF] text-[#0F4C45] hover:border-[#C49A45] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pause className="w-3.5 h-3.5 text-[#C49A45]" /> Pause
                      </button>
                    )}
                    {camp.status === "paused" && (
                      <button
                        onClick={() => handleTogglePause(camp.id, camp.status)}
                        className="bg-[#0F4C45] text-[#FFFFFF] hover:bg-[#0B3934] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 text-[#C49A45]" /> Resume
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
