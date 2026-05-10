"use client";

import { useRouter } from "next/navigation";

import {
  localeLabel,
  supportedLocales,
  type Locale,
} from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({
  locale,
  label,
}: {
  locale: Locale;
  label: string;
}) {
  const router = useRouter();

  async function setLocale(nextLocale: Locale) {
    await fetch("/api/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: nextLocale }),
    });
    router.refresh();
  }

  return (
    <div className="mt-5">
      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
        {label}
      </div>
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white/5 p-1">
        {supportedLocales.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setLocale(item)}
            className={cn(
              "rounded-xl px-3 py-2 text-xs font-semibold transition",
              item === locale
                ? "bg-cyan-300 text-slate-950"
                : "text-slate-300 hover:bg-white/10 hover:text-white",
            )}
          >
            {localeLabel(item)}
          </button>
        ))}
      </div>
    </div>
  );
}
