import { Activity, Flame, Layers3, Trophy } from "lucide-react";

import { AnalyticsChart } from "@/components/charts/analytics-chart";
import { DistributionPie } from "@/components/charts/distribution-pie";
import { CoachPanel } from "@/components/coach/coach-panel";
import { getCoachStatus, getLatestAnalysis } from "@/lib/ai/coach";
import { getAnalyticsData } from "@/lib/analytics";
import { getI18n } from "@/lib/i18n/server";
import { formatMaybeNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams?: Promise<{ range?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const range = [7, 30, 90].includes(Number(params.range)) ? Number(params.range) : 30;
  const { locale, t } = await getI18n();
  const [data, coachStatus, analysisData] = await Promise.all([
    getAnalyticsData(range, locale),
    getCoachStatus(),
    getLatestAnalysis(range, locale),
  ]);

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-slate-200/50">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
              {t.analytics.eyebrow}
            </div>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
              {t.analytics.title}
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-500">
              {t.analytics.description}
            </p>
          </div>
          <div className="inline-flex rounded-full bg-slate-100 p-1">
            {[7, 30, 90].map((item) => (
              <a
                key={item}
                href={`/analytics?range=${item}`}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  item === range ? "bg-white text-sky-600 shadow-sm" : "text-slate-500"
                }`}
              >
                {item} {t.common.days}
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          {
            label: t.analytics.totalSets,
            value: data.strengthSummary.totalSets,
            icon: Layers3,
          },
          {
            label: t.analytics.totalReps,
            value: data.strengthSummary.totalReps,
            icon: Activity,
          },
          {
            label: t.analytics.estimatedVolume,
            value: `${formatMaybeNumber(data.strengthSummary.totalVolume, undefined, locale)} kg`,
            icon: Flame,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <article
              key={item.label}
              className="rounded-[1.8rem] border border-white/70 bg-white/85 p-5 shadow-lg shadow-slate-200/50"
            >
              <div className="flex items-center justify-between">
                <div className="text-sm text-slate-500">{item.label}</div>
                <div className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-100 text-slate-900">
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4 text-3xl font-black tracking-tight text-slate-950">{item.value}</div>
            </article>
          );
        })}
      </section>

      <CoachPanel
        rangeDays={range}
        locale={locale}
        t={t.coach}
        initialStatus={coachStatus}
        initialAnalysis={
          analysisData.latest
            ? {
                id: analysisData.latest.id,
                rangeDays: analysisData.latest.rangeDays,
                language: analysisData.latest.language,
                provider: analysisData.latest.provider,
                model: analysisData.latest.model,
                status: analysisData.latest.status,
                finishedAt: analysisData.latest.finishedAt?.toISOString() ?? null,
                resultJson: analysisData.latest.resultJson,
                resultMarkdown: analysisData.latest.resultMarkdown,
                errorMessage: analysisData.latest.errorMessage,
              }
            : null
        }
      />

      <section className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
        <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-950">{t.analytics.chartTitle}</h2>
            <p className="mt-1 text-sm text-slate-500">{t.analytics.chartDescription}</p>
          </div>
          <AnalyticsChart
            data={data.trend}
            labels={{ calories: t.analytics.calories, workoutCount: t.analytics.workoutCount }}
          />
        </article>

        <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-950">{t.analytics.distributionTitle}</h2>
            <p className="mt-1 text-sm text-slate-500">{t.analytics.distributionDescription}</p>
          </div>
          <DistributionPie data={data.typeDistribution} />
          <div className="mt-4 grid gap-2">
            {data.typeDistribution.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <span className="text-slate-500">{item.name}</span>
                <span className="font-semibold text-slate-900">{item.value}</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_1fr]">
        <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
          <div className="mb-6 flex items-center gap-3">
            <Trophy className="h-5 w-5 text-amber-500" />
            <h2 className="text-xl font-bold text-slate-950">{t.analytics.topExercises}</h2>
          </div>
          <div className="space-y-3">
            {data.topExercises.map((item, index) => (
              <div key={item.name} className="rounded-[1.4rem] border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="grid h-9 w-9 place-items-center rounded-full bg-slate-950 text-sm font-bold text-white">
                      {index + 1}
                    </div>
                    <div className="font-semibold text-slate-900">{item.name}</div>
                  </div>
                  <div className="text-sm text-slate-500">
                    {item.count} {t.common.times}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[2rem] border border-sky-100 bg-[linear-gradient(135deg,rgba(239,246,255,0.95),rgba(236,253,245,0.95))] p-6 shadow-lg shadow-slate-200/40">
          <h2 className="text-xl font-bold text-slate-950">{t.analytics.ruleInsights}</h2>
          <div className="mt-4 space-y-4">
            {data.insights.map((item) => (
              <div key={item.title} className="rounded-[1.4rem] bg-white/80 p-4">
                <div className="font-semibold text-slate-900">{item.title}</div>
                <p className="mt-1 text-sm leading-6 text-slate-600">{item.body}</p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
