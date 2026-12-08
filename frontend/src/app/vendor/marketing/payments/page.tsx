"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { getStoredCampaigns, Campaign } from "@/lib/adStore";
import { CreditCard, Download, CheckCircle2, FileText, Calendar } from "lucide-react";
import { Button } from "@/components/Button";

export default function VendorMarketingPaymentsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  useEffect(() => {
    setCampaigns(getStoredCampaigns());
  }, []);

  const handleDownloadInvoice = (camp: Campaign) => {
    alert(`Downloading Official Tax Invoice for campaign "${camp.campaignName}" - Amount: ₹${camp.amount.toLocaleString()} (GST Included)`);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end pb-4 gap-4 border-b border-[#0F4C45]/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#0F4C45] font-medium">Payment History &amp; Tax Invoices</h1>
          <p className="text-sm text-[#0F4C45]/65 mt-1">
            View past advertisement package purchases, payment status, and download tax invoices.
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
        <Link href="/vendor/marketing/analytics" className="bg-[#FFFFFF] text-[#0F4C45]/75 hover:border-[#C49A45] border border-[#0F4C45]/15 px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider whitespace-nowrap">
          Analytics
        </Link>
        <Link href="/vendor/marketing/payments" className="bg-[#0F4C45] text-[#FFFFFF] px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider whitespace-nowrap">
          Payment History
        </Link>
      </div>

      {/* Invoices Table */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#0F4C45]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0F4C45]/[0.025] border-b border-[#C49A45]/30 uppercase tracking-wider text-[#0F4C45]/65 font-medium">
                <th className="p-4 pl-6">Invoice # / Date</th>
                <th className="p-4">Package</th>
                <th className="p-4">Billing Cycle</th>
                <th className="p-4">Amount Paid</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right pr-6">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0F4C45]/10">
              {campaigns.map((c, i) => (
                <tr key={c.id} className="hover:bg-[#C49A45]/[0.04]">
                  <td className="p-4 pl-6">
                    <div className="font-medium text-[#0F4C45]">INV-2026-00{i + 1}</div>
                    <div className="text-[#0F4C45]/55 text-[11px]">{c.createdAt}</div>
                  </td>

                  <td className="p-4 font-medium text-[#0F4C45]">
                    {c.packageName}
                  </td>

                  <td className="p-4 text-[#0F4C45]/70 uppercase font-medium text-[11px]">
                    {c.billingCycle}
                  </td>

                  <td className="p-4 font-medium text-[#0F4C45] text-sm">
                    ₹{c.amount.toLocaleString()}
                  </td>

                  <td className="p-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium uppercase tracking-wider bg-[#0F4C45]/[0.06] border border-[#0F4C45]/15 text-[#0F4C45]">
                      <CheckCircle2 className="w-3 h-3 text-[#C49A45]" /> Paid &amp; Active
                    </span>
                  </td>

                  <td className="p-4 pr-6 text-right">
                    <button
                      onClick={() => handleDownloadInvoice(c)}
                      className="inline-flex items-center gap-1.5 border border-[#0F4C45]/15 bg-[#FFFFFF] text-[#0F4C45] hover:border-[#C49A45] px-3 py-1.5 rounded-lg font-medium text-xs transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#C49A45]" /> PDF Invoice
                    </button>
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
