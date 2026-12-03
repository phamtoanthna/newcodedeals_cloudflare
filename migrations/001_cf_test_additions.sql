-- Additive-only migration for Neon `cf-test` branch
-- Safe to run multiple times (idempotent)

CREATE TABLE IF NOT EXISTS rebuild_jobs (
  id SERIAL PRIMARY KEY,
  requested_by INTEGER,
  status VARCHAR(32) NOT NULL DEFAULT 'queued',
  triggered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_rebuild_jobs_triggered_at ON rebuild_jobs (triggered_at DESC);
