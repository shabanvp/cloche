import { NextResponse } from "next/server";
import { getAuthenticatedCustomerUser } from "@/lib/customerAuth";
import {
  readCustomerSavedPrefsFromDb,
  writeCustomerSavedPrefsToDb,
  type CustomerSavedInspirationRecord,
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

    const { styleMap, error } = await readCustomerSavedPrefsFromDb(
      authUser.userId,
      authUser.email
    );
    if (error) {
      return NextResponse.json(
        { success: false, statusCode: 500, error: { code: "FETCH_FAILED", message: error.message } },
        { status: 500 }
      );
    }

    const items: CustomerSavedInspirationRecord[] = Array.isArray(styleMap.savedInspirations)
      ? styleMap.savedInspirations
      : [];

    return NextResponse.json(
      { success: true, authenticated: true, statusCode: 200, data: items },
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
        { success: false, statusCode: 401, error: { code: "UNAUTHORIZED", message: "Please log in to save inspirations." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json(
        { success: false, statusCode: 400, error: { code: "VALIDATION_ERROR", message: "Inspiration ID is required." } },
        { status: 400 }
      );
    }

    const record: CustomerSavedInspirationRecord = {
      id,
      title: String(body.title || "Wedding Inspiration").trim(),
      category: String(body.category || "Inspiration").trim(),
      image: String(body.image || "").trim(),
      savedAt: Number(body.savedAt || Date.now()),
    };

    const { error } = await writeCustomerSavedPrefsToDb(
      authUser.userId,
      authUser.email,
      (styleMap) => {
        const existing: CustomerSavedInspirationRecord[] = Array.isArray(styleMap.savedInspirations)
          ? styleMap.savedInspirations
          : [];
        const deduped = existing.filter((item) => String(item.id) !== record.id);
        return {
          ...styleMap,
          savedInspirations: [record, ...deduped],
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
      { success: true, statusCode: 201, message: "Inspiration saved!", data: record },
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
    const id = String(searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json(
        { success: false, statusCode: 400, error: { code: "VALIDATION_ERROR", message: "Inspiration ID is required." } },
        { status: 400 }
      );
    }

    const { error } = await writeCustomerSavedPrefsToDb(
      authUser.userId,
      authUser.email,
      (styleMap) => {
        const existing: CustomerSavedInspirationRecord[] = Array.isArray(styleMap.savedInspirations)
          ? styleMap.savedInspirations
          : [];
        return {
          ...styleMap,
          savedInspirations: existing.filter((item) => String(item.id) !== id),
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
      { success: true, statusCode: 200, message: "Inspiration removed." },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, statusCode: 500, error: { code: "SERVER_ERROR", message: err?.message || "Server error" } },
      { status: 500 }
    );
  }
}
