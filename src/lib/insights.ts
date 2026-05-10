import type { GoalMetric } from "@prisma/client";

import { defaultLocale, type Locale } from "@/lib/i18n/config";

export type InsightInput = {
  weeklyWorkoutCount: number;
  weeklyCalories: number;
  daysSinceLastWorkout: number | null;
  weeklyStrengthSessions: number;
  weeklyCardioSessions: number;
  goals: Array<{
    metric: GoalMetric;
    label: string;
    targetValue: number;
    currentValue: number | null;
  }>;
};

export type InsightItem = {
  title: string;
  body: string;
  tone: "good" | "warn" | "info";
};

export function buildInsights(input: InsightInput, locale: Locale = defaultLocale): InsightItem[] {
  return locale === "en-US" ? buildEnglishInsights(input) : buildChineseInsights(input);
}

function buildChineseInsights(input: InsightInput): InsightItem[] {
  const items: InsightItem[] = [];

  if (input.weeklyWorkoutCount < 3) {
    items.push({
      title: "训练频率偏低",
      body: "本周训练次数还不够稳定，建议至少补到 3 次，先把训练节奏拉回来。",
      tone: "warn",
    });
  } else {
    items.push({
      title: "训练节奏稳定",
      body: "本周已经保持了不错的训练频率，继续把恢复和训练质量一起盯住。",
      tone: "good",
    });
  }

  if (input.daysSinceLastWorkout !== null && input.daysSinceLastWorkout >= 4) {
    items.push({
      title: "间隔有点长",
      body: `距离上一次训练已经 ${input.daysSinceLastWorkout} 天，建议先安排一节轻中强度训练重新启动状态。`,
      tone: "warn",
    });
  }

  if (input.weeklyCardioSessions > input.weeklyStrengthSessions + 2) {
    items.push({
      title: "有氧占比偏高",
      body: "最近有氧训练更多，如果目标包含力量提升，建议补 1 到 2 次力量训练。",
      tone: "info",
    });
  }

  if (input.weeklyStrengthSessions > input.weeklyCardioSessions + 2) {
    items.push({
      title: "力量训练占比高",
      body: "近期力量训练更密集，可以补一节有氧或恢复训练，平衡心肺和疲劳管理。",
      tone: "info",
    });
  }

  const laggingGoals = input.goals.filter(
    (goal) =>
      goal.currentValue !== null &&
      goal.targetValue > 0 &&
      goal.currentValue / goal.targetValue < 0.5,
  );

  if (laggingGoals.length > 0) {
    items.push({
      title: "目标进度落后",
      body: `当前落后较多的目标有：${laggingGoals.map((goal) => goal.label).join("、")}，建议优先做稳 1 到 2 个目标。`,
      tone: "warn",
    });
  }

  if (items.length === 0) {
    items.push({
      title: "数据还在积累",
      body: "当前训练记录还不足以形成明显建议，继续同步和记录后会看到更完整的判断。",
      tone: "info",
    });
  }

  return items.slice(0, 3);
}

function buildEnglishInsights(input: InsightInput): InsightItem[] {
  const items: InsightItem[] = [];

  if (input.weeklyWorkoutCount < 3) {
    items.push({
      title: "Training frequency is low",
      body: "This week's training frequency is not stable yet. Aim for at least 3 sessions to rebuild rhythm first.",
      tone: "warn",
    });
  } else {
    items.push({
      title: "Training rhythm is stable",
      body: "You have kept a solid training frequency this week. Keep watching both recovery and session quality.",
      tone: "good",
    });
  }

  if (input.daysSinceLastWorkout !== null && input.daysSinceLastWorkout >= 4) {
    items.push({
      title: "Long gap since last workout",
      body: `It has been ${input.daysSinceLastWorkout} days since the last workout. Start with a light-to-moderate session to restart momentum.`,
      tone: "warn",
    });
  }

  if (input.weeklyCardioSessions > input.weeklyStrengthSessions + 2) {
    items.push({
      title: "Cardio share is high",
      body: "Cardio has dominated recently. If strength gain is part of the goal, add 1 to 2 strength sessions.",
      tone: "info",
    });
  }

  if (input.weeklyStrengthSessions > input.weeklyCardioSessions + 2) {
    items.push({
      title: "Strength share is high",
      body: "Strength work has been dense recently. Add one cardio or recovery session to balance fatigue management.",
      tone: "info",
    });
  }

  const laggingGoals = input.goals.filter(
    (goal) =>
      goal.currentValue !== null &&
      goal.targetValue > 0 &&
      goal.currentValue / goal.targetValue < 0.5,
  );

  if (laggingGoals.length > 0) {
    items.push({
      title: "Goal progress is behind",
      body: `The most behind goals are: ${laggingGoals.map((goal) => goal.label).join(", ")}. Prioritize stabilizing 1 to 2 of them first.`,
      tone: "warn",
    });
  }

  if (items.length === 0) {
    items.push({
      title: "Data is still accumulating",
      body: "There is not enough workout history for a strong recommendation yet. Keep syncing and logging for a clearer read.",
      tone: "info",
    });
  }

  return items.slice(0, 3);
}
