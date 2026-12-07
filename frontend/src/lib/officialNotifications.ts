import { supabaseFetch } from "@/lib/supabase";
import { readVersionSection, upsertVersionSection } from "@/lib/photographerData";

export const OFFICIAL_CLOCHE_CONVERSATION_ID = "conv-official-cloche";
export const OFFICIAL_CLOCHE_SENDER_NAME = "CLOCHE";
export const OFFICIAL_CLOCHE_AVATAR = "/logo.png";
export const OFFICIAL_CLOCHE_APPROVAL_KEY = "vendor_approved";
export const OFFICIAL_CLOCHE_APPROVAL_TITLE = "Vendor Registration Approved";

export const OFFICIAL_CLOCHE_APPROVAL_MESSAGE = [
  "Congratulations! Your vendor registration has been successfully reviewed and approved by the CLOCHE team.",
  "",
  "Your vendor account is now approved. You can log in to CLOCHE and access your vendor dashboard to manage your business profile, services, enquiries and other available features.",
  "",
  "Welcome to CLOCHE! We're happy to have you with us.",
].join("\n");

export interface OfficialClocheNotification {
  id: string;
  key: string;
  vendorId: string;
  senderName: string;
  title: string;
  text: string;
  createdAt: string;
  isRead: boolean;
  readAt: string | null;
  approvedByName?: string;
}

function normalizeNotification(raw: any, fallbackVendorId: string): OfficialClocheNotification | null {
  if (!raw || typeof raw !== "object") return null;
  const text = String(raw.text || raw.body || "").trim();
  if (!text) return null;
  const vendorId = String(raw.vendorId || raw.metadata?.vendorId || fallbackVendorId).trim();
  const key = String(raw.key || raw.metadata?.event || OFFICIAL_CLOCHE_APPROVAL_KEY).trim();
  return {
    id: String(raw.id || `notif-cloche-${key}-${vendorId}`),
    key,
    vendorId,
    senderName: String(raw.senderName || OFFICIAL_CLOCHE_SENDER_NAME),
    title: String(raw.title || OFFICIAL_CLOCHE_APPROVAL_TITLE),
    text,
    createdAt: String(raw.createdAt || raw.created_at || new Date().toISOString()),
    isRead: Boolean(raw.isRead ?? raw.is_read ?? false),
    readAt: raw.readAt ? String(raw.readAt) : raw.read_at ? String(raw.read_at) : null,
    approvedByName: raw.approvedByName ? String(raw.approvedByName) : undefined,
  };
}

async function fetchNotificationHistoryForVendor(vendorId: string, userId?: string | null) {
  if (!userId) return [] as OfficialClocheNotification[];
  try {
    const res = await supabaseFetch<any[]>(
      `notification_history?recipient_user_id=eq.${encodeURIComponent(userId)}&channel=eq.in_app&order=created_at.asc&limit=50`
    );
    if (res.error || !Array.isArray(res.data)) return [];
    const results: OfficialClocheNotification[] = [];
    for (const row of res.data) {
      const meta = row?.metadata && typeof row.metadata === "object" ? row.metadata : {};
      if (meta.source !== "cloche_official") continue;
      if (meta.vendorId && String(meta.vendorId) !== String(vendorId)) continue;
      const normalized = normalizeNotification(row, vendorId);
      if (normalized) results.push(normalized);
    }
    return results;
  } catch {
    return [];
  }
}

export async function listVendorOfficialNotifications(
  vendorId: string,
  userId?: string | null
): Promise<OfficialClocheNotification[]> {
  if (!vendorId) return [];

  const [categoryMeta, historyRows] = await Promise.all([
    readVersionSection<Record<string, any>>(vendorId, "category_details").catch(() => ({} as Record<string, any>)),
    fetchNotificationHistoryForVendor(vendorId, userId),
  ]);

  const rawSectionList = Array.isArray(categoryMeta?.officialNotifications)
    ? categoryMeta.officialNotifications
    : [];

  const deduped = new Map<string, OfficialClocheNotification>();

  for (const raw of rawSectionList) {
    const item = normalizeNotification(raw, vendorId);
    if (!item) continue;
    deduped.set(`${item.key}:${item.vendorId}`, item);
  }

  for (const histItem of historyRows) {
    const dedupeKey = `${histItem.key}:${histItem.vendorId}`;
    const existing = deduped.get(dedupeKey);
    if (!existing) {
      deduped.set(dedupeKey, histItem);
    } else {
      deduped.set(dedupeKey, {
        ...existing,
        isRead: Boolean(existing.isRead || histItem.isRead),
        readAt: existing.readAt || histItem.readAt || null,
      });
    }
  }

  return Array.from(deduped.values()).sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
}

export async function deliverVendorApprovalNotification(params: {
  vendorId: string;
  userId?: string | null;
  approvedByUserId?: string | null;
  approvedByName?: string | null;
}): Promise<{
  delivered: boolean;
  duplicatePrevented: boolean;
  notification: OfficialClocheNotification;
}> {
  const { vendorId, userId, approvedByUserId, approvedByName } = params;

  const existingList = await listVendorOfficialNotifications(vendorId, userId);
  const existingApproval = existingList.find(
    (item) => item.key === OFFICIAL_CLOCHE_APPROVAL_KEY && item.vendorId === vendorId
  );

  if (existingApproval) {
    // Ensure section cache is hydrated if it previously came only from notification_history
    const categoryMeta = await readVersionSection<Record<string, any>>(vendorId, "category_details").catch(
      () => ({} as Record<string, any>)
    );
    const inSection = Array.isArray(categoryMeta?.officialNotifications)
      ? categoryMeta.officialNotifications.some(
          (item: any) => item?.key === OFFICIAL_CLOCHE_APPROVAL_KEY
        )
      : false;
    if (!inSection) {
      await upsertVersionSection(
        vendorId,
        "category_details",
        { officialNotifications: [...existingList] },
        approvedByUserId || userId || undefined
      ).catch(() => false);
    }
    return {
      delivered: false,
      duplicatePrevented: true,
      notification: existingApproval,
    };
  }

  const nowIso = new Date().toISOString();
  const notification: OfficialClocheNotification = {
    id: `notif-cloche-approved-${vendorId}`,
    key: OFFICIAL_CLOCHE_APPROVAL_KEY,
    vendorId,
    senderName: OFFICIAL_CLOCHE_SENDER_NAME,
    title: OFFICIAL_CLOCHE_APPROVAL_TITLE,
    text: OFFICIAL_CLOCHE_APPROVAL_MESSAGE,
    createdAt: nowIso,
    isRead: false,
    readAt: null,
    approvedByName: approvedByName || "CLOCHE Team",
  };

  const categoryMeta = await readVersionSection<Record<string, any>>(vendorId, "category_details").catch(
    () => ({} as Record<string, any>)
  );
  const currentSectionList = Array.isArray(categoryMeta?.officialNotifications)
    ? categoryMeta.officialNotifications
    : [];

  const sectionSaved = await upsertVersionSection(
    vendorId,
    "category_details",
    { officialNotifications: [...currentSectionList, notification] },
    approvedByUserId || userId || undefined
  );

  let historySaved = false;
  if (userId) {
    try {
      const res = await supabaseFetch("notification_history", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          recipient_user_id: userId,
          channel: "in_app",
          title: OFFICIAL_CLOCHE_APPROVAL_TITLE,
          body: OFFICIAL_CLOCHE_APPROVAL_MESSAGE,
          metadata: {
            source: "cloche_official",
            event: OFFICIAL_CLOCHE_APPROVAL_KEY,
            vendorId,
            notificationId: notification.id,
          },
          is_read: false,
          created_at: nowIso,
        }),
      });
      historySaved = !res.error;
    } catch {
      historySaved = false;
    }
  }

  return {
    delivered: sectionSaved || historySaved,
    duplicatePrevented: false,
    notification,
  };
}

export async function markVendorOfficialNotificationsRead(
  vendorId: string,
  userId?: string | null
): Promise<boolean> {
  if (!vendorId) return false;
  const nowIso = new Date().toISOString();
  const existingList = await listVendorOfficialNotifications(vendorId, userId);

  if (existingList.length === 0) return true;

  const updatedList = existingList.map((item) =>
    item.isRead
      ? item
      : {
          ...item,
          isRead: true,
          readAt: item.readAt || nowIso,
        }
  );

  const sectionSaved = await upsertVersionSection(
    vendorId,
    "category_details",
    { officialNotifications: updatedList },
    userId || undefined
  ).catch(() => false);

  if (userId) {
    try {
      await supabaseFetch(
        `notification_history?recipient_user_id=eq.${encodeURIComponent(userId)}&channel=eq.in_app&is_read=eq.false`,
        {
          method: "PATCH",
          body: JSON.stringify({
            is_read: true,
            read_at: nowIso,
          }),
        }
      );
    } catch {
      // Ignore if notification_history table is unavailable in lightweight test stubs
    }
  }

  return sectionSaved;
}
