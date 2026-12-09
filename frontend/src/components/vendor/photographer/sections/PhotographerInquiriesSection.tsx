"use client";

import { useMemo, useState } from "react";
import { Calendar, Mail, MapPin, MessageSquare, Phone, Search, X } from "lucide-react";
import { ED_LEAD_STAGE_BADGE, ED_MODAL_BACKDROP, ED_MODAL_PANEL } from "../editorialTheme";
import type { PhotographerLeadItem } from "../types";
import { formatInr, formatShortDate } from "../types";

const STATUS_OPTIONS: Array<"All" | "Pending" | PhotographerLeadItem["stage"]> = [
  "All",
  "Pending",
  "New",
  "Contacted",
  "Interested",
  "Follow-up Required",
  "Converted",
  "Lost",
];

const STATUS_STYLES: Record<PhotographerLeadItem["stage"], string> = ED_LEAD_STAGE_BADGE;

interface Props {
  leads: PhotographerLeadItem[];
  onOpenConversation: (leadId: string) => void;
}

export function PhotographerInquiriesSection({ leads, onOpenConversation }: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [selectedInquiryId, setSelectedInquiryId] = useState<string | null>(null);

  const uniqueInquiries = useMemo(() => {
    const seen = new Set<string>();
    return leads.filter((l) => {
      if (!l.id || seen.has(l.id)) return false;
      seen.add(l.id);
      return true;
    });
  }, [leads]);

  const isPending = (l: PhotographerLeadItem) =>
    l.isUnread || l.stage === "New" || l.stage === "Follow-up Required";

  const pendingCount = useMemo(
    () => uniqueInquiries.filter(isPending).length,
    [uniqueInquiries]
  );

  const selectedInquiry = useMemo(
    () =>
      selectedInquiryId ? uniqueInquiries.find((i) => i.id === selectedInquiryId) || null : null,
    [uniqueInquiries, selectedInquiryId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return uniqueInquiries.filter((inq) => {
      if (statusFilter === "Pending" && !isPending(inq)) return false;
      if (statusFilter !== "All" && statusFilter !== "Pending" && inq.stage !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        inq.customerName.toLowerCase().includes(q) ||
        inq.eventType.toLowerCase().includes(q) ||
        (inq.location || "").toLowerCase().includes(q) ||
        (inq.message || "").toLowerCase().includes(q)
      );
    });
  }, [uniqueInquiries, statusFilter, search]);

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#FFFFFF]">Inquiries</h2>
        <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#C49A45]/45 bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-normal text-[#0F4C45]/75">
          <span>Pending Inquiries:</span>
          <span className="font-medium text-[#0F4C45]">{pendingCount}</span>
        </div>
      </div>

      {/* Compact Toolbar: Search + Single Status Dropdown */}
      <div className="grid grid-cols-[1fr_auto] gap-2 sm:flex sm:flex-row sm:gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C49A45] absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer or event..."
            aria-label="Search inquiries"
            className="w-full rounded-lg sm:rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] pl-8 sm:pl-9 pr-2.5 sm:pr-3 py-1.5 sm:py-2 text-xs sm:text-sm text-[#0F4C45] placeholder:text-[#0F4C45]/40 focus:outline-none focus:border-[#C49A45]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter inquiries by status"
          className="w-28 sm:w-52 rounded-lg sm:rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-sm font-normal text-[#0F4C45] focus:outline-none focus:border-[#C49A45]"
        >
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st === "All" ? "All Statuses" : st}
            </option>
          ))}
        </select>
      </div>

      {/* Empty State or Clean 6-Column Inquiries Table */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#C49A45]/25 sm:border-[#0F4C45]/10 bg-[#FFFFFF] min-h-[calc(100dvh-250px)] sm:min-h-0 flex items-center justify-center py-10 px-4 text-center">
          <p className="text-sm font-normal text-[#0F4C45]/65">
            {uniqueInquiries.length === 0 ? "No inquiries yet" : "No matching inquiries"}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop / Tablet Clean Table */}
          <div className="hidden sm:block rounded-2xl border border-[#0F4C45]/10 bg-[#FFFFFF] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#0F4C45]/[0.025] border-b border-[#C49A45]/30 text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#0F4C45]/70">
                  <tr>
                    <th className="py-3.5 px-4">Customer Name</th>
                    <th className="py-3.5 px-4">Event Type</th>
                    <th className="py-3.5 px-4">Event Date</th>
                    <th className="py-3.5 px-4">Inquiry Date</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F4C45]/10 text-sm">
                  {filtered.map((inq) => (
                    <tr key={inq.id} className="hover:bg-[#C49A45]/[0.04] transition-colors">
                      <td className="py-3.5 px-4 font-medium text-[#0F4C45] whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          {inq.customerName}
                          {inq.isUnread && (
                            <span className="h-2 w-2 rounded-full bg-[#C49A45]" title="Unread" />
                          )}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-normal text-[#0F4C45]/80 whitespace-nowrap">
                        {inq.eventType}
                      </td>
                      <td className="py-3.5 px-4 font-normal text-[#0F4C45]/65 whitespace-nowrap text-xs">
                        {formatShortDate(inq.eventDate)}
                      </td>
                      <td className="py-3.5 px-4 font-normal text-[#0F4C45]/65 whitespace-nowrap text-xs">
                        {formatShortDate(inq.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-normal ${STATUS_STYLES[inq.stage]}`}
                        >
                          {inq.stage}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedInquiryId(inq.id)}
                          className="rounded-lg border border-[#0F4C45]/15 bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#0F4C45] hover:border-[#C49A45] transition-colors cursor-pointer"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Spacious White Panel with Compact Inquiry Entries (<640px) */}
          <div className="sm:hidden rounded-2xl border border-[#C49A45]/25 bg-[#FFFFFF] min-h-[calc(100dvh-250px)] overflow-hidden divide-y divide-[#0F4C45]/10">
            {filtered.map((inq) => (
              <div
                key={inq.id}
                className="px-3 py-2 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <p className="font-medium text-[12.5px] leading-tight text-[#0F4C45] truncate">
                      {inq.customerName}
                    </p>
                    {inq.isUnread && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C49A45] shrink-0" title="Unread" />
                    )}
                  </div>
                  <p className="text-[10.5px] text-[#0F4C45]/60 truncate mt-0.5">
                    {inq.eventType} · {formatShortDate(inq.eventDate)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9.5px] font-normal ${STATUS_STYLES[inq.stage]}`}
                  >
                    {inq.stage}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedInquiryId(inq.id)}
                    className="rounded-lg border border-[#0F4C45]/15 bg-[#FFFFFF] px-2.5 py-1 text-[10.5px] font-medium text-[#0F4C45]"
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Inquiry Details Panel */}
      {selectedInquiry && (
        <div className={ED_MODAL_BACKDROP}>
          <div className={`max-w-lg ${ED_MODAL_PANEL} max-h-[90vh] flex flex-col`}>
            <div className="flex items-center justify-between px-5 py-4 bg-[#FFFFFF] border-b border-[#0F4C45]/10">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-serif text-lg font-medium text-[#0F4C45] truncate">
                    {selectedInquiry.customerName}
                  </h3>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-normal ${STATUS_STYLES[selectedInquiry.stage]}`}
                  >
                    {selectedInquiry.stage}
                  </span>
                </div>
                <p className="text-xs text-[#0F4C45]/60 mt-0.5">
                  Inquiry Date: {formatShortDate(selectedInquiry.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInquiryId(null)}
                aria-label="Close inquiry"
                className="p-1.5 rounded-lg text-[#0F4C45]/60 hover:bg-[#0F4C45]/[0.05] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {/* Event & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-[#0F4C45]/10 bg-[#FFFFFF] p-3">
                  <span className="text-[#0F4C45]/60 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#C49A45]" /> Event Type & Date
                  </span>
                  <p className="font-medium text-[#0F4C45] mt-1">
                    {selectedInquiry.eventType} · {formatShortDate(selectedInquiry.eventDate)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#0F4C45]/10 bg-[#FFFFFF] p-3">
                  <span className="text-[#0F4C45]/60 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#C49A45]" /> Event Location
                  </span>
                  <p className="font-medium text-[#0F4C45] mt-1">
                    {selectedInquiry.location || "Not specified"}
                  </p>
                </div>
              </div>

              {/* Customer Requirements */}
              <div>
                <h4 className="text-xs font-medium uppercase tracking-wider text-[#0F4C45]/60 mb-1.5">
                  Customer Requirements
                </h4>
                <div className="rounded-xl border border-[#0F4C45]/12 bg-[#FFFFFF] p-3 space-y-1.5 text-sm text-[#0F4C45]/85">
                  {(selectedInquiry.estimatedBudget != null && selectedInquiry.estimatedBudget > 0) ||
                  (selectedInquiry.guestCount != null && selectedInquiry.guestCount > 0) ? (
                    <div className="flex flex-wrap gap-3 text-xs text-[#0F4C45]/65 pb-1.5 border-b border-[#0F4C45]/10">
                      {selectedInquiry.estimatedBudget != null &&
                        selectedInquiry.estimatedBudget > 0 && (
                          <span>Estimated Budget: {formatInr(selectedInquiry.estimatedBudget)}</span>
                        )}
                      {selectedInquiry.guestCount != null && selectedInquiry.guestCount > 0 && (
                        <span>Guests: {selectedInquiry.guestCount}</span>
                      )}
                    </div>
                  ) : null}
                  <p>{selectedInquiry.message || selectedInquiry.latestMessage || "Availability & quotation inquiry."}</p>
                </div>
              </div>

              {/* Additional Message */}
              {selectedInquiry.latestMessage &&
                selectedInquiry.latestMessage !== selectedInquiry.message && (
                  <div>
                    <h4 className="text-xs font-medium uppercase tracking-wider text-[#0F4C45]/60 mb-1.5">
                      Additional Message
                    </h4>
                    <div className="rounded-xl border border-[#0F4C45]/12 bg-[#FFFFFF] p-3 text-sm text-[#0F4C45]/85">
                      {selectedInquiry.latestMessage}
                    </div>
                  </div>
                )}

              {/* Contact Information */}
              {(selectedInquiry.customerPhone || selectedInquiry.customerEmail) && (
                <div>
                  <h4 className="text-xs font-medium uppercase tracking-wider text-[#0F4C45]/60 mb-1.5">
                    Contact Information
                  </h4>
                  <div className="flex flex-wrap gap-3 rounded-xl border border-[#0F4C45]/10 bg-[#FFFFFF] px-3.5 py-2.5 text-xs text-[#0F4C45]">
                    {selectedInquiry.customerPhone && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#C49A45]" />
                        {selectedInquiry.customerPhone}
                      </span>
                    )}
                    {selectedInquiry.customerEmail && (
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#C49A45]" />
                        {selectedInquiry.customerEmail}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-[#FFFFFF] border-t border-[#0F4C45]/10 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedInquiryId(null)}
                className="rounded-lg border border-[#0F4C45]/15 bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-medium text-[#0F4C45]/75 hover:border-[#C49A45] hover:text-[#0F4C45] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = selectedInquiry.id;
                  setSelectedInquiryId(null);
                  onOpenConversation(id);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#0B3934] cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#C49A45]" />
                Reply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
