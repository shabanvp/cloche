import { NextResponse } from "next/server";
import { getAuthenticatedCustomerUser } from "@/lib/customerAuth";
import {
  fetchCustomerSavedCollectionsFromDb,
  writeCustomerSavedPrefsToDb,
  type CustomerSavedCollectionRecord,
} from "@/lib/supabase";

export async function GET(req: Request) {
  try {
    const authUser = await getAuthenticatedCustomerUser(req);
    if (!authUser) {
      return NextResponse.json(
        { success: true, authenticated: false, statusCode: 200, data: [] },
        { status: 200 }
      );
    }

    const { data, error } = await fetchCustomerSavedCollectionsFromDb(
      authUser.userId,
      authUser.email
    );
    if (error) {
      return NextResponse.json(
        { success: false, statusCode: 500, error: { code: "FETCH_FAILED", message: error.message } },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, authenticated: true, statusCode: 200, data },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, statusCode: 500, error: { code: "SERVER_ERROR", message: err?.message || "Server error" } },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const authUser = await getAuthenticatedCustomerUser(req);
    if (!authUser) {
      return NextResponse.json(
        { success: false, statusCode: 401, error: { code: "UNAUTHORIZED", message: "Please log in to save collections." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const collectionId = String(body.collectionId || body.id || "").trim();
    if (!collectionId) {
      return NextResponse.json(
        { success: false, statusCode: 400, error: { code: "VALIDATION_ERROR", message: "Collection ID is required." } },
        { status: 400 }
      );
    }

    const isAvailable =
      body.availabilityStatus === "Currently Rented Out"
        ? false
        : body.isAvailable !== undefined
          ? Boolean(body.isAvailable)
          : true;

    const record: CustomerSavedCollectionRecord = {
      collectionId,
      collectionName: String(body.collectionName || body.name || body.title || "Signature Collection").trim(),
      category: String(body.category || "Collection").trim(),
      image: String(body.image || body.coverPhoto || "").trim(),
      price: body.price ?? "",
      vendorId: String(body.vendorId || "").trim(),
      vendorName: String(body.vendorName || "Wedding Studio").trim(),
      vendorSlug: String(body.vendorSlug || "").trim(),
      vendorCategorySlug: String(body.vendorCategorySlug || "").trim(),
      vendorHref: String(body.vendorHref || "/vendors").trim(),
      isAvailable,
      availabilityStatus: isAvailable ? "Available" : "Currently Rented Out",
      savedAt: Number(body.savedAt || Date.now()),
    };

    const { error } = await writeCustomerSavedPrefsToDb(
      authUser.userId,
      authUser.email,
      (styleMap) => {
        const existing: CustomerSavedCollectionRecord[] = Array.isArray(styleMap.savedCollections)
          ? styleMap.savedCollections
          : [];
        const deduped = existing.filter(
          (item) => String(item.collectionId) !== String(record.collectionId)
        );
        return {
          ...styleMap,
          savedCollections: [record, ...deduped],
        };
      }
    );

    if (error) {
      return NextResponse.json(
        { success: false, statusCode: 500, error: { code: "SAVE_FAILED", message: error.message } },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, statusCode: 201, message: "Collection saved!", data: record },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, statusCode: 500, error: { code: "SERVER_ERROR", message: err?.message || "Server error" } },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const authUser = await getAuthenticatedCustomerUser(req);
    if (!authUser) {
      return NextResponse.json(
        { success: false, statusCode: 401, error: { code: "UNAUTHORIZED", message: "Customer login required." } },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const collectionId = String(searchParams.get("collection_id") || searchParams.get("id") || "").trim();
    if (!collectionId) {
      return NextResponse.json(
        { success: false, statusCode: 400, error: { code: "VALIDATION_ERROR", message: "Collection ID is required." } },
        { status: 400 }
      );
    }

    const { error } = await writeCustomerSavedPrefsToDb(
      authUser.userId,
      authUser.email,
      (styleMap) => {
        const existing: CustomerSavedCollectionRecord[] = Array.isArray(styleMap.savedCollections)
          ? styleMap.savedCollections
          : [];
        return {
          ...styleMap,
          savedCollections: existing.filter(
            (item) => String(item.collectionId) !== collectionId
          ),
        };
      }
    );

    if (error) {
      return NextResponse.json(
        { success: false, statusCode: 500, error: { code: "DELETE_FAILED", message: error.message } },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, statusCode: 200, message: "Collection removed from saved collections." },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, statusCode: 500, error: { code: "SERVER_ERROR", message: err?.message || "Server error" } },
      { status: 500 }
    );
  }
}
