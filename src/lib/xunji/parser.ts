import { createHash } from "node:crypto";

import { ExerciseType, SessionType } from "@prisma/client";

type ParsedMetricBag = {
  calories?: number;
  distanceKm?: number;
  durationSec?: number;
  bpm?: number;
  weightKg?: number;
  reps?: number;
};

export type ParsedSet = ParsedMetricBag & {
  setIndex: number;
};

export type ParsedExercise = ParsedMetricBag & {
  orderIndex: number;
  name: string;
  exerciseType: ExerciseType;
  note?: string;
  sets: ParsedSet[];
};

export type ParsedWorkoutLine = ParsedMetricBag & {
  rawLine: string;
  rawLineHash: string;
  sessionDate: Date;
  datestr: string;
  localId?: string;
  identityKey: string;
  title: string;
  note?: string;
  trainStart?: Date;
  trainEnd?: Date;
  sessionType: SessionType;
  exercises: ParsedExercise[];
  parseWarnings: string[];
};

const EXERCISE_START = /^\d+\./;
const SET_START = /^\d+\u7ec4$/;
const KG_RE = /^(\d+(?:\.\d+)?)kg$/i;
const REPS_RE = /^(\d+)\u6b21$/;
const DISTANCE_RE = /^(\d+(?:\.\d+)?)km$/i;
const CALORIES_RE = /^(\d+(?:\.\d+)?)kcal$/i;
const BPM_RE = /^(\d+)bpm$/i;
const TIME_RE = /^time:(\d+)s$/i;
const SESSION_CALORIE_RE = /^calorie:(\d+(?:\.\d+)?)$/i;

function hashLine(rawLine: string) {
  return createHash("sha1").update(rawLine).digest("hex");
}

function normalizeDatestr(value: string) {
  const raw = value.trim();
  if (/^\d{6}$/.test(raw)) {
    return `20${raw.slice(0, 2)}-${raw.slice(2, 4)}-${raw.slice(4, 6)}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }
  throw new Error(`Unsupported datestr token: ${value}`);
}

function parseMetricToken(token: string): ParsedMetricBag {
  const normalized = token.trim();
  let match = normalized.match(KG_RE);
  if (match) return { weightKg: Number(match[1]) };
  match = normalized.match(REPS_RE);
  if (match) return { reps: Number(match[1]) };
  match = normalized.match(DISTANCE_RE);
  if (match) return { distanceKm: Number(match[1]) };
  match = normalized.match(CALORIES_RE);
  if (match) return { calories: Number(match[1]) };
  match = normalized.match(BPM_RE);
  if (match) return { bpm: Number(match[1]) };
  match = normalized.match(TIME_RE);
  if (match) return { durationSec: Number(match[1]) };
  match = normalized.match(SESSION_CALORIE_RE);
  if (match) return { calories: Number(match[1]) };
  return {};
}

function mergeMetricBag(target: ParsedMetricBag, source: ParsedMetricBag) {
  if (source.calories !== undefined) target.calories = source.calories;
  if (source.distanceKm !== undefined) target.distanceKm = source.distanceKm;
  if (source.durationSec !== undefined) target.durationSec = source.durationSec;
  if (source.bpm !== undefined) target.bpm = source.bpm;
  if (source.weightKg !== undefined) target.weightKg = source.weightKg;
  if (source.reps !== undefined) target.reps = source.reps;
}

function inferExerciseType(tokens: string[], name: string): ExerciseType {
  if (tokens.some((token) => SET_START.test(token))) {
    return ExerciseType.STRENGTH;
  }
  if (name.includes("\u6062\u590d") || name.includes("\u62c9\u4f38")) {
    return ExerciseType.RECOVERY;
  }
  if (tokens.some((token) => token.includes("km") || token.includes("bpm") || token.includes("kcal"))) {
    return ExerciseType.CARDIO;
  }
  return ExerciseType.UNKNOWN;
}

function inferSessionType(exercises: ParsedExercise[], title: string): SessionType {
  const types = new Set(exercises.map((item) => item.exerciseType));
  if (title.includes("\u6062\u590d") || title.includes("\u62c9\u4f38")) {
    return SessionType.RECOVERY;
  }
  if (types.size === 0) return SessionType.UNKNOWN;
  if (types.size === 1) {
    const only = exercises[0]?.exerciseType;
    if (only === ExerciseType.STRENGTH) return SessionType.STRENGTH;
    if (only === ExerciseType.CARDIO) return SessionType.CARDIO;
    if (only === ExerciseType.RECOVERY) return SessionType.RECOVERY;
  }
  if (types.has(ExerciseType.STRENGTH) && types.has(ExerciseType.CARDIO)) {
    return SessionType.MIXED;
  }
  if (types.has(ExerciseType.STRENGTH)) return SessionType.STRENGTH;
  if (types.has(ExerciseType.CARDIO)) return SessionType.CARDIO;
  return SessionType.UNKNOWN;
}

function splitExerciseBlocks(tokens: string[]) {
  const blocks: string[][] = [];
  let current: string[] = [];

  for (const token of tokens) {
    if (EXERCISE_START.test(token) && current.length > 0) {
      blocks.push(current);
      current = [token];
      continue;
    }
    current.push(token);
  }

  if (current.length > 0) {
    blocks.push(current);
  }

  return blocks;
}

function parseTrainTime(token: string) {
  const value = token.slice("train_time:".length);
  const [start, end] = value.split("-");
  if (!start || !end) return {};

  const startMs = Number(start);
  const endMs = Number(end);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return {};

  return {
    trainStart: new Date(startMs),
    trainEnd: new Date(endMs),
    durationSec: Math.max(0, Math.round((endMs - startMs) / 1000)),
  };
}

function parseExerciseBlock(block: string[], orderIndex: number): ParsedExercise {
  const name = block[0].replace(/^\d+\./, "").trim();
  const tailTokens = block.slice(1);
  const exerciseType = inferExerciseType(tailTokens, name);
  const exercise: ParsedExercise = {
    orderIndex,
    name,
    exerciseType,
    sets: [],
  };

  if (exerciseType === ExerciseType.STRENGTH) {
    let currentSet: ParsedSet | null = null;
    const pendingNotes: string[] = [];

    for (const token of tailTokens) {
      if (SET_START.test(token)) {
        if (currentSet) {
          exercise.sets.push(currentSet);
        }
        currentSet = {
          setIndex: Number(token.replace("\u7ec4", "")),
        };
        continue;
      }

      const metrics = parseMetricToken(token);
      if (Object.keys(metrics).length > 0) {
        if (!currentSet) {
          currentSet = { setIndex: exercise.sets.length + 1 };
        }
        mergeMetricBag(currentSet, metrics);
        continue;
      }

      pendingNotes.push(token);
    }

    if (currentSet) {
      exercise.sets.push(currentSet);
    }
    if (pendingNotes.length > 0) {
      exercise.note = pendingNotes.join(" / ");
    }

    const setDuration = exercise.sets.reduce((sum, set) => sum + (set.durationSec ?? 0), 0);
    if (setDuration > 0) {
      exercise.durationSec = setDuration;
    }
    return exercise;
  }

  const notes: string[] = [];
  for (const token of tailTokens) {
    const metrics = parseMetricToken(token);
    if (Object.keys(metrics).length > 0) {
      mergeMetricBag(exercise, metrics);
    } else {
      notes.push(token);
    }
  }
  if (notes.length > 0) {
    exercise.note = notes.join(" / ");
  }
  return exercise;
}

export function parseWorkoutLine(rawLine: string): ParsedWorkoutLine {
  const tokens = rawLine
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  if (tokens.length < 2) {
    throw new Error("Line does not contain enough tokens.");
  }

  const datestr = normalizeDatestr(tokens[0]);
  const sessionDate = new Date(`${datestr}T00:00:00`);
  let cursor = 1;
  let localId: string | undefined;

  if (tokens[cursor]?.startsWith("id:")) {
    localId = tokens[cursor].slice(3).trim();
    cursor += 1;
  }

  const title = tokens[cursor] ?? "\u672a\u547d\u540d\u8bad\u7ec3";
  cursor += 1;

  const noteParts: string[] = [];
  const sessionMetrics: ParsedMetricBag = {};
  let trainStart: Date | undefined;
  let trainEnd: Date | undefined;
  let durationFromTrainTime: number | undefined;

  if (tokens[cursor]?.startsWith("train_time:")) {
    const parsedTime = parseTrainTime(tokens[cursor]);
    trainStart = parsedTime.trainStart;
    trainEnd = parsedTime.trainEnd;
    durationFromTrainTime = parsedTime.durationSec;
    cursor += 1;
  }

  while (cursor < tokens.length && !EXERCISE_START.test(tokens[cursor])) {
    const metrics = parseMetricToken(tokens[cursor]);
    if (Object.keys(metrics).length > 0) {
      mergeMetricBag(sessionMetrics, metrics);
    } else {
      noteParts.push(tokens[cursor]);
    }
    cursor += 1;
  }

  const exerciseBlocks = splitExerciseBlocks(tokens.slice(cursor));
  const exercises = exerciseBlocks
    .filter((block) => block.length > 0)
    .map((block, index) => parseExerciseBlock(block, index + 1));

  const derivedDuration = exercises.reduce(
    (sum, exercise) => sum + (exercise.durationSec ?? 0),
    0,
  );
  const durationSec =
    durationFromTrainTime ??
    sessionMetrics.durationSec ??
    (derivedDuration > 0 ? derivedDuration : undefined);

  const derivedCalories = exercises.reduce(
    (sum, exercise) => sum + (exercise.calories ?? 0),
    0,
  );
  const calories =
    sessionMetrics.calories ??
    (derivedCalories > 0 ? derivedCalories : undefined);

  const derivedDistance = exercises.reduce(
    (sum, exercise) => sum + (exercise.distanceKm ?? 0),
    0,
  );
  const distanceKm =
    sessionMetrics.distanceKm ??
    (derivedDistance > 0 ? derivedDistance : undefined);

  const bpmValues = [
    sessionMetrics.bpm,
    ...exercises.map((exercise) => exercise.bpm),
    ...exercises.flatMap((exercise) => exercise.sets.map((set) => set.bpm)),
  ].filter((value): value is number => value !== undefined);

  return {
    rawLine,
    rawLineHash: hashLine(rawLine),
    datestr,
    sessionDate,
    localId,
    identityKey: localId ? `local:${localId}` : `line:${datestr}:${hashLine(rawLine)}`,
    title,
    note: noteParts.length > 0 ? noteParts.join(" / ") : undefined,
    trainStart,
    trainEnd,
    durationSec,
    calories,
    distanceKm,
    bpm:
      bpmValues.length > 0
        ? Math.round(bpmValues.reduce((sum, value) => sum + value, 0) / bpmValues.length)
        : undefined,
    sessionType: inferSessionType(exercises, title),
    exercises,
    parseWarnings: [],
  };
}
