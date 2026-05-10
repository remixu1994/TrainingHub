import { GoalMetric, SessionType } from "@prisma/client";
import { endOfWeek, startOfDay, startOfWeek, subDays } from "date-fns";

import { prisma } from "@/lib/db";
import { getDefaultUser } from "@/lib/xunji/importer";

export type CoachContext = Awaited<ReturnType<typeof getCoachContext>>;

function labelSessionType(type: SessionType) {
  if (type === SessionType.STRENGTH) return "strength";
  if (type === SessionType.CARDIO) return "cardio";
  if (type === SessionType.RECOVERY) return "recovery";
  if (type === SessionType.MIXED) return "mixed";
  return "unknown";
}

export async function getCoachContext(rangeDays: number) {
  const user = await getDefaultUser();
  const now = new Date();
  const rangeStart = startOfDay(subDays(now, rangeDays - 1));
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const [sessions, goals, dailyMetrics] = await Promise.all([
    prisma.workoutSession.findMany({
      where: {
        userId: user.id,
        sessionDate: { gte: rangeStart },
      },
      include: {
        exercises: {
          include: { sets: true },
        },
      },
      orderBy: [{ sessionDate: "asc" }, { startAt: "asc" }],
    }),
    prisma.goal.findMany({
      where: { userId: user.id, isEnabled: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.dailyMetric.findMany({
      where: { userId: user.id, metricDate: { gte: rangeStart } },
      orderBy: { metricDate: "asc" },
    }),
  ]);

  const typeDistribution = sessions.reduce<Record<string, number>>((acc, session) => {
    const key = labelSessionType(session.sessionType);
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const exerciseCounts = new Map<string, number>();
  let totalSets = 0;
  let totalReps = 0;
  let totalVolume = 0;

  for (const session of sessions) {
    for (const exercise of session.exercises) {
      exerciseCounts.set(exercise.name, (exerciseCounts.get(exercise.name) ?? 0) + 1);
      for (const set of exercise.sets) {
        totalSets += 1;
        totalReps += set.reps ?? 0;
        totalVolume += (set.weightKg ?? 0) * (set.reps ?? 0);
      }
    }
  }

  const currentWeekSessions = sessions.filter(
    (session) => session.sessionDate >= weekStart && session.sessionDate <= weekEnd,
  );
  const weeklyCalories = currentWeekSessions.reduce(
    (sum, session) => sum + (session.calories ?? 0),
    0,
  );
  const goalValues = {
    [GoalMetric.WEEKLY_WORKOUTS]: currentWeekSessions.length,
    [GoalMetric.WEEKLY_CALORIES]: weeklyCalories,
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

  const lastSession = sessions.at(-1);
  const daysSinceLastWorkout = lastSession
    ? Math.floor((startOfDay(now).getTime() - startOfDay(lastSession.sessionDate).getTime()) / 86400000)
    : null;

  const bpmValues = [
    ...sessions.map((session) => session.avgBpm),
    ...sessions.flatMap((session) => session.exercises.map((exercise) => exercise.bpm)),
  ].filter((value): value is number => value !== null && value !== undefined);

  return {
    user: {
      id: user.id,
      slug: user.slug,
      displayName: user.displayName,
    },
    range: {
      days: rangeDays,
      startDate: rangeStart.toISOString().slice(0, 10),
      endDate: startOfDay(now).toISOString().slice(0, 10),
    },
    summary: {
      sessionCount: sessions.length,
      activeTrainingDays: new Set(sessions.map((session) => session.sessionDate.toISOString().slice(0, 10))).size,
      totalCalories: Math.round(sessions.reduce((sum, session) => sum + (session.calories ?? 0), 0)),
      totalDurationMinutes: Math.round(
        sessions.reduce((sum, session) => sum + (session.durationSec ?? 0), 0) / 60,
      ),
      totalDistanceKm: Number(
        sessions.reduce((sum, session) => sum + (session.distanceKm ?? 0), 0).toFixed(2),
      ),
      typeDistribution,
      daysSinceLastWorkout,
    },
    strength: {
      totalSets,
      totalReps,
      estimatedVolumeKg: Math.round(totalVolume),
      topExercises: [...exerciseCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([name, count]) => ({ name, count })),
    },
    recentSessions: sessions
      .slice(-10)
      .reverse()
      .map((session) => ({
        date: session.sessionDate.toISOString().slice(0, 10),
        title: session.title,
        type: labelSessionType(session.sessionType),
        durationMinutes: session.durationSec ? Math.round(session.durationSec / 60) : null,
        calories: session.calories ? Math.round(session.calories) : null,
        distanceKm: session.distanceKm,
        exerciseCount: session.exercises.length,
      })),
    goals: goals.map((goal) => {
      const currentValue = goalValues[goal.metric];
      return {
        metric: goal.metric,
        label: goal.label,
        targetValue: goal.targetValue,
        unit: goal.unit,
        currentValue,
        progressPercent:
          currentValue === null ? null : Math.min(100, Math.round((currentValue / goal.targetValue) * 100)),
      };
    }),
    unavailableMetrics: {
      bodyWeight: dailyMetrics.some((item) => item.weightKg !== null) ? "available" : "unavailable",
      bodyFat: "unavailable",
      averageHeartRate: bpmValues.length > 0 ? "partially_available" : "unavailable",
    },
  };
}
