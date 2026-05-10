import { cookies } from "next/headers";

import {
  defaultLocale,
  getDictionary,
  LOCALE_COOKIE,
  resolveLocale,
  type Locale,
} from "@/lib/i18n/config";

export async function getCurrentLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  return resolveLocale(cookieStore.get(LOCALE_COOKIE)?.value ?? defaultLocale);
}

export async function getI18n() {
  const locale = await getCurrentLocale();
  return {
    locale,
    t: getDictionary(locale),
  };
}
