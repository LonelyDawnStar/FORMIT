CREATE TABLE IF NOT EXISTS generation_quota (
  endpoint TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  daily_count INTEGER NOT NULL DEFAULT 0,
  total_count INTEGER NOT NULL DEFAULT 0
);
