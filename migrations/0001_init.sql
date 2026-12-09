-- 皮肤广场初始表结构
CREATE TABLE IF NOT EXISTS skins (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  author       TEXT NOT NULL,
  summary      TEXT NOT NULL DEFAULT '',
  intro        TEXT NOT NULL DEFAULT '',
  tags         TEXT NOT NULL DEFAULT '[]',   -- JSON 数组
  images       TEXT NOT NULL DEFAULT '[]',   -- JSON：[{key,w,h,caption}]
  skin_key     TEXT NOT NULL,
  skin_bytes   INTEGER NOT NULL DEFAULT 0,
  skin_version TEXT NOT NULL DEFAULT '',
  edit_hash    TEXT NOT NULL,                -- 编辑令牌的 SHA-256（hex）
  downloads    INTEGER NOT NULL DEFAULT 0,
  status       TEXT NOT NULL DEFAULT 'public', -- public | hidden | deleted
  ip_hash      TEXT NOT NULL DEFAULT '',
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_skins_new ON skins(status, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_skins_hot ON skins(status, downloads DESC, created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS reports (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  skin_id    TEXT NOT NULL,
  reason     TEXT NOT NULL,
  ip_hash    TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reports_skin ON reports(skin_id, created_at DESC);

-- 限流：每次成功的写操作记一行
CREATE TABLE IF NOT EXISTS rate (
  ip_hash TEXT NOT NULL,
  kind    TEXT NOT NULL,                     -- post | put | report
  ts      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate ON rate(ip_hash, kind, ts);
