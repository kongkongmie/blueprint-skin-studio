-- 「我传过的图」：一键转公链存的图（图本身在 KV / R2，这里只记归属）。Worker 第一次用到时也会自己建，不跑迁移也行。
CREATE TABLE IF NOT EXISTS assets (
  key        TEXT PRIMARY KEY,
  owner_id   TEXT NOT NULL,
  bytes      INTEGER NOT NULL DEFAULT 0,
  w          INTEGER NOT NULL DEFAULT 0,
  h          INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_assets_owner ON assets(owner_id, created_at DESC);
