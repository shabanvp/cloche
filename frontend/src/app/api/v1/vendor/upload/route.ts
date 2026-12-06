import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/rbac";
import { getSupabaseAuthHeaders, getSupabaseConfig } from "@/lib/supabase";

export const runtime = "nodejs";

const BUCKET_UNAVAILABLE_TTL_MS = 5 * 60 * 1000;
const unavailableStorageBuckets = new Map<string, number>();
const cachedCloudinaryPresets = new Map<string, string>();

function signCloudinaryParams(params: Record<string, string>, apiSecret: string): string {
  const payload = Object.entries(params)
    .filter(([, value]) => value !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  return createHash("sha1").update(`${payload}${apiSecret}`).digest("hex");
}

async function uploadToCloudinaryServer(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string,
  folder: string,
  isDoc: boolean
): Promise<{ url: string; publicId?: string; error?: string }> {
  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    "dycwsnzyd";
  const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();
  const resourceType = isDoc && mimeType === "application/pdf" ? "raw" : "image";
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;
  const fileBlob = new Blob([new Uint8Array(fileBuffer)], {
    type: mimeType || (isDoc ? "application/pdf" : "image/jpeg"),
  });

  // 1. Prefer signed upload when credentials are present
  if (apiKey && apiSecret) {
    try {
      const timestamp = Math.round(Date.now() / 1000).toString();
      const signature = signCloudinaryParams({ folder, timestamp }, apiSecret);
      const fd = new FormData();
      fd.append("file", fileBlob, fileName);
      fd.append("folder", folder);
      fd.append("api_key", apiKey);
      fd.append("timestamp", timestamp);
      fd.append("signature", signature);
      const res = await fetch(endpoint, { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.secure_url) {
        return { url: String(data.secure_url), publicId: data.public_id };
      }
    } catch (_) {}
  }

  // 2. Fallback to configured unsigned upload presets (prioritizing last known working preset)
  const rawPresets = [
    cachedCloudinaryPresets.get(cloudName),
    process.env.CLOUDINARY_UPLOAD_PRESET,
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET,
    "cloche_upload",
    "cloche_uploads",
    "ml_default",
  ];
  const presets = rawPresets.filter(
    (p, idx, arr): p is string => Boolean(p) && arr.indexOf(p) === idx
  );

  let lastError = "Cloudinary upload failed.";
  for (const preset of presets) {
    try {
      const fd = new FormData();
      fd.append("file", fileBlob, fileName);
      fd.append("upload_preset", preset);
      fd.append("folder", folder);
      const res = await fetch(endpoint, { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.secure_url) {
        cachedCloudinaryPresets.set(cloudName, preset);
        return { url: String(data.secure_url), publicId: data.public_id };
      }
      if (data?.error?.message) lastError = String(data.error.message);
    } catch (e: any) {
      lastError = e?.message || lastError;
    }
  }

  return { url: "", error: lastError };
}

function isUuid(val: string | null | undefined): val is string {
  return Boolean(
    val &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        val
      )
  );
}

export async function POST(req: Request) {
  try {
    const { url, serviceKey } = getSupabaseConfig();

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const kind = (formData.get("kind") as string) || "gallery";
    const docKey = (formData.get("doc_key") as string) || null;
    let userId = (formData.get("user_id") as string) || null;
    let vendorId = (formData.get("vendor_id") as string) || null;

    if (!file) {
      return NextResponse.json(
        { success: false, statusCode: 400, error: { code: "NO_FILE", message: "No file provided." } },
        { status: 400 }
      );
    }

    const auth = getAuthenticatedUser(req as any);
    if (auth) {
      userId = userId || auth.userId || auth.id;
    }

    // Start vendorId resolution concurrently so DB lookup overlaps file reading & upload
    const vendorIdPromise: Promise<string | null> =
      !isUuid(vendorId) && isUuid(userId) && url && serviceKey
        ? fetch(
            `${url}/rest/v1/vendors?user_id=eq.${encodeURIComponent(userId)}&deleted_at=is.null&select=id&limit=1`,
            {
              headers: getSupabaseAuthHeaders(serviceKey),
              cache: "no-store",
            }
          )
            .then(async (vRes) => {
              if (!vRes?.ok) return null;
              const vRows = await vRes.json().catch(() => []);
              return Array.isArray(vRows) && vRows[0]?.id ? String(vRows[0].id) : null;
            })
            .catch(() => null)
        : Promise.resolve(vendorId);

    const isDoc = kind === "document" && docKey !== "logo";
    const bucket = isDoc ? "partner-documents" : "partner-media";
    const origName = file.name || (isDoc ? "document.pdf" : "photo.jpg");
    const ext =
      (origName.split(".").pop() || "jpg")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 5) || "jpg";
    const fileUid = (userId || vendorId || "general").replace(/[^a-zA-Z0-9_-]/g, "_");
    const fileName = isDoc
      ? `${(docKey || "doc").replace(/[^a-z0-9A-Z_-]/g, "_")}-${Date.now()}.${ext}`
      : `${crypto.randomUUID()}.${ext}`;
    const storagePath = `${fileUid}/${fileName}`;
    const mimeType = file.type || (isDoc && ext === "pdf" ? "application/pdf" : "image/jpeg");
    const fileBuffer = Buffer.from(await file.arrayBuffer());

    let publicUrl = "";
    let storageBucket = bucket;
    let finalPath = storagePath;
    let storageErr = "";

    const bucketCacheKey = url ? `${url}::${bucket}` : "";
    const skipSupabaseBucket =
      Boolean(bucketCacheKey) &&
      (unavailableStorageBuckets.get(bucketCacheKey) || 0) > Date.now();

    // 1. Try Supabase Storage when valid serviceKey is available (preserving path slashes)
    if (url && serviceKey && !skipSupabaseBucket) {
      const encodedPath = storagePath
        .split("/")
        .map((seg) => encodeURIComponent(seg))
        .join("/");
      const uploadRes = await fetch(`${url}/storage/v1/object/${bucket}/${encodedPath}`, {
        method: "POST",
        headers: getSupabaseAuthHeaders(serviceKey, {
          "Content-Type": mimeType,
          "x-upsert": "true",
        }),
        body: fileBuffer,
      }).catch(() => null);

      if (uploadRes?.ok) {
        publicUrl = `${url}/storage/v1/object/public/${bucket}/${storagePath}`;
      } else if (uploadRes) {
        storageErr = await uploadRes.text().catch(() => `HTTP ${uploadRes.status}`);
        if (uploadRes.status === 404 || /bucket not found/i.test(storageErr)) {
          unavailableStorageBuckets.set(bucketCacheKey, Date.now() + BUCKET_UNAVAILABLE_TTL_MS);
        }
        console.warn("[VENDOR_UPLOAD] Supabase Storage failed, trying Cloudinary:", storageErr);
      }
    }

    // 2. Fallback to Cloudinary (works regardless of SUPABASE_SERVICE_ROLE_KEY / Storage RLS)
    if (!publicUrl) {
      const folder = isDoc
        ? `cloche/vendors/docs/${fileUid}`
        : kind === "logo"
          ? `cloche/vendors/logos/${fileUid}`
          : `cloche/vendors/gallery/${fileUid}`;
      const cloud = await uploadToCloudinaryServer(fileBuffer, origName, mimeType, folder, isDoc);
      if (cloud.url) {
        publicUrl = cloud.url;
        storageBucket = "cloudinary";
        finalPath = cloud.publicId || storagePath;
      } else {
        const msg = cloud.error || storageErr || "File storage upload failed.";
        console.error("[VENDOR_UPLOAD] All upload backends failed:", msg);
        return NextResponse.json(
          { success: false, statusCode: 500, error: { code: "STORAGE_ERROR", message: msg } },
          { status: 500 }
        );
      }
    }

    if (!isUuid(vendorId)) {
      vendorId = (await vendorIdPromise) || vendorId;
    }

    // 3. Persist media + vendor_gallery metadata when serviceKey is configured
    let mediaId = `media_${Date.now()}`;
    if (url && serviceKey) {
      const mediaPayload: Record<string, any> = {
        media_type: isDoc ? "document" : "image",
        bucket_name: storageBucket,
        file_path: finalPath,
        original_name: origName,
        mime_type: mimeType,
        file_size_bytes: file.size || fileBuffer.byteLength,
        cdn_url: publicUrl,
        metadata: {
          kind,
          doc_key: docKey,
        },
      };

      if (isUuid(userId)) mediaPayload.user_id = userId;
      if (isUuid(vendorId)) mediaPayload.vendor_id = vendorId;

      const mediaInsertRes = await fetch(`${url}/rest/v1/media`, {
        method: "POST",
        headers: getSupabaseAuthHeaders(serviceKey, {
          "Content-Type": "application/json",
          Prefer: "return=representation",
        }),
        body: JSON.stringify(mediaPayload),
      }).catch(() => null);

      if (mediaInsertRes?.ok) {
        const mRows = await mediaInsertRes.json().catch(() => []);
        if (Array.isArray(mRows) && mRows[0]?.id) {
          mediaId = String(mRows[0].id);

          if (kind === "gallery" && isUuid(vendorId)) {
            await fetch(`${url}/rest/v1/vendor_gallery`, {
              method: "POST",
              headers: getSupabaseAuthHeaders(serviceKey, {
                "Content-Type": "application/json",
                Prefer: "return=minimal",
              }),
              body: JSON.stringify({
                vendor_id: vendorId,
                media_id: mediaId,
                is_cover: false,
                is_featured: false,
              }),
            }).catch(() => null);
          }
        }
      }
    }

    return NextResponse.json(
      {
        success: true,
        statusCode: 200,
        data: {
          id: mediaId,
          path: finalPath,
          url: publicUrl,
          src: publicUrl,
          name: origName,
        },
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("[VENDOR_UPLOAD] Error:", err);
    return NextResponse.json(
      { success: false, statusCode: 500, error: { code: "SERVER_ERROR", message: err.message } },
      { status: 500 }
    );
  }
}
