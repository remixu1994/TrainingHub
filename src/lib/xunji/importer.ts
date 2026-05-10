import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

import {
  DataSourceKind,
  GoalMetric,
  SessionType,
  SyncStatus,
} from "@prisma/client";

import { prisma } from "@/lib/db";
import { parseWorkoutLine } from "@/lib/xunji/parser";

const DEFAULT_GOALS = [
  {
    metric: GoalMetric.WEEKLY_WORKOUTS,
    label: "\u5468\u8bad\u7ec3\u6b21\u6570",
    description: "\u672c\u5468\u7d2f\u8ba1\u5b8c\u6210\u7684\u8bad\u7ec3\u573a\u6b21\u76ee\u6807\u3002",
    targetValue: 5,
    unit: "\u6b21",
  },
  {
    metric: GoalMetric.WEEKLY_CALORIES,
    label: "\u5468\u70ed\u91cf\u76ee\u6807",
    description: "\u672c\u5468\u7d2f\u8ba1\u6d88\u8017\u70ed\u91cf\u76ee\u6807\u3002",
    targetValue: 3500,
    unit: "kcal",
  },
  {
    metric: GoalMetric.STRENGTH_SESSIONS,
    label: "\u529b\u91cf\u8bad\u7ec3\u9891\u6b21",
    description: "\u672c\u5468\u529b\u91cf\u8bad\u7ec3\u573a\u6b21\u76ee\u6807\u3002",
    targetValue: 2,
    unit: "\u6b21",
  },
  {
    metric: GoalMetric.CARDIO_SESSIONS,
    label: "\u8010\u529b\u8bad\u7ec3\u9891\u6b21",
    description: "\u672c\u5468\u6709\u6c27\u8bad\u7ec3\u573a\u6b21\u76ee\u6807\u3002",
    targetValue: 2,
    unit: "\u6b21",
  },
  {
    metric: GoalMetric.FAT_LOSS,
    label: "\u51cf\u8102\u8fdb\u5ea6",
    description: "\u9700\u8981\u4f53\u91cd\u6216\u4f53\u8102\u6570\u636e\u624d\u80fd\u8ba1\u7b97\u5b8c\u6210\u5ea6\u3002",
    targetValue: 3,
    unit: "kg",
  },
] as const;

export type SyncSummary = {
  runId: string;
  status: SyncStatus;
  scannedFiles: number;
  importedRecords: number;
  importedDays: number;
  importedSets: number;
  failedRecords: number;
  latestSyncAt: string | null;
  message: string;
  errors: string[];
};

function resolveImportRoot() {
  return process.env.XUNJI_IMPORT_ROOT || "E:/workout/Sun";
}

async function walkFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkFiles(fullPath)));
    } else if (entry.isFile() && entry.name.endsWith(".json")) {
      files.push(fullPath);
    }
  }

  return files;
}

async function ensureUser(userSlug: string) {
  const displayName = userSlug === "sun" ? "Sun" : userSlug;

  const user = await prisma.user.upsert({
    where: { slug: userSlug },
    update: { displayName, isActive: true },
    create: { slug: userSlug, displayName, isActive: true },
  });

  await prisma.user.updateMany({
    where: { slug: { not: userSlug } },
    data: { isActive: false },
  });

  await Promise.all(
    DEFAULT_GOALS.map((goal) =>
      prisma.goal.upsert({
        where: {
          userId_metric: {
            userId: user.id,
            metric: goal.metric,
          },
        },
        update: {
          label: goal.label,
          description: goal.description,
          unit: goal.unit,
        },
        create: {
          userId: user.id,
          metric: goal.metric,
          label: goal.label,
          description: goal.description,
          targetValue: goal.targetValue,
          unit: goal.unit,
        },
      }),
    ),
  );

  return user;
}

export async function upsertSessionData(params: {
  userId: string;
  sourceFile: string;
  payload: string;
  rawLine: string;
  sourceType?: DataSourceKind;
}) {
  const { userId, sourceFile, payload, rawLine, sourceType = DataSourceKind.XUNJI_JSON } = params;
  let parsed: ReturnType<typeof parseWorkoutLine>;
  let parseError: string | undefined;

  try {
    parsed = parseWorkoutLine(rawLine);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown parse error";
    const fallbackDate = sourceFile.match(/(\d{4}-\d{2}-\d{2})/)?.[1] ?? "1970-01-01";
    parsed = {
      rawLine,
      rawLineHash: `${Date.now()}-${Math.random()}`,
      datestr: fallbackDate,
      sessionDate: new Date(`${fallbackDate}T00:00:00`),
      identityKey: `fallback:${fallbackDate}:${Buffer.from(rawLine).toString("base64").slice(0, 16)}`,
      title: rawLine.split(",")[1] ?? "\u672a\u89e3\u6790\u8bad\u7ec3",
      sessionType: SessionType.UNKNOWN,
      exercises: [],
      parseWarnings: [message],
    };
    parseError = message;
  }

  const rawRecord = await prisma.rawWorkoutRecord.upsert({
    where: {
      userId_identityKey: {
        userId,
        identityKey: parsed.identityKey,
      },
    },
    update: {
      sourceFile,
      sessionDate: parsed.sessionDate,
      localId: parsed.localId,
      rawLineHash: parsed.rawLineHash,
      trainStart: parsed.trainStart,
      trainEnd: parsed.trainEnd,
      rawLine,
      payload,
      parseError,
    },
    create: {
      userId,
      sourceFile,
      sessionDate: parsed.sessionDate,
      identityKey: parsed.identityKey,
      localId: parsed.localId,
      rawLineHash: parsed.rawLineHash,
      trainStart: parsed.trainStart,
      trainEnd: parsed.trainEnd,
      rawLine,
      payload,
      parseError,
    },
  });

  const session = await prisma.workoutSession.upsert({
    where: {
      userId_identityKey: {
        userId,
        identityKey: parsed.identityKey,
      },
    },
    update: {
      rawRecordId: rawRecord.id,
      localId: parsed.localId,
      sessionDate: parsed.sessionDate,
      title: parsed.title,
      note: parsed.note,
      sourceType,
      sessionType: parsed.sessionType,
      startAt: parsed.trainStart,
      endAt: parsed.trainEnd,
      durationSec: parsed.durationSec,
      calories: parsed.calories,
      distanceKm: parsed.distanceKm,
      avgBpm: parsed.bpm,
    },
    create: {
      userId,
      rawRecordId: rawRecord.id,
      identityKey: parsed.identityKey,
      localId: parsed.localId,
      sessionDate: parsed.sessionDate,
      title: parsed.title,
      note: parsed.note,
      sourceType,
      sessionType: parsed.sessionType,
      startAt: parsed.trainStart,
      endAt: parsed.trainEnd,
      durationSec: parsed.durationSec,
      calories: parsed.calories,
      distanceKm: parsed.distanceKm,
      avgBpm: parsed.bpm,
    },
  });

  await prisma.workoutSet.deleteMany({
    where: {
      exercise: {
        sessionId: session.id,
      },
    },
  });
  await prisma.workoutExercise.deleteMany({
    where: { sessionId: session.id },
  });

  let setCount = 0;
  for (const exercise of parsed.exercises) {
    const createdExercise = await prisma.workoutExercise.create({
      data: {
        sessionId: session.id,
        orderIndex: exercise.orderIndex,
        name: exercise.name,
        exerciseType: exercise.exerciseType,
        durationSec: exercise.durationSec,
        distanceKm: exercise.distanceKm,
        calories: exercise.calories,
        bpm: exercise.bpm,
        note: exercise.note,
      },
    });

    for (const set of exercise.sets) {
      setCount += 1;
      await prisma.workoutSet.create({
        data: {
          exerciseId: createdExercise.id,
          setIndex: set.setIndex,
          weightKg: set.weightKg,
          reps: set.reps,
          durationSec: set.durationSec,
          distanceKm: set.distanceKm,
          calories: set.calories,
          bpm: set.bpm,
        },
      });
    }
  }

  return {
    sessionId: session.id,
    hasError: Boolean(parseError),
    setCount,
    identityKey: parsed.identityKey,
    datestr: parsed.datestr,
  };
}

export async function syncUserFromDirectory(userSlug = "sun"): Promise<SyncSummary> {
  const importRoot = resolveImportRoot();
  const recordsRoot = path.join(importRoot, "records");
  const user = await ensureUser(userSlug);

  const dataSource = await prisma.dataSource.upsert({
    where: {
      userId_rootPath: {
        userId: user.id,
        rootPath: importRoot,
      },
    },
    update: {
      kind: DataSourceKind.XUNJI_JSON,
      lastStatus: SyncStatus.RUNNING,
      lastMessage: "\u6b63\u5728\u626b\u63cf\u76ee\u5f55",
    },
    create: {
      userId: user.id,
      kind: DataSourceKind.XUNJI_JSON,
      rootPath: importRoot,
      lastStatus: SyncStatus.RUNNING,
      lastMessage: "\u6b63\u5728\u626b\u63cf\u76ee\u5f55",
    },
  });

  const run = await prisma.syncRun.create({
    data: {
      userId: user.id,
      dataSourceId: dataSource.id,
      status: SyncStatus.RUNNING,
      summary: "\u540c\u6b65\u5f00\u59cb",
    },
  });

  const files = (await walkFiles(recordsRoot)).sort();
  const daySet = new Set<string>();
  const errors: string[] = [];
  let importedRecords = 0;
  let failedRecords = 0;
  let importedSets = 0;

  try {
    for (const file of files) {
      const text = await readFile(file, "utf-8");
      const payload = JSON.parse(text) as {
        datestr?: string;
        res?: string[];
      };
      const lines = Array.isArray(payload.res) ? payload.res : [];
      const dayToken = payload.datestr ?? path.basename(file, ".json");
      daySet.add(dayToken);

      for (const rawLine of lines) {
        importedRecords += 1;
        try {
          const result = await upsertSessionData({
            userId: user.id,
            sourceFile: file,
            payload: text,
            rawLine,
          });
          if (result.hasError) {
            failedRecords += 1;
            errors.push(`parse fallback: ${path.basename(file)} -> ${rawLine.slice(0, 60)}`);
          }
          importedSets += result.setCount;
        } catch (error) {
          failedRecords += 1;
          const message = error instanceof Error ? error.message : "Unknown import error";
          errors.push(`${path.basename(file)}: ${message}`);
        }
      }
    }

    const status = failedRecords > 0 ? SyncStatus.PARTIAL : SyncStatus.SUCCESS;
    const latestSyncAt = new Date();
    const message = `\u5df2\u626b\u63cf ${files.length} \u4e2a\u6587\u4ef6\uff0c\u5bfc\u5165 ${importedRecords} \u6761\u8bad\u7ec3\u8bb0\u5f55\u3002`;

    await prisma.syncRun.update({
      where: { id: run.id },
      data: {
        status,
        finishedAt: latestSyncAt,
        scannedFiles: files.length,
        importedRecords,
        importedDays: daySet.size,
        importedSets,
        failedRecords,
        summary: message,
        errorLog: errors.length > 0 ? JSON.stringify(errors, null, 2) : null,
      },
    });

    await prisma.dataSource.update({
      where: { id: dataSource.id },
      data: {
        lastStatus: status,
        lastSyncedAt: latestSyncAt,
        lastMessage: message,
      },
    });

    return {
      runId: run.id,
      status,
      scannedFiles: files.length,
      importedRecords,
      importedDays: daySet.size,
      importedSets,
      failedRecords,
      latestSyncAt: latestSyncAt.toISOString(),
      message,
      errors,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "\u540c\u6b65\u5931\u8d25";

    await prisma.syncRun.update({
      where: { id: run.id },
      data: {
        status: SyncStatus.FAILED,
        finishedAt: new Date(),
        scannedFiles: files.length,
        importedRecords,
        importedDays: daySet.size,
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

export async function getDefaultUser() {
  const existing = await prisma.user.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
  });

  if (existing) {
    return existing;
  }

  return ensureUser("sun");
}
