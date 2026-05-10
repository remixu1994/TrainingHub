import { GoalEditor } from "@/components/forms/goal-editor";
import { getGoalsData } from "@/lib/analytics";
import { getI18n } from "@/lib/i18n/server";
import { clampPercent, formatMaybeNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function GoalsPage() {
  const { locale, t } = await getI18n();
  const data = await getGoalsData(locale);

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-slate-200/50">
        <div className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
          {t.goals.eyebrow}
        </div>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">{t.goals.title}</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-500">{t.goals.description}</p>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.95fr]">
        <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
          <h2 className="text-xl font-bold text-slate-950">{t.goals.currentTitle}</h2>
          <div className="mt-5 space-y-4">
            {data.goals.map((goal) => {
              const progress = clampPercent(goal.progress);
              return (
                <div key={goal.id} className="rounded-[1.5rem] border border-slate-200 bg-slate-50/80 p-4">
                  <div className="mb-2 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-slate-900">{goal.label}</div>
                      <div className="text-sm text-slate-500">
                        {goal.description ?? t.goals.defaultDescription}
                      </div>
                    </div>
                    <div className="text-right text-sm text-slate-500">
                      {goal.currentValue === null
                        ? t.common.missingData
                        : `${formatMaybeNumber(goal.currentValue, undefined, locale)} / ${formatMaybeNumber(goal.targetValue, undefined, locale)} ${goal.unit}`}
                    </div>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[linear-gradient(90deg,#2563eb_0%,#16a34a_100%)]"
                      style={{ width: `${progress ?? 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
          <h2 className="text-xl font-bold text-slate-950">{t.goals.editTitle}</h2>
          <p className="mt-2 text-sm text-slate-500">{t.goals.editDescription}</p>
          <div className="mt-5">
            <GoalEditor
              labels={{
                save: t.goals.save,
                saving: t.goals.saving,
                saveSuccess: t.goals.saveSuccess,
                saveFailed: t.goals.saveFailed,
              }}
              goals={data.goals.map((goal) => ({
                id: goal.id,
                metric: goal.metric,
                label: goal.label,
                targetValue: goal.targetValue,
                unit: goal.unit,
              }))}
            />
          </div>
        </article>
      </section>
    </div>
  );
}
