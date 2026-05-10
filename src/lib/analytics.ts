import { GoalMetric, Prisma, SessionType } from "@prisma/client";
import {
  eachDayOfInterval,
  endOfWeek,
  format,
  isSameDay,
  parseISO,
  startOfDay,
  startOfWeek,
  subDays,
} from "date-fns";

import { prisma } from "@/lib/db";
import { buildInsights } from "@/lib/insights";
import { defaultLocale, getDictionary, type Locale } from "@/lib/i18n/config";
import { getDefaultUser } from "@/lib/xunji/importer";

export async function getDashboardData(rangeDays = 30, locale: Locale = defaultLocale) {
  const user = await getDefaultUser();
  const t = getDictionary(locale);
  const now = new Date();
  const rangeStart = startOfDay(subDays(now, rangeDays - 1));
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const [sessions, recentSessions, goals, syncStatus, dailyMetrics, totalSessionCount, lastSession] =
    await Promise.all([
      prisma.workoutSession.findMany({
        where: {
          userId: user.id,
          sessionDate: {
            gte: rangeStart,
          },
        },
        include: {
          exercises: true,
        },
        orderBy: {
          sessionDate: "asc",
        },
      }),
      prisma.workoutSession.findMany({
        where: { userId: user.id },
        include: { exercises: true },
        orderBy: [{ sessionDate: "desc" }, { startAt: "desc" }],
        take: 6,
      }),
      prisma.goal.findMany({
        where: { userId: user.id, isEnabled: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.dataSource.findFirst({
        where: { userId: user.id },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.dailyMetric.findMany({
        where: { userId: user.id },
        orderBy: { metricDate: "asc" },
      }),
      prisma.workoutSession.count({
        where: { userId: user.id },
      }),
      prisma.workoutSession.findFirst({
        where: { userId: user.id },
        orderBy: [{ sessionDate: "desc" }, { startAt: "desc" }],
      }),
    ]);

  const currentWeekSessions = sessions.filter(
    (session) => session.sessionDate >= weekStart && session.sessionDate <= weekEnd,
  );
  const totalCalories = sessions.reduce((sum, session) => sum + (session.calories ?? 0), 0);
  const workoutCount = currentWeekSessions.length;

  const bpmValues = sessions
    .flatMap((session) => [session.avgBpm, ...session.exercises.map((exercise) => exercise.bpm)])
    .filter((value): value is number => value !== null && value !== undefined);
  const averageBpm =
    bpmValues.length > 0
      ? Math.round(bpmValues.reduce((sum, value) => sum + value, 0) / bpmValues.length)
      : null;

  const weightValues = dailyMetrics.filter(
    (item) => item.weightKg !== null && item.weightKg !== undefined,
  );
  const weightChange =
    weightValues.length >= 2
      ? Number((weightValues.at(-1)!.weightKg! - weightValues[0].weightKg!).toFixed(1))
      : null;

  const days = eachDayOfInterval({
    start: rangeStart,
    end: startOfDay(now),
  });
  const trendData = days.map((day) => {
    const daySessions = sessions.filter((session) => isSameDay(session.sessionDate, day));
    return {
      date: format(day, "MM-dd"),
      label: format(day, "M/d"),
      calories: Math.round(daySessions.reduce((sum, session) => sum + (session.calories ?? 0), 0)),
      count: daySessions.length,
    };
  });

  const currentValues = {
    [GoalMetric.WEEKLY_WORKOUTS]: workoutCount,
    [GoalMetric.WEEKLY_CALORIES]: currentWeekSessions.reduce(
      (sum, session) => sum + (session.calories ?? 0),
      0,
    ),
    [GoalMetric.STRENGTH_SESSIONS]: currentWeekSessions.filter(
      (session) =>
        session.sessionType === SessionType.STRENGTH || session.sessionType === SessionType.MIXED,
    ).length,
    [GoalMetric.CARDIO_SESSIONS]: currentWeekSessions.filter(
      (session) =>
        session.sessionType === SessionType.CARDIO || session.sessionType === SessionType.MIXED,
    ).length,
    [GoalMetric.FAT_LOSS]: null,
  } as const;

  const goalsWithProgress = goals.map((goal) => {
    const currentValue = currentValues[goal.metric];
    return {
      ...goal,
      currentValue,
      progress:
        currentValue === null
          ? null
          : Math.min(100, Math.round((currentValue / goal.targetValue) * 100)),
    };
  });

  const insights = buildInsights({
    weeklyWorkoutCount: workoutCount,
    weeklyCalories: currentValues[GoalMetric.WEEKLY_CALORIES],
    daysSinceLastWorkout: lastSession
      ? Math.floor(
          (startOfDay(now).getTime() - startOfDay(lastSession.sessionDate).getTime()) / 86400000,
        )
      : null,
    weeklyStrengthSessions: currentValues[GoalMetric.STRENGTH_SESSIONS],
    weeklyCardioSessions: currentValues[GoalMetric.CARDIO_SESSIONS],
    goals: goalsWithProgress.map((goal) => ({
      metric: goal.metric,
      label: t.goalsByMetric[goal.metric] ?? goal.label,
      targetValue: goal.targetValue,
      currentValue: goal.currentValue,
    })),
  }, locale);

  return {
    user,
    rangeDays,
    kpis: {
      weeklyWorkoutCount: workoutCount,
      totalCalories: Math.round(totalCalories),
      averageBpm,
      weightChange,
    },
    trendData,
    recentSessions,
    goals: goalsWithProgress.map((goal) => ({
      ...goal,
      label: t.goalsByMetric[goal.metric] ?? goal.label,
    })),
    insights,
    syncStatus: {
      lastSyncedAt: syncStatus?.lastSyncedAt?.toISOString() ?? null,
      lastStatus: syncStatus?.lastStatus ?? null,
      lastMessage: syncStatus?.lastMessage ?? null,
      rootPath: syncStatus?.rootPath ?? null,
      totalSessionCount,
    },
  };
}

export async function getAnalyticsData(rangeDays = 30, locale: Locale = defaultLocale) {
  const user = await getDefaultUser();
  const t = getDictionary(locale);
  const now = new Date();
  const rangeStart = startOfDay(subDays(now, rangeDays - 1));

  const sessions = await prisma.workoutSession.findMany({
    where: {
      userId: user.id,
      sessionDate: { gte: rangeStart },
    },
    include: {
      exercises: {
        include: {
          sets: true,
        },
      },
    },
    orderBy: { sessionDate: "asc" },
  });

  const days = eachDayOfInterval({
    start: rangeStart,
    end: startOfDay(now),
  });
  const trend = days.map((day) => {
    const daySessions = sessions.filter((session) => isSameDay(session.sessionDate, day));
    return {
      date: format(day, "MM-dd"),
      workouts: daySessions.length,
      calories: Math.round(daySessions.reduce((sum, session) => sum + (session.calories ?? 0), 0)),
    };
  });

  const typeMap = new Map<string, number>();
  const titleMap = new Map<string, number>();
  let totalSets = 0;
  let totalReps = 0;
  let totalVolume = 0;

  for (const session of sessions) {
    const typeLabel = t.sessionTypes[session.sessionType];
    typeMap.set(typeLabel, (typeMap.get(typeLabel) ?? 0) + 1);

    for (const exercise of session.exercises) {
      titleMap.set(exercise.name, (titleMap.get(exercise.name) ?? 0) + 1);
      for (const set of exercise.sets) {
        totalSets += 1;
        totalReps += set.reps ?? 0;
        totalVolume += (set.weightKg ?? 0) * (set.reps ?? 0);
      }
    }
  }

  const typeDistribution = [...typeMap.entries()].map(([name, value]) => ({ name, value }));
  const topExercises = [...titleMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, count]) => ({ name, count }));

  const dashboard = await getDashboardData(rangeDays, locale);

  return {
    user,
    rangeDays,
    trend,
    typeDistribution,
    topExercises,
    strengthSummary: {
      totalSets,
      totalReps,
      totalVolume: Math.round(totalVolume),
    },
    insights: dashboard.insights,
    goals: dashboard.goals,
  };
}

export async function getWorkoutList(params: {
  page?: number;
  pageSize?: number;
  query?: string;
  sessionType?: string;
}) {
  const user = await getDefaultUser();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 12));
  const query = params.query?.trim();
  const sessionType = params.sessionType?.trim();
  const skip = (page - 1) * pageSize;

  const where: Prisma.WorkoutSessionWhereInput = {
    userId: user.id,
  };

  if (sessionType && sessionType !== "ALL") {
    where.sessionType = sessionType as SessionType;
  }

  if (query) {
    const or: Prisma.WorkoutSessionWhereInput[] = [
      { title: { contains: query } },
      { note: { contains: query } },
      { exercises: { some: { name: { contains: query } } } },
    ];
    if (/^\d{4}-\d{2}-\d{2}$/.test(query)) {
      const date = parseISO(query);
      or.push({
        sessionDate: {
          gte: startOfDay(date),
          lte: new Date(startOfDay(date).getTime() + 86400000 - 1),
        },
      });
    }
    where.OR = or;
  }

  const [total, sessions] = await Promise.all([
    prisma.workoutSession.count({ where }),
    prisma.workoutSession.findMany({
      where,
      include: {
        rawRecord: true,
        exercises: {
          include: {
            sets: true,
          },
        },
      },
      orderBy: [{ sessionDate: "desc" }, { startAt: "desc" }],
      skip,
      take: pageSize,
    }),
  ]);

  return {
    user,
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    sessions,
  };
}

export async function getGoalsData(locale: Locale = defaultLocale) {
  const user = await getDefaultUser();
  const t = getDictionary(locale);
  const goals = await prisma.goal.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });
  const dashboard = await getDashboardData(30, locale);

  return {
    user,
    goals: dashboard.goals.map((goal) => ({
      ...goal,
      label: t.goalsByMetric[goal.metric] ?? goal.label,
      description: goals.find((item) => item.id === goal.id)?.description ?? null,
    })),
  };
}

export async function updateGoalValues(
  updates: Array<{ metric: GoalMetric; targetValue: number }>,
) {
  const user = await getDefaultUser();
  await Promise.all(
    updates.map((update) =>
      prisma.goal.updateMany({
        where: {
          userId: user.id,
          metric: update.metric,
        },
        data: {
          targetValue: update.targetValue,
        },
      }),
    ),
  );

  return getGoalsData();
}

export async function getSyncPageData() {
  const user = await getDefaultUser();
  const [source, runs, sessionCount, exerciseCount, rawCount, cacheCount, lastCache, fallbackCount] = await Promise.all([
    prisma.dataSource.findFirst({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.syncRun.findMany({
      where: { userId: user.id },
      orderBy: { startedAt: "desc" },
      take: 10,
    }),
    prisma.workoutSession.count({ where: { userId: user.id } }),
    prisma.workoutExercise.count({
      where: {
        session: {
          userId: user.id,
        },
      },
    }),
    prisma.rawWorkoutRecord.count({ where: { userId: user.id } }),
    prisma.xunjiDayCache.count({ where: { userId: user.id } }),
    prisma.xunjiDayCache.findFirst({
      where: { userId: user.id },
      orderBy: { fetchedAt: "desc" },
    }),
    prisma.xunjiDayCache.count({
      where: { userId: user.id, source: "cache-fallback" },
    }),
  ]);

  return {
    user,
    source,
    runs,
    stats: {
      sessionCount,
      exerciseCount,
      rawCount,
      cacheCount,
      fallbackCount,
    },
    lastCache,
  };
}
