import { NextResponse } from "next/server";
import { BRAND_NAME, WEBSITE_TITLE, CURRENCY, LOCALE } from "@/lib/config";

export async function GET() {
  return NextResponse.json({
    brandName: BRAND_NAME,
    websiteTitle: WEBSITE_TITLE,
    currency: CURRENCY,
    locale: LOCALE
  });
}
