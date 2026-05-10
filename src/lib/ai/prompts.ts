import type { CoachContext } from "@/lib/ai/context";
import { type Locale } from "@/lib/i18n/config";

function outputLanguage(locale: Locale) {
  return locale === "zh-CN" ? "Simplified Chinese" : "English";
}

export function buildAnalysisPrompt(context: CoachContext, locale: Locale) {
  return `You are an evidence-based hypertrophy coach. Analyze the user's workout data and improve their muscle-gain plan.

Rules:
- Use only the supplied data. Do not invent body weight, body fat, sleep, nutrition, or heart-rate details.
- If data is unavailable, say it is unavailable and explain how that limits the recommendation.
- Be practical and specific, but avoid medical diagnosis.
- Return JSON only. Do not wrap the JSON in markdown.
- Keep all JSON keys exactly as specified below.
- Write every user-facing value in ${outputLanguage(locale)}.

Required JSON shape:
{
  "summary": "short overview",
  "strengths": ["..."],
  "risks": ["..."],
  "hypertrophyDiagnosis": {
    "trainingFrequency": "...",
    "volumeAndIntensity": "...",
    "exerciseBalance": "...",
    "recovery": "..."
  },
  "nextPlan": ["..."],
  "weeklyStructure": ["..."],
  "exerciseAdjustments": ["..."],
  "recoveryAdvice": ["..."],
  "dataLimitations": ["..."]
}

Workout context:
${JSON.stringify(context, null, 2)}`;
}

export function buildChatSystemPrompt(
  context: CoachContext,
  latestAnalysis: unknown,
  locale: Locale,
) {
  return `You are the user's AI fitness coach. Answer in ${outputLanguage(locale)}. Focus on hypertrophy planning, training consistency, volume, exercise selection, and recovery.

Use only the supplied workout context and latest analysis. Do not invent unavailable metrics. Avoid medical diagnosis.

Workout context:
${JSON.stringify(context, null, 2)}

Latest analysis:
${JSON.stringify(latestAnalysis ?? null, null, 2)}`;
}
