import { AlertTriangle, Database, FileJson, RefreshCw } from "lucide-react";

import { SyncButton } from "@/components/sync/sync-button";
import { XunjiUpsertEditor } from "@/components/xunji/xunji-upsert-editor";
import { getSyncPageData } from "@/lib/analytics";
import { getI18n } from "@/lib/i18n/server";
import { getXunjiApiStatus } from "@/lib/xunji/client";

export const dynamic = "force-dynamic";

export default async function SyncPage() {
  const { locale, t } = await getI18n();
  const [data, apiStatus] = await Promise.all([getSyncPageData(), Promise.resolve(getXunjiApiStatus())]);
  const copy =
    locale === "zh-CN"
      ? {
          title: "同步训记在线数据",
          description: "默认从训记 API 同步最近 30 天训练记录，成功返回的数据会先写入本地缓存，再清洗进入 SQLite。",
          button: "同步训记数据",
          apiStatus: "训记 API 状态",
          configured: "已配置",
          missing: "未配置 XUNJI_API_KEY",
          defaultRange: "默认范围",
          cacheDays: "缓存天数",
          fallbackDays: "回退缓存天数",
          lastCache: "最近缓存更新",
          addTitle: "新增训记记录",
          addDescription: "输入同一天的一条或多条训练行。写回成功后会以训记返回的标准化 res 刷新本地数据库。",
          addPlaceholder: "2026-04-02,胸部训练,1.卧推,1组,60kg,10次",
          addSubmit: "新增/写回训记",
          addPending: "正在写回",
          addConfirm: "确认写回训记服务器？这会创建或更新远程训练记录。",
          addSuccess: "训记已更新，本地数据已刷新。",
          addFailed: "写回失败",
        }
      : {
          title: "Sync Xunji online data",
          description: "By default, sync the last 30 days from the Xunji API, cache the response locally, then import cleaned data into SQLite.",
          button: "Sync Xunji data",
          apiStatus: "Xunji API status",
          configured: "Configured",
          missing: "Missing XUNJI_API_KEY",
          defaultRange: "Default range",
          cacheDays: "Cached days",
          fallbackDays: "Fallback-cache days",
          lastCache: "Latest cache update",
          addTitle: "Add Xunji record",
          addDescription: "Enter one or more workout lines from the same day. After write-back, the returned res refreshes the local database.",
          addPlaceholder: "2026-04-02,Chest,1.Bench press,1组,60kg,10次",
          addSubmit: "Add / write back",
          addPending: "Writing back",
          addConfirm: "Write these records back to Xunji? This creates or updates remote workout records.",
          addSuccess: "Xunji updated and local data refreshed.",
          addFailed: "Write-back failed",
        };

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-slate-200/50">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">
              {t.sync.eyebrow}
            </div>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">{copy.title}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-500">{copy.description}</p>
          </div>
          <SyncButton
            labels={{
              label: copy.button,
              pending: t.sync.syncing,
              failed: t.sync.failed,
              completed: t.sync.completed,
            }}
          />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { label: t.sync.sessionCount, value: data.stats.sessionCount, icon: Database },
          { label: t.sync.exerciseCount, value: data.stats.exerciseCount, icon: RefreshCw },
          { label: copy.cacheDays, value: data.stats.cacheCount, icon: FileJson },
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

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
          <h2 className="text-xl font-bold text-slate-950">{t.sync.currentStatus}</h2>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">{copy.apiStatus}</span>
              <span className={`font-semibold ${apiStatus.configured ? "text-emerald-700" : "text-rose-700"}`}>
                {apiStatus.configured ? copy.configured : copy.missing}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">{copy.defaultRange}</span>
              <span className="font-semibold text-slate-900">30 {t.common.days}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">{t.sync.rootPath}</span>
              <span className="max-w-[58%] text-right font-medium text-slate-900">
                {data.source?.rootPath ?? t.common.notConfigured}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">{t.sync.lastStatus}</span>
              <span className="font-semibold text-slate-900">{data.source?.lastStatus ?? t.common.neverSynced}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">{copy.lastCache}</span>
              <span className="font-semibold text-slate-900">
                {data.lastCache?.fetchedAt
                  ? data.lastCache.fetchedAt.toLocaleString(locale)
                  : t.common.neverSynced}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">{copy.fallbackDays}</span>
              <span className="font-semibold text-slate-900">{data.stats.fallbackCount}</span>
            </div>
            <div className="rounded-[1.4rem] bg-slate-50 p-4 text-slate-600">
              {data.source?.lastMessage ?? t.sync.startHint}
            </div>
          </div>
        </article>

        <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
          <div className="mb-5 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <h2 className="text-xl font-bold text-slate-950">{t.sync.recentRuns}</h2>
          </div>
          <div className="space-y-3">
            {data.runs.map((run) => (
              <div key={run.id} className="rounded-[1.4rem] border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="font-semibold text-slate-900">{run.status}</div>
                    <div className="text-sm text-slate-500">
                      {run.startedAt.toLocaleString(locale)} · {t.sync.files} {run.scannedFiles} · {t.sync.records}{" "}
                      {run.importedRecords}
                    </div>
                  </div>
                  <div className="text-sm text-slate-500">
                    {t.sync.failedRecords} {run.failedRecords}
                  </div>
                </div>
                {run.summary ? <p className="mt-2 text-sm text-slate-600">{run.summary}</p> : null}
              </div>
            ))}
          </div>
        </article>
      </section>

      <XunjiUpsertEditor
        labels={{
          title: copy.addTitle,
          description: copy.addDescription,
          placeholder: copy.addPlaceholder,
          submit: copy.addSubmit,
          pending: copy.addPending,
          confirm: copy.addConfirm,
          success: copy.addSuccess,
          failed: copy.addFailed,
        }}
      />
    </div>
  );
}
