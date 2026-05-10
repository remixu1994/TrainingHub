"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, Save, UploadCloud } from "lucide-react";

type Labels = {
  title: string;
  description: string;
  placeholder: string;
  submit: string;
  pending: string;
  confirm: string;
  success: string;
  failed: string;
};

export function XunjiUpsertEditor({
  initialLines,
  labels,
  compact = false,
}: {
  initialLines?: string[];
  labels: Labels;
  compact?: boolean;
}) {
  const router = useRouter();
  const [text, setText] = useState((initialLines ?? []).join("\n"));
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit() {
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (!lines.length) {
      setMessage(labels.failed);
      return;
    }
    if (!window.confirm(labels.confirm)) {
      return;
    }

    setPending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/xunji/upsert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ res: lines }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? labels.failed);
      }
      if (Array.isArray(payload.res)) {
        setText(payload.res.join("\n"));
      }
      setMessage(labels.success);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : labels.failed);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={compact ? "rounded-2xl border border-slate-200 bg-white p-4" : "rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-lg shadow-slate-200/50"}>
      <div className="mb-3 flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-700">
          <UploadCloud className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-bold text-slate-950">{labels.title}</h3>
          <p className="mt-1 text-sm leading-6 text-slate-500">{labels.description}</p>
        </div>
      </div>
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={labels.placeholder}
        rows={compact ? 4 : 7}
        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs leading-6 text-slate-800 outline-none transition focus:border-sky-500"
      />
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {pending ? labels.pending : labels.submit}
        </button>
        {message ? <p className="text-sm text-slate-500">{message}</p> : null}
      </div>
    </div>
  );
}
