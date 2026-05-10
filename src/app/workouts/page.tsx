import { ChevronRight, Filter, Search } from "lucide-react";

import { getWorkoutList } from "@/lib/analytics";
import { formatDuration } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function WorkoutsPage({
  searchParams,
}: {
  searchParams?: Promise<{
    q?: string;
    page?: string;
    type?: string;
  }>;
}) {
  const params = (await searchParams) ?? {};
  const page = Number(params.page) > 0 ? Number(params.page) : 1;
  const query = params.q ?? "";
  const type = params.type ?? "ALL";
  const data = await getWorkoutList({
    page,
    query,
    sessionType: type,
  });

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-slate-200/50">
        <div className="flex flex-col gap-3">
          <div className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">运动记录</div>
          <h1 className="text-3xl font-black tracking-tight text-slate-950">可搜索、可筛选的训练明细</h1>
          <p className="max-w-3xl text-sm leading-7 text-slate-500">
            所有列表都来自 SQLite 数据库。可按标题、动作、日期搜索，也可按训练类型筛选。
          </p>
        </div>
        <form className="mt-6 grid gap-3 md:grid-cols-[1fr_180px_auto]">
          <label className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              name="q"
              defaultValue={query}
              placeholder="搜索标题、动作或日期（YYYY-MM-DD）"
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-sky-500"
            />
          </label>
          <label className="relative">
            <Filter className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              name="type"
              defaultValue={type}
              className="w-full appearance-none rounded-full border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-sky-500"
            >
              <option value="ALL">全部类型</option>
              <option value="STRENGTH">力量</option>
              <option value="CARDIO">有氧</option>
              <option value="RECOVERY">恢复</option>
              <option value="MIXED">混合</option>
              <option value="UNKNOWN">其他</option>
            </select>
          </label>
          <button className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
            应用筛选
          </button>
        </form>
      </section>

      <section className="space-y-4">
        {data.sessions.map((session) => (
          <details
            key={session.id}
            className="rounded-[1.8rem] border border-white/70 bg-white/85 p-5 shadow-lg shadow-slate-200/50"
          >
            <summary className="cursor-pointer">
              <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-slate-950">{session.title}</h2>
                    <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                      {session.sessionType}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-500">
                    {session.sessionDate.toLocaleDateString("zh-CN")} · {formatDuration(session.durationSec)} ·{" "}
                    {session.distanceKm ? `${session.distanceKm.toFixed(2)} km` : "无距离"} ·{" "}
                    {session.calories ? `${Math.round(session.calories)} kcal` : "无热量"}
                  </p>
                  {session.note ? <p className="mt-2 text-sm text-slate-500">{session.note}</p> : null}
                </div>
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500">
                  展开明细
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
            </summary>

            <div className="mt-5 grid gap-4">
              {session.exercises.map((exercise) => (
                <div key={exercise.id} className="rounded-[1.4rem] border border-slate-200 bg-slate-50/80 p-4">
                  <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                    <div>
                      <div className="font-semibold text-slate-900">{exercise.orderIndex}. {exercise.name}</div>
                      <div className="text-sm text-slate-500">
                        {exercise.exerciseType} ·{" "}
                        {exercise.durationSec ? `${Math.round(exercise.durationSec / 60)} 分钟` : "无时长"}
                        {exercise.distanceKm ? ` · ${exercise.distanceKm.toFixed(2)} km` : ""}
                        {exercise.calories ? ` · ${Math.round(exercise.calories)} kcal` : ""}
                      </div>
                    </div>
                    {exercise.note ? <div className="text-sm text-slate-500">{exercise.note}</div> : null}
                  </div>

                  {exercise.sets.length > 0 ? (
                    <div className="mt-4 overflow-x-auto">
                      <table className="min-w-full text-left text-sm">
                        <thead className="text-slate-500">
                          <tr>
                            <th className="pb-2 pr-4 font-medium">组数</th>
                            <th className="pb-2 pr-4 font-medium">重量</th>
                            <th className="pb-2 pr-4 font-medium">次数</th>
                            <th className="pb-2 pr-4 font-medium">时长</th>
                            <th className="pb-2 pr-4 font-medium">距离</th>
                            <th className="pb-2 pr-4 font-medium">心率</th>
                          </tr>
                        </thead>
                        <tbody>
                          {exercise.sets.map((set) => (
                            <tr key={set.id} className="border-t border-slate-200/80">
                              <td className="py-2 pr-4">{set.setIndex} 组</td>
                              <td className="py-2 pr-4">{set.weightKg ? `${set.weightKg} kg` : "-"}</td>
                              <td className="py-2 pr-4">{set.reps ? `${set.reps} 次` : "-"}</td>
                              <td className="py-2 pr-4">{set.durationSec ? `${set.durationSec} s` : "-"}</td>
                              <td className="py-2 pr-4">{set.distanceKm ? `${set.distanceKm} km` : "-"}</td>
                              <td className="py-2 pr-4">{set.bpm ? `${set.bpm} bpm` : "-"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </details>
        ))}
      </section>

      <section className="flex flex-col items-center justify-between gap-3 rounded-[1.8rem] border border-white/70 bg-white/85 px-5 py-4 shadow-lg shadow-slate-200/50 sm:flex-row">
        <div className="text-sm text-slate-500">
          第 {data.page} / {data.totalPages} 页，共 {data.total} 条记录
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/workouts?page=${Math.max(1, data.page - 1)}&q=${encodeURIComponent(query)}&type=${type}`}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            上一页
          </a>
          <a
            href={`/workouts?page=${Math.min(data.totalPages, data.page + 1)}&q=${encodeURIComponent(query)}&type=${type}`}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            下一页
          </a>
        </div>
      </section>
    </div>
  );
}
