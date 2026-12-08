import { NextResponse } from "next/server";
import { requireAuthenticatedPhotographer } from "@/lib/photographerAuth";
import { revalidateAllVendorStorefronts } from "@/lib/revalidateStorefronts";
import {
  getSupabaseAuthHeaders,
  getSupabaseConfig,
  saveVendorCatalogItemToDb,
  softDeleteVendorCatalogItemFromDb,
  supabaseFetch,
} from "@/lib/supabase";
import {
  getStudioCollectionConfig,
  resolveOutfitCategoryForStudio,
} from "@/lib/studioCollections";
import type { StudioCollectionItem } from "@/components/vendor/photographer/types";

function mapCatalogRowToCollectionItem(
  row: any,
  config: ReturnType<typeof getStudioCollectionConfig>
): StudioCollectionItem {
  const galleryUrls: string[] = [];
  if (row.image_url) galleryUrls.push(String(row.image_url));
  if (Array.isArray(row.vendor_catalog_images)) {
    const sorted = row.vendor_catalog_images
      .slice()
      .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    for (const img of sorted) {
      if (img?.image_url) galleryUrls.push(String(img.image_url));
    }
  }
  const uniqueImages = Array.from(new Set(galleryUrls.filter(Boolean)));
  const isAvailable = row.is_available !== false;
  const priceNum = Number(row.price || 0);

  return {
    id: String(row.id),
    name: String(row.title || ""),
    title: String(row.title || ""),
    description: String(row.description || ""),
    category: resolveOutfitCategoryForStudio(row.category, config),
    price: Number.isFinite(priceNum) && priceNum > 0 ? priceNum : null,
    priceUnit: String(row.price_unit || "per rental"),
    imageUrl: uniqueImages[0] || "",
    images: uniqueImages,
    isAvailable,
    availabilityStatus: isAvailable ? "Available" : "Currently Rented Out",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function syncCatalogImages(catalogItemId: string, images: string[]) {
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey || !catalogItemId) return;

  await supabaseFetch(
    `vendor_catalog_images?catalog_item_id=eq.${encodeURIComponent(catalogItemId)}`,
    { method: "DELETE" }
  ).catch(() => null);

  for (let i = 0; i < images.length; i++) {
    const imageUrl = String(images[i] || "").trim();
    if (!imageUrl) continue;
    await fetch(`${url}/rest/v1/vendor_catalog_images`, {
      method: "POST",
      headers: getSupabaseAuthHeaders(serviceKey, {
        "Content-Type": "application/json",
      }),
      body: JSON.stringify({
        catalog_item_id: catalogItemId,
        image_url: imageUrl,
        sort_order: i,
      }),
    }).catch(() => null);
  }
}

export async function GET(req: Request) {
  const { context, response } = await requireAuthenticatedPhotographer(req);
  if (response || !context) return response!;

  const config = getStudioCollectionConfig(
    context.categorySlug,
    context.categoryName
  );
  if (!config.eligible) {
    return NextResponse.json(
      {
        error:
          "Collections management is available exclusively for Bridal Studio, Groom Studio, Wedding Studio, and Jewellery vendors.",
        code: "COLLECTIONS_NOT_ELIGIBLE",
      },
      { status: 403 }
    );
  }

  const { data, error } = await supabaseFetch<any[]>(
    `vendor_catalog_items?vendor_id=eq.${encodeURIComponent(
      context.vendorId
    )}&deleted_at=is.null&order=sort_order.asc,created_at.desc&select=*,vendor_catalog_images(*)`
  );

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to load collections." },
      { status: 500 }
    );
  }

  const items = (Array.isArray(data) ? data : []).map((row) =>
    mapCatalogRowToCollectionItem(row, config)
  );

  return NextResponse.json({
    success: true,
    data: items,
    config,
  });
}

export async function POST(req: Request) {
  const { context, response } = await requireAuthenticatedPhotographer(req);
  if (response || !context) return response!;

  const config = getStudioCollectionConfig(
    context.categorySlug,
    context.categoryName
  );
  if (!config.eligible) {
    return NextResponse.json(
      {
        error:
          "Collections management is available exclusively for Bridal Studio, Groom Studio, Wedding Studio, and Jewellery vendors.",
        code: "COLLECTIONS_NOT_ELIGIBLE",
      },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const title = String(body.name || body.title || "").trim();
    if (!title) {
      return NextResponse.json(
        { error: "Collection item name is required." },
        { status: 400 }
      );
    }

    const requestedCat = String(body.category || "").trim().toLowerCase();
    if (
      config.studioType === "bridal-studio" &&
      requestedCat === "groom"
    ) {
      return NextResponse.json(
        { error: "Bridal Studio vendors can add Bridal outfits only." },
        { status: 403 }
      );
    }
    if (
      config.studioType === "groom-studio" &&
      requestedCat === "bridal"
    ) {
      return NextResponse.json(
        { error: "Groom Studio vendors can add Groom outfits only." },
        { status: 403 }
      );
    }

    const outfitCategory = resolveOutfitCategoryForStudio(body.category, config);
    const rawPrice = body.price;
    const parsedPrice =
      rawPrice === undefined || rawPrice === null || rawPrice === ""
        ? 0
        : Number(rawPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return NextResponse.json(
        { error: "Rental price must be a valid non-negative amount." },
        { status: 400 }
      );
    }

    const rawImages = Array.isArray(body.images)
      ? body.images.map((x: any) => String(x || "").trim()).filter(Boolean)
      : [];
    const primaryImage = String(body.imageUrl || body.image_url || rawImages[0] || "").trim();
    const allImages = Array.from(
      new Set([...(primaryImage ? [primaryImage] : []), ...rawImages])
    );

    const isAvailable =
      body.availabilityStatus === "Currently Rented Out"
        ? false
        : body.isAvailable !== undefined
          ? Boolean(body.isAvailable)
          : true;

    const payload: Record<string, any> = {
      vendor_id: context.vendorId,
      category: outfitCategory,
      title,
      description: String(body.description || "").trim() || null,
      image_url: allImages[0] || null,
      price: parsedPrice,
      price_unit: String(body.priceUnit || "per rental").trim() || "per rental",
      sku: `COL-${Date.now().toString(36).toUpperCase()}`,
      stock_quantity: 1,
      is_available: isAvailable,
      status: "published",
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await saveVendorCatalogItemToDb(payload);
    if (error) {
      return NextResponse.json(
        { error: error.message || "Failed to save collection outfit." },
        { status: 500 }
      );
    }

    const saved = Array.isArray(data) ? data[0] : data;
    if (saved?.id && allImages.length > 0) {
      await syncCatalogImages(String(saved.id), allImages);
    }

    revalidateAllVendorStorefronts(context.slug, context.vendorId);

    const mapped = mapCatalogRowToCollectionItem(
      {
        ...saved,
        vendor_catalog_images: allImages.map((u, idx) => ({
          image_url: u,
          sort_order: idx,
        })),
      },
      config
    );

    return NextResponse.json(
      { success: true, data: mapped },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to create collection outfit." },
      { status: 400 }
    );
  }
}

export async function PATCH(req: Request) {
  const { context, response } = await requireAuthenticatedPhotographer(req);
  if (response || !context) return response!;

  const config = getStudioCollectionConfig(
    context.categorySlug,
    context.categoryName
  );
  if (!config.eligible) {
    return NextResponse.json(
      {
        error:
          "Collections management is available exclusively for Bridal Studio, Groom Studio, Wedding Studio, and Jewellery vendors.",
        code: "COLLECTIONS_NOT_ELIGIBLE",
      },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json(
        { error: "Outfit ID is required." },
        { status: 400 }
      );
    }

    const { data: existingRows } = await supabaseFetch<any[]>(
      `vendor_catalog_items?id=eq.${encodeURIComponent(
        id
      )}&vendor_id=eq.${encodeURIComponent(
        context.vendorId
      )}&deleted_at=is.null&select=*,vendor_catalog_images(*)&limit=1`
    );
    const existing = Array.isArray(existingRows) ? existingRows[0] : null;
    if (!existing) {
      return NextResponse.json(
        { error: "Collection outfit not found." },
        { status: 404 }
      );
    }

    const requestedCat = String(body.category || "").trim().toLowerCase();
    if (
      config.studioType === "bridal-studio" &&
      requestedCat === "groom"
    ) {
      return NextResponse.json(
        { error: "Bridal Studio vendors can manage Bridal outfits only." },
        { status: 403 }
      );
    }
    if (
      config.studioType === "groom-studio" &&
      requestedCat === "bridal"
    ) {
      return NextResponse.json(
        { error: "Groom Studio vendors can manage Groom outfits only." },
        { status: 403 }
      );
    }

    const patch: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (body.name !== undefined || body.title !== undefined) {
      const nextTitle = String(body.name ?? body.title ?? "").trim();
      if (!nextTitle) {
        return NextResponse.json(
          { error: "Collection item name cannot be empty." },
          { status: 400 }
        );
      }
      patch.title = nextTitle;
    }

    if (body.description !== undefined) {
      patch.description = String(body.description || "").trim() || null;
    }

    if (body.category !== undefined) {
      patch.category = resolveOutfitCategoryForStudio(body.category, config);
    }

    if (body.price !== undefined) {
      const parsedPrice =
        body.price === null || body.price === "" ? 0 : Number(body.price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        return NextResponse.json(
          { error: "Rental price must be a valid non-negative amount." },
          { status: 400 }
        );
      }
      patch.price = parsedPrice;
    }

    if (body.availabilityStatus !== undefined || body.isAvailable !== undefined) {
      patch.is_available =
        body.availabilityStatus === "Currently Rented Out"
          ? false
          : body.availabilityStatus === "Available"
            ? true
            : Boolean(body.isAvailable);
    }

    let nextImages: string[] | null = null;
    if (Array.isArray(body.images) || body.imageUrl !== undefined || body.image_url !== undefined) {
      const rawImgs = Array.isArray(body.images)
        ? body.images.map((x: any) => String(x || "").trim()).filter(Boolean)
        : [];
      const primaryImg = String(body.imageUrl ?? body.image_url ?? rawImgs[0] ?? "").trim();
      nextImages = Array.from(
        new Set([...(primaryImg ? [primaryImg] : []), ...rawImgs])
      );
      patch.image_url = nextImages[0] || null;
    }

    const { data, error } = await supabaseFetch<any[]>(
      `vendor_catalog_items?id=eq.${encodeURIComponent(
        id
      )}&vendor_id=eq.${encodeURIComponent(context.vendorId)}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(patch),
      }
    );

    if (error) {
      return NextResponse.json(
        { error: error.message || "Failed to update collection outfit." },
        { status: 500 }
      );
    }

    if (nextImages !== null) {
      await syncCatalogImages(id, nextImages);
    }

    revalidateAllVendorStorefronts(context.slug, context.vendorId);

    const updatedRow = Array.isArray(data) && data[0] ? data[0] : { ...existing, ...patch };
    const mapped = mapCatalogRowToCollectionItem(
      {
        ...updatedRow,
        vendor_catalog_images:
          nextImages !== null
            ? nextImages.map((u, idx) => ({ image_url: u, sort_order: idx }))
            : existing.vendor_catalog_images || [],
      },
      config
    );

    return NextResponse.json({ success: true, data: mapped });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update collection outfit." },
      { status: 400 }
    );
  }
}

export async function DELETE(req: Request) {
  const { context, response } = await requireAuthenticatedPhotographer(req);
  if (response || !context) return response!;

  const config = getStudioCollectionConfig(
    context.categorySlug,
    context.categoryName
  );
  if (!config.eligible) {
    return NextResponse.json(
      {
        error:
          "Collections management is available exclusively for Bridal Studio, Groom Studio, Wedding Studio, and Jewellery vendors.",
        code: "COLLECTIONS_NOT_ELIGIBLE",
      },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const id = String(searchParams.get("id") || "").trim();
  if (!id) {
    return NextResponse.json(
      { error: "Outfit ID is required." },
      { status: 400 }
    );
  }

  const { error } = await softDeleteVendorCatalogItemFromDb(id, context.vendorId);
  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to delete outfit." },
      { status: 500 }
    );
  }

  revalidateAllVendorStorefronts(context.slug, context.vendorId);
  return NextResponse.json({ success: true });
}
