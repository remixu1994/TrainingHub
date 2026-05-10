"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  DatabaseZap,
  Dumbbell,
  Goal,
  LayoutDashboard,
} from "lucide-react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import type { Dictionary, Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", key: "dashboard", icon: LayoutDashboard },
  { href: "/analytics", key: "analytics", icon: BarChart3 },
  { href: "/workouts", key: "workouts", icon: Dumbbell },
  { href: "/goals", key: "goals", icon: Goal },
  { href: "/sync", key: "sync", icon: DatabaseZap },
] as const;

export function AppShell({
  children,
  locale,
  t,
}: {
  children: React.ReactNode;
  locale: Locale;
  t: Dictionary;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(41,98,255,0.12),_transparent_34%),linear-gradient(180deg,#f4f7fb_0%,#edf3f9_100%)] text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col lg:grid lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="border-b border-white/70 bg-slate-950 px-5 py-6 text-white shadow-2xl shadow-slate-950/10 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r lg:border-white/10 lg:px-6 lg:py-8">
          <div className="mb-8 flex items-center gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[linear-gradient(135deg,#38bdf8_0%,#22c55e_100%)] text-lg font-black text-slate-950 shadow-lg shadow-sky-500/20">
              S
            </div>
            <div>
              <div className="font-semibold tracking-wide">{t.common.appName}</div>
              <div className="text-sm text-slate-400">{t.common.appSubtitle}</div>
            </div>
          </div>

          <nav className="grid gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition",
                    active
                      ? "border border-cyan-300/35 bg-cyan-400/14 text-cyan-50 shadow-lg shadow-cyan-950/20"
                      : "text-slate-300 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {t.shell.nav[item.key]}
                </Link>
              );
            })}
          </nav>

          <LanguageSwitcher locale={locale} label={t.shell.language} />

          <div className="mt-8 rounded-3xl border border-white/10 bg-white/5 p-5">
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-300">
              <Activity className="h-4 w-4 text-emerald-400" />
              {t.shell.activeTitle}
            </div>
            <div className="text-4xl font-black tracking-tight">74%</div>
            <p className="mt-3 text-sm leading-6 text-slate-400">{t.shell.activeBody}</p>
          </div>
        </aside>

        <main className="min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
