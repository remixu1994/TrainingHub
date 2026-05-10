import { NextResponse } from "next/server";

import { LOCALE_COOKIE, resolveLocale } from "@/lib/i18n/config";

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => ({}))) as { locale?: string };
  const locale = resolveLocale(payload.locale);
  const response = NextResponse.json({ locale });

  response.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  return response;
}
