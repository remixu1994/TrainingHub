import type { Metadata } from "next";
import { Geist_Mono, Noto_Sans_SC } from "next/font/google";

import { AppShell } from "@/components/layout/app-shell";
import { getI18n } from "@/lib/i18n/server";

import "./globals.css";

const sans = Noto_Sans_SC({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const mono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sun Training Hub",
  description: "Personal fitness data center for Xunji workouts, goals, analytics, and sync status.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { locale, t } = await getI18n();

  return (
    <html lang={locale} className={`${sans.variable} ${mono.variable}`}>
      <body className="font-sans">
        <AppShell locale={locale} t={t}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
