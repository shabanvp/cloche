import { createHash, randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedCustomerUser } from "@/lib/customerAuth";
import {
  getSupabaseAuthHeaders,
  getSupabaseConfig,
  updateCustomerUserProfileInDb,
} from "@/lib/supabase";

export const runtime = "nodejs";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

function signCloudinaryParams(params: Record<string, string>, apiSecret: string) {
  const payload = Object.entries(params)
    .filter(([, value]) => value !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  return createHash("sha1").update(`${payload}${apiSecret}`).digest("hex");
}

async function uploadAvatarToCloudinary(
  buffer: Buffer,
  fileName: string,
  mimeType: string,
  folder: string
): Promise<{ url: string; error?: string }> {
  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    "dycwsnzyd";
  const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
  const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });

  if (apiKey && apiSecret) {
    try {
      const timestamp = Math.round(Date.now() / 1000).toString();
      const signature = signCloudinaryParams({ folder, timestamp }, apiSecret);
      const fd = new FormData();
      fd.append("file", blob, fileName);
      fd.append("folder", folder);
      fd.append("api_key", apiKey);
      fd.append("timestamp", timestamp);
      fd.append("signature", signature);
      const res = await fetch(endpoint, { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.secure_url) {
        return { url: String(data.secure_url) };
      }
    } catch {}
  }

  const presets = [
    process.env.CLOUDINARY_UPLOAD_PRESET,
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET,
    "cloche_upload",
    "cloche_uploads",
    "ml_default",
  ].filter((p, idx, arr): p is string => Boolean(p) && arr.indexOf(p) === idx);

  let lastError = "Cloud storage upload failed.";
  for (const preset of presets) {
    try {
      const fd = new FormData();
      fd.append("file", blob, fileName);
      fd.append("upload_preset", preset);
      fd.append("folder", folder);
      const res = await fetch(endpoint, { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.secure_url) {
        return { url: String(data.secure_url) };
      }
      if (data?.error?.message) lastError = String(data.error.message);
    } catch (err: any) {
      lastError = err?.message || lastError;
    }
  }

  return { url: "", error: lastError };
}

export async function POST(req: Request) {
  try {
    const authUser = await getAuthenticatedCustomerUser(req);
    if (!authUser) {
      return NextResponse.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Customer login required." } },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Please select an image file." } },
        { status: 400 }
      );
    }

    const rawMime = String(file.type || "").toLowerCase().trim();
    const rawExt = (file.name.split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const isValidExt = ["jpg", "jpeg", "png", "webp"].includes(rawExt);
    if (!ALLOWED_MIME_TYPES.has(rawMime) && !(rawMime === "" && isValidExt)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_FILE_TYPE",
            message: "Unsupported image format. Please choose a JPG, PNG, or WebP image.",
          },
        },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "FILE_TOO_LARGE",
            message: "Profile photo must be 5 MB or smaller.",
          },
        },
        { status: 400 }
      );
    }

    const mimeType =
      ALLOWED_MIME_TYPES.has(rawMime)
        ? rawMime === "image/jpg"
          ? "image/jpeg"
          : rawMime
        : rawExt === "png"
          ? "image/png"
          : rawExt === "webp"
            ? "image/webp"
            : "image/jpeg";
    const ext =
      mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
    const safeUserId = authUser.userId.replace(/[^a-zA-Z0-9_-]/g, "_");
    const storagePath = `customers/${safeUserId}/avatar-${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { url: supabaseUrl, serviceKey } = getSupabaseConfig();
    let avatarUrl = "";
    let storageError = "";

    // 1. Upload to Supabase Storage bucket reused across platform
    if (supabaseUrl && serviceKey) {
      const encodedPath = storagePath
        .split("/")
        .map((seg) => encodeURIComponent(seg))
        .join("/");
      const uploadRes = await fetch(
        `${supabaseUrl}/storage/v1/object/partner-media/${encodedPath}`,
        {
          method: "POST",
          headers: getSupabaseAuthHeaders(serviceKey, {
            "Content-Type": mimeType,
            "x-upsert": "true",
          }),
          body: buffer,
        }
      ).catch(() => null);

      if (uploadRes?.ok) {
        avatarUrl = `${supabaseUrl}/storage/v1/object/public/partner-media/${storagePath}`;
      } else if (uploadRes) {
        storageError = await uploadRes.text().catch(() => `HTTP ${uploadRes.status}`);
      }
    }

    // 2. Fallback to Cloudinary if Supabase Storage bucket upload isn't available
    if (!avatarUrl) {
      const cloud = await uploadAvatarToCloudinary(
        buffer,
        file.name || `avatar.${ext}`,
        mimeType,
        `cloche/customers/${safeUserId}`
      );
      if (cloud.url) {
        avatarUrl = cloud.url;
      } else {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "UPLOAD_FAILED",
              message: cloud.error || storageError || "Failed to store profile photo.",
            },
          },
          { status: 500 }
        );
      }
    }

    // 3. Persist avatar_url on existing users table row
    const { error: dbErr } = await updateCustomerUserProfileInDb(authUser.userId, {
      avatar_url: avatarUrl,
    });
    if (dbErr) {
      return NextResponse.json(
        { success: false, error: { code: "DB_UPDATE_FAILED", message: dbErr.message } },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        statusCode: 200,
        data: { avatarUrl },
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err?.message || "Upload failed." } },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const authUser = await getAuthenticatedCustomerUser(req);
    if (!authUser) {
      return NextResponse.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Customer login required." } },
        { status: 401 }
      );
    }

    const { error: dbErr } = await updateCustomerUserProfileInDb(authUser.userId, {
      avatar_url: null,
    });
    if (dbErr) {
      return NextResponse.json(
        { success: false, error: { code: "DB_UPDATE_FAILED", message: dbErr.message } },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        statusCode: 200,
        data: { avatarUrl: null },
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err?.message || "Remove failed." } },
      { status: 500 }
    );
  }
}
