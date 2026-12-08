"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { getStoredCampaigns, Campaign } from "@/lib/adStore";
import { BarChart3, Eye, MousePointerClick, TrendingUp, Phone, MessageSquare, ExternalLink, ArrowRight } from "lucide-react";

export default function VendorMarketingAnalyticsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  useEffect(() => {
    setCampaigns(getStoredCampaigns());
  }, []);

  const totalImpressions = campaigns.reduce((acc, c) => acc + c.impressions, 0);
  const totalClicks = campaigns.reduce((acc, c) => acc + c.clicks, 0);
  const totalWhatsapp = campaigns.reduce((acc, c) => acc + c.whatsappClicks, 0);
  const totalCalls = campaigns.reduce((acc, c) => acc + c.callClicks, 0);
  const totalLeads = campaigns.reduce((acc, c) => acc + c.leadRequests, 0);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end pb-4 gap-4 border-b border-[#0F4C45]/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#0F4C45] font-medium">Advertisement Analytics &amp; Lead Reports</h1>
          <p className="text-sm text-[#0F4C45]/65 mt-1">
            Real-time tracking of ad views, website clicks, WhatsApp enquiries, and direct phone calls.
          </p>
        </div>
      </div>

      {/* Submenu Pills */}
      <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
        <Link href="/vendor/marketing" className="bg-[#FFFFFF] text-[#0F4C45]/75 hover:border-[#C49A45] border border-[#0F4C45]/15 px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider whitespace-nowrap">
          Overview
        </Link>
        <Link href="/vendor/marketing/buy" className="bg-[#FFFFFF] text-[#0F4C45]/75 hover:border-[#C49A45] border border-[#0F4C45]/15 px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider whitespace-nowrap">
          Buy Advertisement
        </Link>
        <Link href="/vendor/marketing/campaigns" className="bg-[#FFFFFF] text-[#0F4C45]/75 hover:border-[#C49A45] border border-[#0F4C45]/15 px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider whitespace-nowrap">
          My Campaigns
        </Link>
        <Link href="/vendor/marketing/analytics" className="bg-[#0F4C45] text-[#FFFFFF] px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider whitespace-nowrap">
          Analytics
        </Link>
        <Link href="/vendor/marketing/payments" className="bg-[#FFFFFF] text-[#0F4C45]/75 hover:border-[#C49A45] border border-[#0F4C45]/15 px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider whitespace-nowrap">
          Payment History
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#0F4C45]/10 space-y-2">
          <div className="flex items-center justify-between text-[#0F4C45]/60">
            <span className="text-xs font-medium uppercase tracking-wider">Ad Impressions</span>
            <Eye className="w-4 h-4 text-[#C49A45]" />
          </div>
          <p className="text-2xl font-serif font-normal text-[#0F4C45]">{totalImpressions.toLocaleString()}</p>
          <p className="text-xs text-[#0F4C45]/70 font-normal">Total banner views</p>
        </div>

        <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#0F4C45]/10 space-y-2">
          <div className="flex items-center justify-between text-[#0F4C45]/60">
            <span className="text-xs font-medium uppercase tracking-wider">Ad Clicks</span>
            <MousePointerClick className="w-4 h-4 text-[#C49A45]" />
          </div>
          <p className="text-2xl font-serif font-normal text-[#0F4C45]">{totalClicks.toLocaleString()}</p>
          <p className="text-xs text-[#0F4C45]/70 font-normal">Direct user engagement</p>
        </div>

        <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#0F4C45]/10 space-y-2">
          <div className="flex items-center justify-between text-[#0F4C45]/60">
            <span className="text-xs font-medium uppercase tracking-wider">WhatsApp Enquiries</span>
            <MessageSquare className="w-4 h-4 text-[#C49A45]" />
          </div>
          <p className="text-2xl font-serif font-normal text-[#0F4C45]">{totalWhatsapp}</p>
          <p className="text-xs text-[#0F4C45]/70 font-normal">Instant chats triggered</p>
        </div>

        <div className="bg-[#FFFFFF] p-6 rounded-2xl border border-[#0F4C45]/10 space-y-2">
          <div className="flex items-center justify-between text-[#0F4C45]/60">
            <span className="text-xs font-medium uppercase tracking-wider">Phone Call Clicks</span>
            <Phone className="w-4 h-4 text-[#C49A45]" />
          </div>
          <p className="text-2xl font-serif font-normal text-[#0F4C45]">{totalCalls}</p>
          <p className="text-xs text-[#0F4C45]/70 font-normal">Direct customer calls</p>
        </div>
      </div>

      {/* Campaign Performance Table */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#0F4C45]/10 p-6 space-y-4">
        <h3 className="font-serif text-xl font-medium text-[#0F4C45]">Campaign Breakdown</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0F4C45]/[0.025] border-b border-[#C49A45]/30 uppercase tracking-wider text-[#0F4C45]/65 font-medium">
                <th className="p-3.5 pl-4">Campaign Title</th>
                <th className="p-3.5">Placement</th>
                <th className="p-3.5">Impressions</th>
                <th className="p-3.5">Clicks</th>
                <th className="p-3.5">CTR</th>
                <th className="p-3.5">WhatsApp Leads</th>
                <th className="p-3.5 text-right pr-4">Phone Calls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0F4C45]/10">
              {campaigns.map((c) => (
                <tr key={c.id} className="hover:bg-[#C49A45]/[0.04]">
                  <td className="p-3.5 pl-4 font-medium text-[#0F4C45]">{c.title}</td>
                  <td className="p-3.5 text-[#0F4C45]/70">{c.placement}</td>
                  <td className="p-3.5 text-[#0F4C45] font-medium">{c.impressions.toLocaleString()}</td>
                  <td className="p-3.5 font-medium text-[#0F4C45]">{c.clicks}</td>
                  <td className="p-3.5 font-medium text-[#0F4C45]">{c.ctr}%</td>
                  <td className="p-3.5 text-[#0F4C45] font-medium">{c.whatsappClicks} chats</td>
                  <td className="p-3.5 pr-4 text-right font-medium text-[#0F4C45]">{c.callClicks} calls</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
