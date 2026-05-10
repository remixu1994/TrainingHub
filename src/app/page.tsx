import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

import { TrendBarChart } from "@/components/charts/trend-bar-chart";
import { SyncButton } from "@/components/sync/sync-button";
import { getDashboardData } from "@/lib/analytics";
import { clampPercent, formatDuration, formatMaybeNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<{ range?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const range = [7, 30, 90].includes(Number(params.range)) ? Number(params.range) : 30;
  const dashboard = await getDashboardData(range);

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-slate-200/60 backdrop-blur xl:p-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="mb-2 text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
              Sun 训练日记
            </div>
            <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              健身数据总览
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-500 sm:text-base">
              把讯记训练记录集中到一个面板里，持续查看训练次数、热量趋势、目标完成度和最近同步状态。
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <form action="/workouts" className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                name="q"
                placeholder="搜索训练记录、动作或日期"
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-sky-500 sm:w-80"
              />
            </form>
            <SyncButton />
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "本周训练次数",
            value: `${dashboard.kpis.weeklyWorkoutCount} 次`,
            helper: "基于本周真实入库训练",
          },
          {
            label: "总消耗热量",
            value: `${formatMaybeNumber(dashboard.kpis.totalCalories)} kcal`,
            helper: `${range} 天窗口统计`,
          },
          {
            label: "平均心率",
            value:
              dashboard.kpis.averageBpm === null
                ? "暂无数据"
                : `${dashboard.kpis.averageBpm} bpm`,
            helper: "来自可解析心率字段",
          },
          {
            label: "体重变化",
            value:
              dashboard.kpis.weightChange === null
                ? "暂无数据"
                : `${dashboard.kpis.weightChange > 0 ? "+" : ""}${dashboard.kpis.weightChange} kg`,
            helper: "未同步体重时显示为空",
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
                <h2 className="text-xl font-bold text-slate-950">训练消耗趋势</h2>
                <p className="mt-1 text-sm text-slate-500">按日期观察热量消耗和训练密度。</p>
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
                    {item} 天
                  </Link>
                ))}
              </div>
            </div>
            <TrendBarChart data={dashboard.trendData} />
          </article>

          <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-950">最近训练记录</h2>
                <p className="mt-1 text-sm text-slate-500">最近同步进数据库的训练会话。</p>
              </div>
              <Link href="/workouts" className="text-sm font-semibold text-sky-600">
                查看全部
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
                      {session.sessionDate.toLocaleDateString("zh-CN")} · {formatDuration(session.durationSec)} ·{" "}
                      {session.distanceKm ? `${session.distanceKm.toFixed(2)} km` : "无距离"} ·{" "}
                      {session.calories ? `${Math.round(session.calories)} kcal` : "无热量"}
                    </div>
                    {session.note ? (
                      <div className="mt-2 text-sm text-slate-500">{session.note}</div>
                    ) : null}
                  </div>
                  <div className="inline-flex items-start justify-start">
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                      已同步
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </div>

        <div className="space-y-6">
          <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
            <h2 className="text-xl font-bold text-slate-950">目标完成度</h2>
            <p className="mt-1 text-sm text-slate-500">根据当前周训练数据动态计算。</p>
            <div className="mt-5 space-y-4">
              {dashboard.goals.map((goal) => {
                const progress = clampPercent(goal.progress);
                return (
                  <div key={goal.id}>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-800">{goal.label}</span>
                      <span className="text-slate-500">
                        {goal.currentValue === null
                          ? "缺少数据源"
                          : `${formatMaybeNumber(goal.currentValue)} / ${formatMaybeNumber(goal.targetValue)}`}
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
            <h2 className="text-xl font-bold text-slate-950">智能建议</h2>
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
            <h2 className="text-xl font-bold text-slate-950">数据同步状态</h2>
            <div className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">最近同步时间</span>
                <span className="font-semibold text-slate-900">
                  {dashboard.syncStatus.lastSyncedAt
                    ? new Date(dashboard.syncStatus.lastSyncedAt).toLocaleString("zh-CN")
                    : "尚未同步"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">数据来源</span>
                <span className="font-semibold text-slate-900">讯记 JSON 目录</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">记录总数</span>
                <span className="font-semibold text-slate-900">
                  {dashboard.syncStatus.totalSessionCount} 条
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">同步目录</span>
                <span className="max-w-[60%] truncate text-right font-medium text-slate-700">
                  {dashboard.syncStatus.rootPath ?? "未配置"}
                </span>
              </div>
            </div>
            <Link
              href="/sync"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-sky-600"
            >
              查看同步详情
              <ArrowRight className="h-4 w-4" />
            </Link>
          </article>
        </div>
      </section>
    </div>
  );
}
