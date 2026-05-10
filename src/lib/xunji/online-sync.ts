import { DataSourceKind, SyncStatus } from "@prisma/client";
import { addDays, format, startOfDay, subDays } from "date-fns";

import { prisma } from "@/lib/db";
import { fetchXunjiDay, getXunjiApiStatus, upsertXunjiLines } from "@/lib/xunji/client";
import { getDefaultUser, upsertSessionData } from "@/lib/xunji/importer";
import { parseWorkoutLine } from "@/lib/xunji/parser";

const API_ROOT = "xunji-api";
const CACHE_TTL_MS = 90_000;

export type OnlineSyncSummary = {
  runId: string;
  status: SyncStatus;
  requestedDays: number;
  apiFetchedDays: number;
  cacheHitDays: number;
  cacheFallbackDays: number;
  importedRecords: number;
  importedDays: number;
  importedSets: number;
  failedRecords: number;
  latestSyncAt: string | null;
  message: string;
  errors: string[];
};

function normalizeDateToken(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`datestr invalid: ${value}`);
  }
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`datestr invalid: ${value}`);
  }
  return value;
}

function datesForRange(rangeDays: number) {
  const days = Math.max(1, Math.min(90, rangeDays));
  const today = startOfDay(new Date());
  const start = subDays(today, days - 1);
  return Array.from({ length: days }, (_, index) => format(addDays(start, index), "yyyy-MM-dd"));
}

function parseCachedRes(resJson: string) {
  const value = JSON.parse(resJson) as unknown;
  return Array.isArray(value) ? value.map(String) : [];
}

async function saveDayCache(params: {
  userId: string;
  datestr: string;
  res: string[];
  source: string;
  warning?: string | null;
  error?: string | null;
}) {
  const now = new Date();
  return prisma.xunjiDayCache.upsert({
    where: {
      userId_datestr: {
        userId: params.userId,
        datestr: params.datestr,
      },
    },
    update: {
      resJson: JSON.stringify(params.res),
      source: params.source,
      fetchedAt: now,
      warning: params.warning ?? null,
      error: params.error ?? null,
    },
    create: {
      userId: params.userId,
      datestr: params.datestr,
      resJson: JSON.stringify(params.res),
      source: params.source,
      fetchedAt: now,
      warning: params.warning ?? null,
      error: params.error ?? null,
    },
  });
}

async function importApiDay(params: {
  userId: string;
  datestr: string;
  res: string[];
  payloadSource: string;
  reconcile: boolean;
}) {
  const payload = JSON.stringify({ datestr: params.datestr, res: params.res });
  const identityKeys = new Set<string>();
  const errors: string[] = [];
  let importedRecords = 0;
  let importedSets = 0;
  let failedRecords = 0;

  for (const rawLine of params.res) {
    importedRecords += 1;
    try {
      const result = await upsertSessionData({
        userId: params.userId,
        sourceFile: `xunji-api:${params.datestr}`,
        payload,
        rawLine,
        sourceType: DataSourceKind.XUNJI_API,
      });
      identityKeys.add(result.identityKey);
      importedSets += result.setCount;
      if (result.hasError) {
        failedRecords += 1;
        errors.push(`parse fallback: ${params.datestr} -> ${rawLine.slice(0, 80)}`);
      }
    } catch (error) {
      failedRecords += 1;
      const message = error instanceof Error ? error.message : "Unknown import error";
      errors.push(`${params.datestr}: ${message}`);
    }
  }

  if (params.reconcile) {
    const dayStart = new Date(`${params.datestr}T00:00:00`);
    const dayEnd = new Date(dayStart.getTime() + 86400000 - 1);
    const staleSessions = await prisma.workoutSession.findMany({
      where: {
        userId: params.userId,
        sourceType: DataSourceKind.XUNJI_API,
        sessionDate: { gte: dayStart, lte: dayEnd },
        identityKey: { notIn: [...identityKeys] },
      },
      select: { id: true, rawRecordId: true },
    });

    if (staleSessions.length > 0) {
      await prisma.workoutSession.deleteMany({
        where: { id: { in: staleSessions.map((session) => session.id) } },
      });
      await prisma.rawWorkoutRecord.deleteMany({
        where: {
          id: { in: staleSessions.map((session) => session.rawRecordId) },
          sourceFile: `xunji-api:${params.datestr}`,
        },
      });
    }
  }

  return {
    importedRecords,
    importedSets,
    failedRecords,
    errors,
    payloadSource: params.payloadSource,
  };
}

async function getOrFetchDay(userId: string, datestr: string) {
  const cached = await prisma.xunjiDayCache.findUnique({
    where: { userId_datestr: { userId, datestr } },
  });

  if (cached && Date.now() - cached.fetchedAt.getTime() < CACHE_TTL_MS) {
    return {
      res: parseCachedRes(cached.resJson),
      source: "cache-hit" as const,
      warning: null,
    };
  }

  try {
    const res = await fetchXunjiDay(datestr);
    await saveDayCache({ userId, datestr, res, source: "api" });
    return {
      res,
      source: "api" as const,
      warning: null,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Xunji API request failed";
    if (cached) {
      const res = parseCachedRes(cached.resJson);
      await saveDayCache({
        userId,
        datestr,
        res,
        source: "cache-fallback",
        warning: message,
        error: message,
      });
      return {
        res,
        source: "cache-fallback" as const,
        warning: message,
      };
    }
    throw error;
  }
}

export async function syncUserFromXunjiApi(userSlug = "sun", rangeDays = 30): Promise<OnlineSyncSummary> {
  const status = getXunjiApiStatus();
  if (!status.configured) {
    throw new Error(`Xunji API is not configured. Missing: ${status.missing.join(", ")}`);
  }

  const user = await getDefaultUser();
  if (user.slug !== userSlug) {
    throw new Error(`Unsupported active user for API sync: ${userSlug}`);
  }

  const dataSource = await prisma.dataSource.upsert({
    where: {
      userId_rootPath: {
        userId: user.id,
        rootPath: API_ROOT,
      },
    },
    update: {
      kind: DataSourceKind.XUNJI_API,
      lastStatus: SyncStatus.RUNNING,
      lastMessage: "正在同步训记在线数据",
    },
    create: {
      userId: user.id,
      kind: DataSourceKind.XUNJI_API,
      rootPath: API_ROOT,
      lastStatus: SyncStatus.RUNNING,
      lastMessage: "正在同步训记在线数据",
    },
  });

  const run = await prisma.syncRun.create({
    data: {
      userId: user.id,
      dataSourceId: dataSource.id,
      status: SyncStatus.RUNNING,
      summary: "训记在线同步开始",
    },
  });

  const days = datesForRange(rangeDays);
  const errors: string[] = [];
  let apiFetchedDays = 0;
  let cacheHitDays = 0;
  let cacheFallbackDays = 0;
  let importedRecords = 0;
  let importedSets = 0;
  let failedRecords = 0;

  try {
    for (const datestr of days) {
      try {
        const day = await getOrFetchDay(user.id, datestr);
        if (day.source === "api") apiFetchedDays += 1;
        if (day.source === "cache-hit") cacheHitDays += 1;
        if (day.source === "cache-fallback") {
          cacheFallbackDays += 1;
          if (day.warning) errors.push(`${datestr}: ${day.warning}`);
        }

        const result = await importApiDay({
          userId: user.id,
          datestr,
          res: day.res,
          payloadSource: day.source,
          reconcile: day.source === "api",
        });
        importedRecords += result.importedRecords;
        importedSets += result.importedSets;
        failedRecords += result.failedRecords;
        errors.push(...result.errors);
      } catch (error) {
        failedRecords += 1;
        const message = error instanceof Error ? error.message : "Unknown sync error";
        errors.push(`${datestr}: ${message}`);
      }
    }

    const finalStatus = failedRecords > 0 || cacheFallbackDays > 0 ? SyncStatus.PARTIAL : SyncStatus.SUCCESS;
    const latestSyncAt = new Date();
    const message = `已同步最近 ${days.length} 天训记数据：API ${apiFetchedDays} 天，缓存 ${cacheHitDays} 天，回退 ${cacheFallbackDays} 天，导入 ${importedRecords} 条训练记录。`;

    await prisma.syncRun.update({
      where: { id: run.id },
      data: {
        status: finalStatus,
        finishedAt: latestSyncAt,
        scannedFiles: days.length,
        importedRecords,
        importedDays: days.length,
        importedSets,
        failedRecords,
        summary: message,
        errorLog: errors.length > 0 ? JSON.stringify(errors, null, 2) : null,
      },
    });

    await prisma.dataSource.update({
      where: { id: dataSource.id },
      data: {
        lastStatus: finalStatus,
        lastSyncedAt: latestSyncAt,
        lastMessage: message,
      },
    });

    return {
      runId: run.id,
      status: finalStatus,
      requestedDays: days.length,
      apiFetchedDays,
      cacheHitDays,
      cacheFallbackDays,
      importedRecords,
      importedDays: days.length,
      importedSets,
      failedRecords,
      latestSyncAt: latestSyncAt.toISOString(),
      message,
      errors,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "训记在线同步失败";
    await prisma.syncRun.update({
      where: { id: run.id },
      data: {
        status: SyncStatus.FAILED,
        finishedAt: new Date(),
        scannedFiles: days.length,
        importedRecords,
        importedDays: days.length,
        importedSets,
        failedRecords: failedRecords + 1,
        summary: message,
        errorLog: JSON.stringify([...errors, message], null, 2),
      },
    });
    await prisma.dataSource.update({
      where: { id: dataSource.id },
      data: {
        lastStatus: SyncStatus.FAILED,
        lastMessage: message,
      },
    });
    throw error;
  }
}

export function validateXunjiUpsertLines(lines: string[]) {
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new Error("res must be a non-empty array");
  }
  if (lines.length > 12) {
    throw new Error("A single upsert request may contain at most 12 lines.");
  }

  const normalized = lines.map((line) => String(line).trim()).filter(Boolean);
  if (normalized.length === 0) {
    throw new Error("res must be a non-empty array");
  }

  const dates = new Set<string>();
  for (const line of normalized) {
    if (line.length > 1500) {
      throw new Error("Every train line must be 1500 characters or fewer.");
    }
    dates.add(parseWorkoutLine(line).datestr);
  }

  if (dates.size !== 1) {
    throw new Error("all train lines must be in the same datestr");
  }

  return {
    datestr: normalizeDateToken([...dates][0]),
    lines: normalized,
  };
}

export async function upsertXunjiAndRefresh(lines: string[]) {
  const status = getXunjiApiStatus();
  if (!status.configured) {
    throw new Error(`Xunji API is not configured. Missing: ${status.missing.join(", ")}`);
  }
  const user = await getDefaultUser();
  const validated = validateXunjiUpsertLines(lines);
  const res = await upsertXunjiLines(validated.lines);

  const cache = await saveDayCache({
    userId: user.id,
    datestr: validated.datestr,
    res,
    source: "upsert",
  });

  const imported = await importApiDay({
    userId: user.id,
    datestr: validated.datestr,
    res,
    payloadSource: "upsert",
    reconcile: true,
  });

  const dayStart = new Date(`${validated.datestr}T00:00:00`);
  const dayEnd = new Date(dayStart.getTime() + 86400000 - 1);
  const sessions = await prisma.workoutSession.findMany({
    where: {
      userId: user.id,
      sourceType: DataSourceKind.XUNJI_API,
      sessionDate: { gte: dayStart, lte: dayEnd },
    },
    include: { rawRecord: true, exercises: { include: { sets: true } } },
    orderBy: [{ sessionDate: "desc" }, { startAt: "desc" }],
  });

  return {
    datestr: validated.datestr,
    res,
    cacheUpdatedAt: cache.fetchedAt.toISOString(),
    imported,
    sessions,
  };
}

export async function getXunjiDay(datestr: string) {
  const user = await getDefaultUser();
  const normalized = normalizeDateToken(datestr);
  const cache = await prisma.xunjiDayCache.findUnique({
    where: { userId_datestr: { userId: user.id, datestr: normalized } },
  });
  const dayStart = new Date(`${normalized}T00:00:00`);
  const dayEnd = new Date(dayStart.getTime() + 86400000 - 1);
  const sessions = await prisma.workoutSession.findMany({
    where: {
      userId: user.id,
      sourceType: DataSourceKind.XUNJI_API,
      sessionDate: { gte: dayStart, lte: dayEnd },
    },
    include: { rawRecord: true, exercises: { include: { sets: true } } },
    orderBy: [{ sessionDate: "desc" }, { startAt: "desc" }],
  });

  return {
    datestr: normalized,
    cache: cache
      ? {
          source: cache.source,
          fetchedAt: cache.fetchedAt.toISOString(),
          warning: cache.warning,
          error: cache.error,
          res: parseCachedRes(cache.resJson),
        }
      : null,
    sessions,
  };
}
