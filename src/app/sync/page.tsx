import { AlertTriangle, Database, FileJson, RefreshCw } from "lucide-react";

import { SyncButton } from "@/components/sync/sync-button";
import { getSyncPageData } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export default async function SyncPage() {
  const data = await getSyncPageData();

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-slate-200/50">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">数据同步</div>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">扫描 Sun 目录并清洗入库</h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-500">
              当前同步只读取本地讯记 JSON 目录，导入后所有页面都从 SQLite 查询，不直接渲染原始 JSON。
            </p>
          </div>
          <SyncButton label="重新扫描目录" />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { label: "训练会话数", value: data.stats.sessionCount, icon: Database },
          { label: "动作条目数", value: data.stats.exerciseCount, icon: RefreshCw },
          { label: "原始记录数", value: data.stats.rawCount, icon: FileJson },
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
          <h2 className="text-xl font-bold text-slate-950">当前同步状态</h2>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">目录路径</span>
              <span className="max-w-[58%] text-right font-medium text-slate-900">
                {data.source?.rootPath ?? "未配置"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">最近状态</span>
              <span className="font-semibold text-slate-900">{data.source?.lastStatus ?? "未开始"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">最近同步</span>
              <span className="font-semibold text-slate-900">
                {data.source?.lastSyncedAt
                  ? data.source.lastSyncedAt.toLocaleString("zh-CN")
                  : "尚未同步"}
              </span>
            </div>
            <div className="rounded-[1.4rem] bg-slate-50 p-4 text-slate-600">
              {data.source?.lastMessage ?? "点击按钮开始首次导入。"}
            </div>
          </div>
        </article>

        <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
          <div className="mb-5 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <h2 className="text-xl font-bold text-slate-950">最近同步记录</h2>
          </div>
          <div className="space-y-3">
            {data.runs.map((run) => (
              <div key={run.id} className="rounded-[1.4rem] border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="font-semibold text-slate-900">{run.status}</div>
                    <div className="text-sm text-slate-500">
                      {run.startedAt.toLocaleString("zh-CN")} · 文件 {run.scannedFiles} · 记录 {run.importedRecords}
                    </div>
                  </div>
                  <div className="text-sm text-slate-500">失败 {run.failedRecords} 条</div>
                </div>
                {run.summary ? <p className="mt-2 text-sm text-slate-600">{run.summary}</p> : null}
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
