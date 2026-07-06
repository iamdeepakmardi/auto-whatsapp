-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: add-calendar-integration
-- Run this in: Supabase Dashboard → SQL Editor → New query → Paste → Run
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Add calendarEnabled flag to clients table
ALTER TABLE "clients" ADD COLUMN IF NOT EXISTS "calendarEnabled" BOOLEAN NOT NULL DEFAULT false;

-- 2. Create calendar_configs table
CREATE TABLE IF NOT EXISTS "calendar_configs" (
    "id"                  TEXT NOT NULL,
    "clientId"            TEXT NOT NULL,
    "googleAccessToken"   TEXT NOT NULL,
    "googleRefreshToken"  TEXT NOT NULL,
    "tokenExpiresAt"      TIMESTAMP(3) NOT NULL,
    "calendarId"          TEXT NOT NULL DEFAULT 'primary',
    "meetingDuration"     INTEGER NOT NULL DEFAULT 30,
    "meetingTitle"        TEXT NOT NULL DEFAULT 'Property Consultation',
    "timezone"            TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    "createdAt"           TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"           TIMESTAMP(3) NOT NULL,

    CONSTRAINT "calendar_configs_pkey" PRIMARY KEY ("id")
);

-- 3. Create scheduled_meetings table
CREATE TABLE IF NOT EXISTS "scheduled_meetings" (
    "id"             TEXT NOT NULL,
    "clientId"       TEXT NOT NULL,
    "leadId"         TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "googleEventId"  TEXT NOT NULL,
    "startTime"      TIMESTAMP(3) NOT NULL,
    "endTime"        TIMESTAMP(3) NOT NULL,
    "meetingLink"    TEXT,
    "status"         TEXT NOT NULL DEFAULT 'CONFIRMED',
    "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"      TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scheduled_meetings_pkey" PRIMARY KEY ("id")
);

-- 4. Unique index: one calendar config per client
CREATE UNIQUE INDEX IF NOT EXISTS "calendar_configs_clientId_key"
    ON "calendar_configs"("clientId");

-- 5. Foreign key: calendar_configs → clients
ALTER TABLE "calendar_configs"
    ADD CONSTRAINT "calendar_configs_clientId_fkey"
    FOREIGN KEY ("clientId") REFERENCES "clients"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- 6. Foreign key: scheduled_meetings → clients
ALTER TABLE "scheduled_meetings"
    ADD CONSTRAINT "scheduled_meetings_clientId_fkey"
    FOREIGN KEY ("clientId") REFERENCES "clients"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- 7. Foreign key: scheduled_meetings → leads
ALTER TABLE "scheduled_meetings"
    ADD CONSTRAINT "scheduled_meetings_leadId_fkey"
    FOREIGN KEY ("leadId") REFERENCES "leads"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Done! Verify:
-- SELECT column_name FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'calendarEnabled';
-- SELECT table_name FROM information_schema.tables WHERE table_name IN ('calendar_configs', 'scheduled_meetings');
