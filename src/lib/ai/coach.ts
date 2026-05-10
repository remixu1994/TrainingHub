import { AiMessageRole, AiRunStatus } from "@prisma/client";

import { getMimoConfigStatus, syncMimoProviderConfig } from "@/lib/ai/config";
import { getCoachContext } from "@/lib/ai/context";
import { parseJsonOrMarkdown } from "@/lib/ai/json";
import { callMimoAnthropic } from "@/lib/ai/providers/mimo";
import { buildAnalysisPrompt, buildChatSystemPrompt } from "@/lib/ai/prompts";
import { prisma } from "@/lib/db";
import { defaultLocale, resolveLocale, type Locale } from "@/lib/i18n/config";
import { getDefaultUser } from "@/lib/xunji/importer";

export function normalizeRangeDays(rangeDays: number) {
  return [7, 30, 90].includes(rangeDays) ? rangeDays : 30;
}

export async function getCoachStatus() {
  const status = getMimoConfigStatus();
  if (status.configured) {
    await syncMimoProviderConfig();
  }
  return status;
}

export async function getLatestAnalysis(rangeDays: number, locale: Locale = defaultLocale) {
  const user = await getDefaultUser();
  const normalizedRange = normalizeRangeDays(rangeDays);
  const language = resolveLocale(locale);
  const [latest, history] = await Promise.all([
    prisma.aiAnalysisRun.findFirst({
      where: {
        userId: user.id,
        rangeDays: normalizedRange,
        language,
        status: AiRunStatus.SUCCESS,
      },
      orderBy: { finishedAt: "desc" },
    }),
    prisma.aiAnalysisRun.findMany({
      where: {
        userId: user.id,
        rangeDays: normalizedRange,
        language,
      },
      orderBy: { startedAt: "desc" },
      take: 8,
    }),
  ]);

  return {
    latest,
    history,
  };
}

export async function generateCoachAnalysis(rangeDays: number, locale: Locale = defaultLocale) {
  const user = await getDefaultUser();
  const normalizedRange = normalizeRangeDays(rangeDays);
  const language = resolveLocale(locale);
  const status = await getCoachStatus();
  if (!status.configured) {
    throw new Error(`AI coach is not configured. Missing: ${status.missing.join(", ")}`);
  }

  const context = await getCoachContext(normalizedRange);
  const prompt = buildAnalysisPrompt(context, language);

  const run = await prisma.aiAnalysisRun.create({
    data: {
      userId: user.id,
      rangeDays: normalizedRange,
      language,
      provider: "mimo",
      model: status.model!,
      status: AiRunStatus.RUNNING,
      promptSnapshot: prompt,
      dataSnapshot: JSON.stringify(context),
    },
  });

  try {
    const response = await callMimoAnthropic({
      system: "You are a precise fitness coaching agent. Return valid JSON only.",
      messages: [{ role: "user", content: prompt }],
    });
    const parsed = parseJsonOrMarkdown(response.text);

    const updated = await prisma.aiAnalysisRun.update({
      where: { id: run.id },
      data: {
        status: AiRunStatus.SUCCESS,
        finishedAt: new Date(),
        resultJson: parsed.json ? JSON.stringify(parsed.json) : null,
        resultMarkdown: parsed.markdown,
      },
    });

    return updated;
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI analysis failed";
    await prisma.aiAnalysisRun.update({
      where: { id: run.id },
      data: {
        status: AiRunStatus.FAILED,
        finishedAt: new Date(),
        errorMessage: message,
      },
    });
    throw error;
  }
}

export async function sendCoachMessage(input: {
  rangeDays: number;
  message: string;
  threadId?: string;
  analysisRunId?: string;
  language?: Locale;
}) {
  const user = await getDefaultUser();
  const normalizedRange = normalizeRangeDays(input.rangeDays);
  const language = resolveLocale(input.language ?? defaultLocale);
  const status = await getCoachStatus();
  if (!status.configured) {
    throw new Error(`AI coach is not configured. Missing: ${status.missing.join(", ")}`);
  }

  const latestAnalysis =
    input.analysisRunId
      ? await prisma.aiAnalysisRun.findFirst({
          where: { id: input.analysisRunId, userId: user.id, language },
        })
      : (
          await getLatestAnalysis(normalizedRange, language)
        ).latest;

  let thread = input.threadId
    ? await prisma.aiCoachThread.findFirst({
        where: { id: input.threadId, userId: user.id },
        include: { messages: { orderBy: { createdAt: "asc" } } },
      })
    : null;

  if (!thread) {
    thread = await prisma.aiCoachThread.create({
      data: {
        userId: user.id,
        analysisRunId: latestAnalysis?.id ?? input.analysisRunId,
        rangeDays: normalizedRange,
        language,
        title: input.message.slice(0, 48),
      },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
  }

  const context = await getCoachContext(normalizedRange);
  await prisma.aiCoachMessage.create({
    data: {
      userId: user.id,
      threadId: thread.id,
      role: AiMessageRole.USER,
      content: input.message,
    },
  });

  const priorMessages = thread.messages.slice(-10).map((message) => ({
    role: message.role === AiMessageRole.ASSISTANT ? ("assistant" as const) : ("user" as const),
    content: message.content,
  }));

  const latestResult = latestAnalysis?.resultJson
    ? JSON.parse(latestAnalysis.resultJson)
    : latestAnalysis?.resultMarkdown ?? null;

  const response = await callMimoAnthropic({
    system: buildChatSystemPrompt(context, latestResult, language),
    messages: [...priorMessages, { role: "user", content: input.message }],
  });

  const assistantMessage = await prisma.aiCoachMessage.create({
    data: {
      userId: user.id,
      threadId: thread.id,
      role: AiMessageRole.ASSISTANT,
      content: response.text,
    },
  });

  await prisma.aiCoachThread.update({
    where: { id: thread.id },
    data: {
      analysisRunId: latestAnalysis?.id ?? thread.analysisRunId,
      rangeDays: normalizedRange,
      language,
    },
  });

  return {
    threadId: thread.id,
    message: assistantMessage,
  };
}

export async function getCoachThread(threadId: string) {
  const user = await getDefaultUser();
  return prisma.aiCoachThread.findFirst({
    where: { id: threadId, userId: user.id },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
      analysisRun: true,
    },
  });
}
