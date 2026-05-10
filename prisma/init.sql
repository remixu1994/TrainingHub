CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "DataSource" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "rootPath" TEXT NOT NULL,
    "lastSyncedAt" DATETIME,
    "lastStatus" TEXT NOT NULL DEFAULT 'IDLE',
    "lastMessage" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "DataSource_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "SyncRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "dataSourceId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RUNNING',
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" DATETIME,
    "scannedFiles" INTEGER NOT NULL DEFAULT 0,
    "importedRecords" INTEGER NOT NULL DEFAULT 0,
    "importedDays" INTEGER NOT NULL DEFAULT 0,
    "importedSets" INTEGER NOT NULL DEFAULT 0,
    "failedRecords" INTEGER NOT NULL DEFAULT 0,
    "summary" TEXT,
    "errorLog" TEXT,
    CONSTRAINT "SyncRun_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SyncRun_dataSourceId_fkey" FOREIGN KEY ("dataSourceId") REFERENCES "DataSource" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "RawWorkoutRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "sourceFile" TEXT NOT NULL,
    "sessionDate" DATETIME NOT NULL,
    "identityKey" TEXT NOT NULL,
    "localId" TEXT,
    "rawLineHash" TEXT NOT NULL,
    "trainStart" DATETIME,
    "trainEnd" DATETIME,
    "rawLine" TEXT NOT NULL,
    "payload" TEXT,
    "parseError" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RawWorkoutRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "WorkoutSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "rawRecordId" TEXT NOT NULL,
    "identityKey" TEXT NOT NULL,
    "localId" TEXT,
    "sessionDate" DATETIME NOT NULL,
    "title" TEXT NOT NULL,
    "note" TEXT,
    "sourceType" TEXT NOT NULL DEFAULT 'XUNJI_JSON',
    "sessionType" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "startAt" DATETIME,
    "endAt" DATETIME,
    "durationSec" INTEGER,
    "calories" REAL,
    "distanceKm" REAL,
    "avgBpm" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WorkoutSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "WorkoutSession_rawRecordId_fkey" FOREIGN KEY ("rawRecordId") REFERENCES "RawWorkoutRecord" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "WorkoutExercise" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "exerciseType" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "durationSec" INTEGER,
    "distanceKm" REAL,
    "calories" REAL,
    "bpm" INTEGER,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WorkoutExercise_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "WorkoutSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "WorkoutSet" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "exerciseId" TEXT NOT NULL,
    "setIndex" INTEGER NOT NULL,
    "weightKg" REAL,
    "reps" INTEGER,
    "durationSec" INTEGER,
    "distanceKm" REAL,
    "calories" REAL,
    "bpm" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WorkoutSet_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "WorkoutExercise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "Goal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "targetValue" REAL NOT NULL,
    "unit" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Goal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "DailyMetric" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "metricDate" DATETIME NOT NULL,
    "weightKg" REAL,
    "restingHeartRate" INTEGER,
    "avgHeartRate" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "DailyMetric_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "XunjiDayCache" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "datestr" TEXT NOT NULL,
    "resJson" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "fetchedAt" DATETIME NOT NULL,
    "warning" TEXT,
    "error" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "XunjiDayCache_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "User_slug_key" ON "User"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "DataSource_userId_rootPath_key" ON "DataSource"("userId", "rootPath");
CREATE UNIQUE INDEX IF NOT EXISTS "RawWorkoutRecord_userId_identityKey_key" ON "RawWorkoutRecord"("userId", "identityKey");
CREATE UNIQUE INDEX IF NOT EXISTS "RawWorkoutRecord_userId_sessionDate_rawLineHash_key" ON "RawWorkoutRecord"("userId", "sessionDate", "rawLineHash");
CREATE UNIQUE INDEX IF NOT EXISTS "WorkoutSession_rawRecordId_key" ON "WorkoutSession"("rawRecordId");
CREATE UNIQUE INDEX IF NOT EXISTS "WorkoutSession_userId_identityKey_key" ON "WorkoutSession"("userId", "identityKey");
CREATE UNIQUE INDEX IF NOT EXISTS "WorkoutExercise_sessionId_orderIndex_key" ON "WorkoutExercise"("sessionId", "orderIndex");
CREATE UNIQUE INDEX IF NOT EXISTS "WorkoutSet_exerciseId_setIndex_key" ON "WorkoutSet"("exerciseId", "setIndex");
CREATE UNIQUE INDEX IF NOT EXISTS "Goal_userId_metric_key" ON "Goal"("userId", "metric");
CREATE UNIQUE INDEX IF NOT EXISTS "DailyMetric_userId_metricDate_key" ON "DailyMetric"("userId", "metricDate");
CREATE UNIQUE INDEX IF NOT EXISTS "XunjiDayCache_userId_datestr_key" ON "XunjiDayCache"("userId", "datestr");

CREATE TABLE IF NOT EXISTS "AiProviderConfig" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "provider" TEXT NOT NULL,
    "baseUrl" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "apiKeyEnv" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "AiAnalysisRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "rangeDays" INTEGER NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'zh-CN',
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RUNNING',
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" DATETIME,
    "promptSnapshot" TEXT,
    "dataSnapshot" TEXT,
    "resultJson" TEXT,
    "resultMarkdown" TEXT,
    "errorMessage" TEXT,
    CONSTRAINT "AiAnalysisRun_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "AiCoachThread" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "analysisRunId" TEXT,
    "title" TEXT,
    "rangeDays" INTEGER NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'zh-CN',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AiCoachThread_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AiCoachThread_analysisRunId_fkey" FOREIGN KEY ("analysisRunId") REFERENCES "AiAnalysisRun" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "AiCoachMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AiCoachMessage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AiCoachMessage_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "AiCoachThread" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "AiProviderConfig_provider_key" ON "AiProviderConfig"("provider");
