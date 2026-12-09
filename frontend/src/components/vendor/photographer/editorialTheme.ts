// Strictly three CLOCHE brand colours and their opacity/shade tints ONLY:
// Royal Forest Green: #0F4C45 (darker tint #0B3934)
// Pure White:         #FFFFFF
// Logo Gold:          #C49A45

export const ED_CARD =
  "rounded-2xl border border-[#0F4C45]/10 bg-[#FFFFFF] transition-colors duration-200";

export const ED_GOLD_CARD =
  "rounded-2xl border border-[#C49A45]/30 bg-[#FFFFFF] transition-colors duration-200";

export const ED_CARD_INTERACTIVE =
  "rounded-2xl border border-[#0F4C45]/10 bg-[#FFFFFF] transition-all duration-200 hover:border-[#C49A45]/55";

export const ED_HEADING =
  "font-serif text-lg sm:text-[26px] font-medium text-[#0F4C45] tracking-tight leading-snug";

export const ED_SUBHEADING =
  "font-serif text-[15px] sm:text-lg font-medium text-[#0F4C45] tracking-tight";

export const ED_SUBTITLE =
  "text-[11px] sm:text-[13px] font-normal text-[#0F4C45]/65 leading-relaxed";

export const ED_EYEBROW =
  "text-[10px] sm:text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#0F4C45]/55";

export const ED_GOLD_EYEBROW =
  "text-[10px] sm:text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#C49A45]";

export const ED_LABEL =
  "block text-[11px] sm:text-xs font-medium text-[#0F4C45]/75 mb-1 sm:mb-1.5";

export const ED_INPUT =
  "w-full rounded-lg sm:rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-3 py-2 text-xs sm:px-3.5 sm:py-2.5 sm:text-sm font-normal text-[#0F4C45] placeholder:text-[#0F4C45]/40 focus:outline-none focus:border-[#C49A45] transition-colors";

export const ED_SELECT =
  "rounded-lg sm:rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-2.5 py-1.5 text-xs sm:px-3 sm:py-2 sm:text-sm font-normal text-[#0F4C45] focus:outline-none focus:border-[#C49A45] transition-colors";

export const ED_BTN_PRIMARY =
  "inline-flex items-center justify-center gap-1.5 rounded-lg sm:rounded-xl bg-[#0F4C45] px-3 py-1.5 text-[11px] sm:px-4 sm:py-2.5 sm:text-xs font-medium text-[#FFFFFF] hover:bg-[#0B3934] transition-colors disabled:opacity-50 cursor-pointer";

export const ED_BTN_HEADER_GOLD =
  "inline-flex items-center justify-center gap-1.5 rounded-lg sm:rounded-xl bg-gradient-to-r from-[#F0DEB0] via-[#D9B66C] to-[#C49A45] px-3 py-1.5 text-[11px] sm:px-4 sm:py-2 sm:text-xs font-medium text-[#0F4C45] hover:brightness-95 transition-all disabled:opacity-50 cursor-pointer";

export const ED_BTN_HEADER_OUTLINE =
  "inline-flex items-center justify-center gap-1.5 rounded-full border border-[#C49A45]/65 bg-[#0F4C45] px-3 py-1.5 text-[11px] sm:px-4 sm:py-2 sm:text-xs font-medium text-[#FFFFFF] hover:bg-[#0B3934] transition-colors disabled:opacity-50 cursor-pointer";

export const ED_BTN_GOLD_OUTLINE =
  "inline-flex items-center justify-center gap-1.5 rounded-lg sm:rounded-xl border border-[#C49A45]/45 bg-[#FFFFFF] px-3 py-1.5 text-[11px] sm:px-4 sm:py-2 sm:text-xs font-medium text-[#0F4C45] hover:border-[#C49A45] hover:bg-[#C49A45]/[0.07] transition-colors disabled:opacity-50 cursor-pointer";

export const ED_BTN_SUBTLE =
  "inline-flex items-center justify-center gap-1.5 rounded-lg sm:rounded-xl border border-[#0F4C45]/15 bg-[#FFFFFF] px-2.5 py-1.5 text-[11px] sm:px-3.5 sm:py-2 sm:text-xs font-medium text-[#0F4C45]/80 hover:border-[#C49A45]/55 hover:text-[#0F4C45] transition-colors disabled:opacity-50 cursor-pointer";

export const ED_MODAL_BACKDROP =
  "fixed inset-0 z-50 flex items-center justify-center bg-[#0F4C45]/35 backdrop-blur-xs p-4";

export const ED_MODAL_PANEL =
  "w-full rounded-2xl bg-[#FFFFFF] border border-[#C49A45]/35 shadow-[0_14px_40px_rgba(15,76,69,0.12)] overflow-hidden";

export const ED_PILL_GREEN =
  "inline-flex items-center gap-1.5 rounded-full border border-[#0F4C45]/20 bg-[#0F4C45]/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-[#0F4C45]";

export const ED_PILL_GOLD =
  "inline-flex items-center gap-1.5 rounded-full border border-[#C49A45]/40 bg-[#C49A45]/[0.08] px-2.5 py-0.5 text-[11px] font-medium text-[#0F4C45]";

export const ED_PILL_MUTED =
  "inline-flex items-center gap-1.5 rounded-full border border-[#0F4C45]/15 bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-normal text-[#0F4C45]/65";

export const ED_LEAD_STAGE_BADGE: Record<string, string> = {
  New: "bg-[#C49A45]/[0.10] text-[#0F4C45] border-[#C49A45]/45",
  Contacted: "bg-[#0F4C45]/[0.05] text-[#0F4C45] border-[#0F4C45]/25",
  Interested: "bg-[#C49A45]/[0.16] text-[#0F4C45] border-[#C49A45]/55",
  "Follow-up Required": "bg-[#FFFFFF] text-[#0F4C45] border-[#C49A45]/55",
  Converted: "bg-[#0F4C45] text-[#FFFFFF] border-[#0F4C45]",
  Lost: "bg-[#FFFFFF] text-[#0F4C45]/55 border-[#0F4C45]/15",
};
