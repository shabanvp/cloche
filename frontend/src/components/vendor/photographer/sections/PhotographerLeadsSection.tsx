"use client";

import { useMemo, useState } from "react";
import { Calendar, Mail, MapPin, MessageSquare, Phone, Search, X } from "lucide-react";
import { ED_LEAD_STAGE_BADGE, ED_MODAL_BACKDROP, ED_MODAL_PANEL } from "../editorialTheme";
import type { PhotographerLeadItem } from "../types";
import { formatInr, formatShortDate } from "../types";

const STAGES: Array<PhotographerLeadItem["stage"]> = [
  "New",
  "Contacted",
  "Interested",
  "Follow-up Required",
  "Converted",
  "Lost",
];

const STAGE_STYLES: Record<PhotographerLeadItem["stage"], string> = ED_LEAD_STAGE_BADGE;

interface Props {
  leads: PhotographerLeadItem[];
  onRefresh: () => Promise<void>;
  onOpenConversation: (leadId: string) => void;
  showToast: (msg: string, type?: "success" | "error") => void;
}

export function PhotographerLeadsSection({
  leads,
  onRefresh,
  onOpenConversation,
  showToast,
}: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [localStageOverrides, setLocalStageOverrides] = useState<Record<string, PhotographerLeadItem["stage"]>>({});

  const uniqueLeads = useMemo(() => {
    const seen = new Set<string>();
    return leads
      .filter((l) => {
        if (!l.id || seen.has(l.id)) return false;
        seen.add(l.id);
        return true;
      })
      .map((l) => (localStageOverrides[l.id] ? { ...l, stage: localStageOverrides[l.id] } : l));
  }, [leads, localStageOverrides]);

  const selectedLead = useMemo(
    () => (selectedLeadId ? uniqueLeads.find((l) => l.id === selectedLeadId) || null : null),
    [uniqueLeads, selectedLeadId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return uniqueLeads.filter((l) => {
      if (statusFilter !== "All" && l.stage !== statusFilter) return false;
      if (!q) return true;
      return (
        l.customerName.toLowerCase().includes(q) ||
        l.eventType.toLowerCase().includes(q) ||
        (l.location || "").toLowerCase().includes(q)
      );
    });
  }, [uniqueLeads, statusFilter, search]);

  const handleStageChange = async (leadId: string, stage: PhotographerLeadItem["stage"]) => {
    setSavingId(leadId);
    setLocalStageOverrides((prev) => ({ ...prev, [leadId]: stage }));
    try {
      const res = await fetch("/api/vendor/photographer/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ leadId, stage }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed to update lead status");
      await onRefresh();
      showToast(`Lead marked as ${stage}`, "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to update lead status", "error");
    } finally {
      setSavingId(null);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !noteInput.trim()) return;
    setSavingId(selectedLead.id);
    try {
      const res = await fetch("/api/vendor/photographer/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ leadId: selectedLead.id, note: noteInput.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed to save note");
      setNoteInput("");
      await onRefresh();
      showToast("Note saved", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to save note", "error");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#FFFFFF]">Leads</h2>
        <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#C49A45]/45 bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-normal text-[#0F4C45]/75">
          <span>Total Leads:</span>
          <span className="font-medium text-[#0F4C45]">{uniqueLeads.length}</span>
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
            aria-label="Search leads"
            className="w-full rounded-lg sm:rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] pl-8 sm:pl-9 pr-2.5 sm:pr-3 py-1.5 sm:py-2 text-xs sm:text-sm text-[#0F4C45] placeholder:text-[#0F4C45]/40 focus:outline-none focus:border-[#C49A45]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter leads by status"
          className="w-28 sm:w-52 rounded-lg sm:rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-sm font-normal text-[#0F4C45] focus:outline-none focus:border-[#C49A45]"
        >
          <option value="All">All Statuses</option>
          {STAGES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Empty State or Clean 6-Column Leads Table */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#C49A45]/25 sm:border-[#0F4C45]/10 bg-[#FFFFFF] min-h-[calc(100dvh-250px)] sm:min-h-0 flex items-center justify-center py-10 px-4 text-center">
          <p className="text-sm font-normal text-[#0F4C45]/65">
            {uniqueLeads.length === 0 ? "No leads yet" : "No matching leads"}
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
                    <th className="py-3.5 px-4">Inquiry Received Date</th>
                    <th className="py-3.5 px-4">Lead Status</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F4C45]/10 text-sm">
                  {filtered.map((lead) => (
                    <tr key={lead.id} className="hover:bg-[#C49A45]/[0.04] transition-colors">
                      <td className="py-3.5 px-4 font-medium text-[#0F4C45] whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          {lead.customerName}
                          {lead.isUnread && (
                            <span className="h-2 w-2 rounded-full bg-[#C8A96A]" title="Unread" />
                          )}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-normal text-[#0F4C45]/80 whitespace-nowrap">
                        {lead.eventType}
                      </td>
                      <td className="py-3.5 px-4 font-normal text-[#0F4C45]/65 whitespace-nowrap text-xs">
                        {formatShortDate(lead.eventDate)}
                      </td>
                      <td className="py-3.5 px-4 font-normal text-[#0F4C45]/65 whitespace-nowrap text-xs">
                        {formatShortDate(lead.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-normal ${STAGE_STYLES[lead.stage]}`}
                        >
                          {lead.stage}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedLeadId(lead.id)}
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

          {/* Mobile Spacious White Panel with Compact Lead Entries (<640px) */}
          <div className="sm:hidden rounded-2xl border border-[#C49A45]/25 bg-[#FFFFFF] min-h-[calc(100dvh-250px)] overflow-hidden divide-y divide-[#0F4C45]/10">
            {filtered.map((lead) => (
              <div
                key={lead.id}
                className="px-3 py-2 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <p className="font-medium text-[12.5px] leading-tight text-[#0F4C45] truncate">
                      {lead.customerName}
                    </p>
                    {lead.isUnread && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C8A96A] shrink-0" title="Unread" />
                    )}
                  </div>
                  <p className="text-[10.5px] text-[#0F4C45]/60 truncate mt-0.5">
                    {lead.eventType} · {formatShortDate(lead.eventDate)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9.5px] font-normal ${STAGE_STYLES[lead.stage]}`}
                  >
                    {lead.stage}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedLeadId(lead.id)}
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

      {/* Lead Details Panel */}
      {selectedLead && (
        <div className={ED_MODAL_BACKDROP}>
          <div className={`max-w-lg ${ED_MODAL_PANEL} max-h-[90vh] flex flex-col`}>
            <div className="flex items-center justify-between px-5 py-4 bg-[#FFFFFF] border-b border-[#0F4C45]/10">
              <div className="min-w-0">
                <h3 className="font-serif text-lg font-semibold text-[#0F4C45] truncate">
                  {selectedLead.customerName}
                </h3>
                <p className="text-xs text-[#0F4C45]/60">
                  Received {formatShortDate(selectedLead.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLeadId(null)}
                aria-label="Close details"
                className="p-1.5 rounded-lg text-[#0F4C45]/60 hover:bg-[#0F4C45]/[0.05] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {/* Lead Status Update */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C49A45]/30 bg-[#FFFFFF] px-3.5 py-2.5">
                <label
                  htmlFor="lead-status-select"
                  className="text-xs font-medium uppercase tracking-wider text-[#0F4C45]/65"
                >
                  Lead Status
                </label>
                <select
                  id="lead-status-select"
                  disabled={savingId === selectedLead.id}
                  value={selectedLead.stage}
                  onChange={(e) =>
                    handleStageChange(selectedLead.id, e.target.value as PhotographerLeadItem["stage"])
                  }
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus:outline-none ${STAGE_STYLES[selectedLead.stage]
                    }`}
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {/* Customer & Event Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-[#0F4C45]/10 bg-[#FFFFFF] p-3">
                  <span className="text-[#0F4C45]/60 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-[#C49A45]" /> Phone
                  </span>
                  <p className="font-medium text-[#0F4C45] mt-1">
                    {selectedLead.customerPhone || "Not provided"}
                  </p>
                </div>
                <div className="rounded-xl border border-[#0F4C45]/10 bg-[#FFFFFF] p-3">
                  <span className="text-[#0F4C45]/60 flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-[#C49A45]" /> Email
                  </span>
                  <p className="font-medium text-[#0F4C45] mt-1 truncate">
                    {selectedLead.customerEmail || "Not provided"}
                  </p>
                </div>
                <div className="rounded-xl border border-[#0F4C45]/10 bg-[#FFFFFF] p-3">
                  <span className="text-[#0F4C45]/60 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#C49A45]" /> Event
                  </span>
                  <p className="font-medium text-[#0F4C45] mt-1">
                    {selectedLead.eventType} · {formatShortDate(selectedLead.eventDate)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#0F4C45]/10 bg-[#FFFFFF] p-3">
                  <span className="text-[#0F4C45]/60 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#C49A45]" /> Location / Budget
                  </span>
                  <p className="font-medium text-[#0F4C45] mt-1">
                    {selectedLead.location || "Not specified"}
                    {selectedLead.estimatedBudget ? ` · ${formatInr(selectedLead.estimatedBudget)}` : ""}
                  </p>
                </div>
              </div>

              {/* Related Inquiry */}
              <div>
                <h4 className="text-xs font-medium uppercase tracking-wider text-[#0F4C45]/60 mb-1.5">
                  Related Inquiry
                </h4>
                <div className="rounded-xl border border-[#0F4C45]/12 bg-[#FFFFFF] p-3 text-sm text-[#0F4C45]/85">
                  {selectedLead.message || selectedLead.latestMessage || "Direct inquiry via Cloche."}
                </div>
              </div>

              {/* Internal Notes */}
              <div>
                <h4 className="text-xs font-medium uppercase tracking-wider text-[#0F4C45]/60 mb-2">
                  Studio Notes
                </h4>
                <form onSubmit={handleAddNote} className="flex gap-2">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add a note..."
                    className="flex-1 rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-3 py-2 text-xs text-[#0F4C45] focus:outline-none focus:border-[#C49A45]"
                  />
                  <button
                    type="submit"
                    disabled={savingId === selectedLead.id || !noteInput.trim()}
                    className="rounded-xl bg-[#0F4C45] px-3.5 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#0B3934] disabled:opacity-50 cursor-pointer"
                  >
                    Save
                  </button>
                </form>

                {selectedLead.notes.length > 0 && (
                  <div className="mt-2.5 space-y-1.5">
                    {selectedLead.notes.map((n) => (
                      <div key={n.id} className="rounded-lg border border-[#0F4C45]/10 bg-[#FFFFFF] px-3 py-2 text-xs text-[#0F4C45]">
                        <p>{n.note_text}</p>
                        <p className="text-[10px] text-[#0F4C45]/55 mt-0.5">
                          {formatShortDate(n.created_at)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#FFFFFF] border-t border-[#0F4C45]/10 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedLeadId(null)}
                className="rounded-lg border border-[#0F4C45]/15 bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-medium text-[#0F4C45]/75 hover:border-[#C49A45] hover:text-[#0F4C45] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = selectedLead.id;
                  setSelectedLeadId(null);
                  onOpenConversation(id);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#0B3934] cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#C49A45]" />
                Open Conversation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
