"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { LoaderCircle, Save } from "lucide-react";

type GoalItem = {
  id: string;
  metric: string;
  label: string;
  targetValue: number;
  unit: string;
};

type GoalEditorLabels = {
  save: string;
  saving: string;
  saveSuccess: string;
  saveFailed: string;
};

export function GoalEditor({
  goals,
  labels,
}: {
  goals: GoalItem[];
  labels: GoalEditorLabels;
}) {
  const router = useRouter();
  const initialState = useMemo(
    () =>
      Object.fromEntries(
        goals.map((goal) => [goal.metric, String(goal.targetValue)]),
      ) as Record<string, string>,
    [goals],
  );
  const [values, setValues] = useState(initialState);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/goals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          updates: goals.map((goal) => ({
            metric: goal.metric,
            targetValue: Number(values[goal.metric]),
          })),
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? labels.saveFailed);
      }
      setMessage(labels.saveSuccess);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : labels.saveFailed);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {goals.map((goal) => (
          <label
            key={goal.id}
            className="rounded-3xl border border-slate-200 bg-white/80 p-4 shadow-sm"
          >
            <div className="mb-2 text-sm font-semibold text-slate-700">{goal.label}</div>
            <div className="flex items-center gap-3">
              <input
                value={values[goal.metric] ?? ""}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    [goal.metric]: event.target.value,
                  }))
                }
                type="number"
                min="0"
                step="0.1"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-sky-500"
              />
              <span className="text-sm text-slate-500">{goal.unit}</span>
            </div>
          </label>
        ))}
      </div>
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-70"
        >
          {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {pending ? labels.saving : labels.save}
        </button>
        {message ? <span className="text-sm text-slate-500">{message}</span> : null}
      </div>
    </form>
  );
}
