import { ChevronRight, Filter, Search } from "lucide-react";

import { XunjiUpsertEditor } from "@/components/xunji/xunji-upsert-editor";
import { getWorkoutList } from "@/lib/analytics";
import { getI18n } from "@/lib/i18n/server";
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
  const { locale, t } = await getI18n();
  const upsertLabels =
    locale === "zh-CN"
      ? {
          title: "编辑并写回训记",
          description: "保留原始行里的 id:... 和 train_time:...。保存会直接更新训记服务器，并用返回结果刷新本地数据库。",
          placeholder: "每行一条训记训练记录",
          submit: "写回训记",
          pending: "正在写回",
          confirm: "确认写回训记服务器？这会创建或更新远程训练记录。",
          success: "训记已更新，本地数据已刷新。",
          failed: "写回失败",
        }
      : {
          title: "Edit and write back to Xunji",
          description: "Keep id:... and train_time:... from the original line. Saving updates Xunji and refreshes the local database.",
          placeholder: "One Xunji workout line per row",
          submit: "Write back",
          pending: "Writing back",
          confirm: "Write these records back to Xunji? This creates or updates remote workout records.",
          success: "Xunji updated and local data refreshed.",
          failed: "Write-back failed",
        };
  const data = await getWorkoutList({
    page,
    query,
    sessionType: type,
  });

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-slate-200/50">
        <div className="flex flex-col gap-3">
          <div className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
            {t.workouts.eyebrow}
          </div>
          <h1 className="text-3xl font-black tracking-tight text-slate-950">{t.workouts.title}</h1>
          <p className="max-w-3xl text-sm leading-7 text-slate-500">{t.workouts.description}</p>
        </div>
        <form className="mt-6 grid gap-3 md:grid-cols-[1fr_180px_auto]">
          <label className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              name="q"
              defaultValue={query}
              placeholder={t.workouts.searchPlaceholder}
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
              <option value="ALL">{t.workouts.allTypes}</option>
              <option value="STRENGTH">{t.sessionTypes.STRENGTH}</option>
              <option value="CARDIO">{t.sessionTypes.CARDIO}</option>
              <option value="RECOVERY">{t.sessionTypes.RECOVERY}</option>
              <option value="MIXED">{t.sessionTypes.MIXED}</option>
              <option value="UNKNOWN">{t.sessionTypes.UNKNOWN}</option>
            </select>
          </label>
          <button className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
            {t.common.apply}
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
                      {t.sessionTypes[session.sessionType]}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-500">
                    {session.sessionDate.toLocaleDateString(locale)} · {formatDuration(session.durationSec, locale)} ·{" "}
                    {session.distanceKm ? `${session.distanceKm.toFixed(2)} km` : t.workouts.noDistance} ·{" "}
                    {session.calories ? `${Math.round(session.calories)} kcal` : t.workouts.noCalories}
                  </p>
                  {session.note ? <p className="mt-2 text-sm text-slate-500">{session.note}</p> : null}
                </div>
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500">
                  {t.workouts.expand}
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
            </summary>

            <div className="mt-5 grid gap-4">
              {session.exercises.map((exercise) => (
                <div key={exercise.id} className="rounded-[1.4rem] border border-slate-200 bg-slate-50/80 p-4">
                  <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                    <div>
                      <div className="font-semibold text-slate-900">
                        {exercise.orderIndex}. {exercise.name}
                      </div>
                      <div className="text-sm text-slate-500">
                        {t.sessionTypes[exercise.exerciseType as keyof typeof t.sessionTypes]} ·{" "}
                        {exercise.durationSec
                          ? formatDuration(exercise.durationSec, locale)
                          : t.workouts.noDuration}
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
                            <th className="pb-2 pr-4 font-medium">{t.workouts.setHeader}</th>
                            <th className="pb-2 pr-4 font-medium">{t.workouts.weight}</th>
                            <th className="pb-2 pr-4 font-medium">{t.workouts.reps}</th>
                            <th className="pb-2 pr-4 font-medium">{t.workouts.duration}</th>
                            <th className="pb-2 pr-4 font-medium">{t.workouts.distance}</th>
                            <th className="pb-2 pr-4 font-medium">{t.workouts.heartRate}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {exercise.sets.map((set) => (
                            <tr key={set.id} className="border-t border-slate-200/80">
                              <td className="py-2 pr-4">
                                {set.setIndex} {t.workouts.set}
                              </td>
                              <td className="py-2 pr-4">{set.weightKg ? `${set.weightKg} kg` : "-"}</td>
                              <td className="py-2 pr-4">{set.reps ? `${set.reps}` : "-"}</td>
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
              <XunjiUpsertEditor
                compact
                initialLines={[session.rawRecord.rawLine]}
                labels={upsertLabels}
              />
            </div>
          </details>
        ))}
      </section>

      <section className="flex flex-col items-center justify-between gap-3 rounded-[1.8rem] border border-white/70 bg-white/85 px-5 py-4 shadow-lg shadow-slate-200/50 sm:flex-row">
        <div className="text-sm text-slate-500">
          {t.workouts.pageSummary
            .replace("{page}", String(data.page))
            .replace("{totalPages}", String(data.totalPages))
            .replace("{total}", String(data.total))}
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/workouts?page=${Math.max(1, data.page - 1)}&q=${encodeURIComponent(query)}&type=${type}`}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {t.common.previous}
          </a>
          <a
            href={`/workouts?page=${Math.min(data.totalPages, data.page + 1)}&q=${encodeURIComponent(query)}&type=${type}`}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {t.common.next}
          </a>
        </div>
      </section>
    </div>
  );
}
