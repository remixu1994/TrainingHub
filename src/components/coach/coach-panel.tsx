"use client";

import { useMemo, useState } from "react";
import { Bot, LoaderCircle, MessageSquare, RefreshCw, Send, Sparkles } from "lucide-react";

import { interpolate, type Dictionary, type Locale } from "@/lib/i18n/config";

type CoachStatus = {
  configured: boolean;
  provider: string;
  baseUrl: string | null;
  model: string | null;
  apiKeyEnv: string;
  missing: string[];
};

type AnalysisRun = {
  id: string;
  rangeDays: number;
  language?: string;
  provider: string;
  model: string;
  status: string;
  finishedAt: string | Date | null;
  resultJson: string | null;
  resultMarkdown: string | null;
  errorMessage: string | null;
};

type ChatMessage = {
  id: string;
  role: string;
  content: string;
};

type AnalysisResult = {
  summary?: string;
  strengths?: string[];
  risks?: string[];
  hypertrophyDiagnosis?: Record<string, string>;
  nextPlan?: string[];
  weeklyStructure?: string[];
  exerciseAdjustments?: string[];
  recoveryAdvice?: string[];
  dataLimitations?: string[];
};

function parseAnalysis(run: AnalysisRun | null): AnalysisResult | null {
  if (!run?.resultJson) return null;
  try {
    return JSON.parse(run.resultJson) as AnalysisResult;
  } catch {
    return null;
  }
}

function BulletList({ items, emptyLabel }: { items?: string[]; emptyLabel: string }) {
  if (!items?.length) return <p className="text-sm text-slate-500">{emptyLabel}</p>;
  return (
    <div className="space-y-2">
      {items.map((item, index) => (
        <div key={`${item}-${index}`} className="rounded-xl bg-slate-50 px-3 py-2 text-sm leading-6 text-slate-700">
          {item}
        </div>
      ))}
    </div>
  );
}

export function CoachPanel({
  rangeDays,
  locale,
  t,
  initialStatus,
  initialAnalysis,
}: {
  rangeDays: number;
  locale: Locale;
  t: Dictionary["coach"];
  initialStatus: CoachStatus;
  initialAnalysis: AnalysisRun | null;
}) {
  const [status] = useState(initialStatus);
  const [analysis, setAnalysis] = useState<AnalysisRun | null>(initialAnalysis);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [analysisPending, setAnalysisPending] = useState(false);
  const [chatPending, setChatPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsed = useMemo(() => parseAnalysis(analysis), [analysis]);

  async function generateAnalysis() {
    setError(null);
    setAnalysisPending(true);
    try {
      const response = await fetch("/api/coach/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rangeDays, language: locale }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? t.generateFailed);
      setAnalysis(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.generateFailed);
    } finally {
      setAnalysisPending(false);
    }
  }

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!text) return;

    const optimistic: ChatMessage = {
      id: `local-${Date.now()}`,
      role: "USER",
      content: text,
    };
    setMessages((current) => [...current, optimistic]);
    setQuestion("");
    setError(null);
    setChatPending(true);

    try {
      const response = await fetch("/api/coach/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId,
          analysisRunId: analysis?.id,
          rangeDays,
          message: text,
          language: locale,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? t.sendFailed);
      setThreadId(payload.threadId);
      setMessages((current) => [...current, payload.message]);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.sendFailed);
    } finally {
      setChatPending(false);
    }
  }

  return (
    <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
      <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
              <Sparkles className="h-3.5 w-3.5" />
              {t.badge}
            </div>
            <h2 className="text-xl font-bold text-slate-950">{t.reportTitle}</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              {interpolate(t.reportDescription, { rangeDays })}
            </p>
          </div>
          <button
            type="button"
            onClick={generateAnalysis}
            disabled={!status.configured || analysisPending}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {analysisPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {analysisPending ? t.generating : analysis ? t.regenerate : t.generate}
          </button>
        </div>

        {!status.configured ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-800">
            {interpolate(t.notConfigured, { missing: status.missing.join(", ") })}
          </div>
        ) : null}
        {error ? (
          <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-700">
            {error}
          </div>
        ) : null}

        {parsed ? (
          <div className="space-y-5">
            <div className="rounded-2xl bg-slate-50 p-4">
              <div className="mb-2 text-sm font-semibold text-slate-900">{t.summary}</div>
              <p className="text-sm leading-6 text-slate-600">{parsed.summary}</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-900">{t.strengths}</h3>
                <BulletList items={parsed.strengths} emptyLabel={t.noContent} />
              </div>
              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-900">{t.risks}</h3>
                <BulletList items={parsed.risks} emptyLabel={t.noContent} />
              </div>
            </div>
            <div>
              <h3 className="mb-3 text-sm font-semibold text-slate-900">{t.hypertrophyDiagnosis}</h3>
              <div className="grid gap-3 md:grid-cols-2">
                {Object.entries(parsed.hypertrophyDiagnosis ?? {}).map(([key, value]) => (
                  <div key={key} className="rounded-xl bg-slate-50 p-3">
                    <div className="mb-1 text-xs font-semibold uppercase text-slate-400">{key}</div>
                    <div className="text-sm leading-6 text-slate-700">{value}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-900">{t.nextPlan}</h3>
                <BulletList items={parsed.nextPlan} emptyLabel={t.noContent} />
              </div>
              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-900">{t.weeklyStructure}</h3>
                <BulletList items={parsed.weeklyStructure} emptyLabel={t.noContent} />
              </div>
              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-900">{t.exerciseAdjustments}</h3>
                <BulletList items={parsed.exerciseAdjustments} emptyLabel={t.noContent} />
              </div>
              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-900">{t.recoveryAdvice}</h3>
                <BulletList items={parsed.recoveryAdvice} emptyLabel={t.noContent} />
              </div>
            </div>
            <div>
              <h3 className="mb-3 text-sm font-semibold text-slate-900">{t.dataLimitations}</h3>
              <BulletList items={parsed.dataLimitations} emptyLabel={t.noContent} />
            </div>
          </div>
        ) : analysis?.resultMarkdown ? (
          <pre className="whitespace-pre-wrap rounded-2xl bg-slate-950 p-4 text-sm leading-6 text-slate-100">
            {analysis.resultMarkdown}
          </pre>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
            {t.emptyReport}
          </div>
        )}
      </article>

      <article className="rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50">
        <div className="mb-5 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-950 text-white">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-950">{t.askTitle}</h2>
            <p className="text-sm text-slate-500">{t.askDescription}</p>
          </div>
        </div>

        <div className="mb-4 h-[420px] space-y-3 overflow-y-auto rounded-2xl bg-slate-50 p-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-sm text-slate-500">
              <MessageSquare className="mb-3 h-8 w-8 text-slate-300" />
              {t.askEmpty}
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                  message.role === "USER"
                    ? "ml-auto bg-slate-950 text-white"
                    : "mr-auto bg-white text-slate-700 shadow-sm"
                }`}
              >
                {message.content}
              </div>
            ))
          )}
          {chatPending ? (
            <div className="mr-auto inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
              <LoaderCircle className="h-4 w-4 animate-spin" />
              {t.sending}
            </div>
          ) : null}
        </div>

        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            disabled={!status.configured || chatPending}
            placeholder={status.configured ? t.inputPlaceholder : t.disabledPlaceholder}
            className="min-w-0 flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-sky-500 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!status.configured || chatPending || !question.trim()}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-sky-600 text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            aria-label={t.send}
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </article>
    </section>
  );
}
