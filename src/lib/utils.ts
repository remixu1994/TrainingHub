import { clsx, type ClassValue } from "clsx";

import { defaultLocale, type Locale } from "@/lib/i18n/config";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatMaybeNumber(
  value: number | null | undefined,
  options?: Intl.NumberFormatOptions,
  locale: Locale = defaultLocale,
) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return locale === "zh-CN" ? "暂无数据" : "No data";
  }

  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    ...options,
  }).format(value);
}

export function formatDuration(seconds: number | null | undefined, locale: Locale = defaultLocale) {
  if (!seconds) {
    return locale === "zh-CN" ? "暂无数据" : "No data";
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return locale === "zh-CN" ? `${hours}小时${minutes}分钟` : `${hours}h ${minutes}m`;
  }

  return locale === "zh-CN" ? `${minutes}分钟` : `${minutes}m`;
}

export function clampPercent(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return null;
  }

  return Math.max(0, Math.min(100, value));
}
