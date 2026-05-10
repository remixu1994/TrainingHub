import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

import { TrendBarChart } from "@/components/charts/trend-bar-chart";
import { SyncButton } from "@/components/sync/sync-button";
import { getDashboardData } from "@/lib/analytics";
import { getI18n } from "@/lib/i18n/server";
import { clampPercent, formatDuration, formatMaybeNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<{ range?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const range = [7, 30, 90].includes(Number(params.range)) ? Number(params.range) : 30;
  const { locale, t } = await getI18n();
  const dashboard = await getDashboardData(range, locale);
  const sourceName =
    dashboard.syncStatus.rootPath === "xunji-api"
      ? locale === "zh-CN"
        ? "训记在线 API"
        : "Xunji online API"
      : t.dashboard.sourceName;

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-slate-200/60 backdrop-blur xl:p-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="mb-2 text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
              {t.dashboard.eyebrow}
            </div>
            <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              {t.dashboard.title}
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-500 sm:text-base">
              {t.dashboard.description}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <form action="/workouts" className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                name="q"
                placeholder={t.dashboard.searchPlaceholder}
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-sky-500 sm:w-80"
              />
            </form>
            <SyncButton
              labels={{
                label: t.sync.import,
                pending: t.sync.syncing,
                failed: t.sync.failed,
                completed: t.sync.completed,
              }}
            />
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: t.dashboard.weeklyWorkouts,
            value: `${dashboard.kpis.weeklyWorkoutCount} ${t.common.times}`,
            helper: t.dashboard.weeklyWorkoutsHelper,
          },
          {
            label: t.dashboard.totalCalories,
            value: `${formatMaybeNumber(dashboard.kpis.totalCalories, undefined, locale)} kcal`,
            helper: `${range} ${t.dashboard.rangeHelper}`,
          },
          {
            label: t.dashboard.averageHeartRate,
            value:
              dashboard.kpis.averageBpm === null
                ? t.common.noData
                : `${dashboard.kpis.averageBpm} bpm`,
            helper: t.dashboard.averageHeartRateHelper,
          },
          {
            label: t.dashboard.weightChange,
            value:
              dashboard.kpis.weightChange === null
                ? t.common.noData
                : `${dashboard.kpis.weightChange > 0 ? "+" : ""}${dashboard.kpis.weightChange} kg`,
            helper: t.dashboard.weightChangeHelper,
          },
        ].map((item) => (
          <article
            key={item.label}
            className="rounded-[1.8rem] border border-white/70 bg-white/85 p-5 shadow-lg shadow-slate-200/50"
          >
            <div className="text-sm text-slate-500">{item.label}</div>
            <div className="mt-3 text-3xl font-black tracking-tight text-slate-950">{item.value}</div>
            <div className="mt-2 text-sm text-emerald-600">{item.helper}</div>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.45fr_0.95fr]">
        <div className="space-y-6">
          <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-950">{t.dashboard.trendTitle}</h2>
                <p className="mt-1 text-sm text-slate-500">{t.dashboard.trendDescription}</p>
              </div>
              <div className="inline-flex rounded-full bg-slate-100 p-1">
                {[7, 30, 90].map((item) => (
                  <Link
                    key={item}
                    href={`/?range=${item}`}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                      item === range ? "bg-white text-sky-600 shadow-sm" : "text-slate-500"
                    }`}
                  >
                    {item} {t.common.days}
                  </Link>
                ))}
              </div>
            </div>
            <TrendBarChart data={dashboard.trendData} label={t.analytics.calories} />
          </article>

          <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-950">{t.dashboard.recentTitle}</h2>
                <p className="mt-1 text-sm text-slate-500">{t.dashboard.recentDescription}</p>
              </div>
              <Link href="/workouts" className="text-sm font-semibold text-sky-600">
                {t.common.viewAll}
              </Link>
            </div>
            <div className="space-y-3">
              {dashboard.recentSessions.map((session) => (
                <div
                  key={session.id}
                  className="grid gap-3 rounded-[1.6rem] border border-slate-200 bg-slate-50/80 p-4 md:grid-cols-[1fr_auto]"
                >
                  <div>
                    <div className="text-base font-semibold text-slate-950">{session.title}</div>
                    <div className="mt-1 text-sm text-slate-500">
                      {session.sessionDate.toLocaleDateString(locale)} · {formatDuration(session.durationSec, locale)} ·{" "}
                      {session.distanceKm ? `${session.distanceKm.toFixed(2)} km` : t.dashboard.noDistance} ·{" "}
                      {session.calories ? `${Math.round(session.calories)} kcal` : t.dashboard.noCalories}
                    </div>
                    {session.note ? (
                      <div className="mt-2 text-sm text-slate-500">{session.note}</div>
                    ) : null}
                  </div>
                  <div className="inline-flex items-start justify-start">
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                      {t.common.synced}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </div>

        <div className="space-y-6">
          <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
            <h2 className="text-xl font-bold text-slate-950">{t.dashboard.goalsTitle}</h2>
            <p className="mt-1 text-sm text-slate-500">{t.dashboard.goalsDescription}</p>
            <div className="mt-5 space-y-4">
              {dashboard.goals.map((goal) => {
                const progress = clampPercent(goal.progress);
                return (
                  <div key={goal.id}>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-800">{goal.label}</span>
                      <span className="text-slate-500">
                        {goal.currentValue === null
                          ? t.common.missingData
                          : `${formatMaybeNumber(goal.currentValue, undefined, locale)} / ${formatMaybeNumber(goal.targetValue, undefined, locale)}`}
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[linear-gradient(90deg,#2563eb_0%,#22c55e_100%)]"
                        style={{ width: `${progress ?? 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </article>

          <article className="rounded-[2rem] border border-sky-100 bg-[linear-gradient(135deg,rgba(239,246,255,0.95),rgba(236,253,245,0.95))] p-6 shadow-lg shadow-slate-200/40">
            <h2 className="text-xl font-bold text-slate-950">{t.dashboard.insightsTitle}</h2>
            <div className="mt-4 space-y-4">
              {dashboard.insights.map((item) => (
                <div key={item.title} className="rounded-[1.4rem] bg-white/80 p-4">
                  <div className="font-semibold text-slate-900">{item.title}</div>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{item.body}</p>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
            <h2 className="text-xl font-bold text-slate-950">{t.dashboard.syncTitle}</h2>
            <div className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">{t.dashboard.lastSync}</span>
                <span className="font-semibold text-slate-900">
                  {dashboard.syncStatus.lastSyncedAt
                    ? new Date(dashboard.syncStatus.lastSyncedAt).toLocaleString(locale)
                    : t.common.neverSynced}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">{t.dashboard.source}</span>
                <span className="font-semibold text-slate-900">{sourceName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">{t.dashboard.totalRecords}</span>
                <span className="font-semibold text-slate-900">
                  {dashboard.syncStatus.totalSessionCount} {t.common.records}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">{t.dashboard.syncRoot}</span>
                <span className="max-w-[60%] truncate text-right font-medium text-slate-700">
                  {dashboard.syncStatus.rootPath ?? t.common.notConfigured}
                </span>
              </div>
            </div>
            <Link
              href="/sync"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-sky-600"
            >
              {t.dashboard.syncDetails}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </article>
        </div>
      </section>
    </div>
  );
}
