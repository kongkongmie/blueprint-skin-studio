-- 接入蓝乐园：记录发布者（Discord 账号）。旧数据这四列为 NULL，publisher 显示为 null。
ALTER TABLE skins ADD COLUMN owner_id TEXT;
ALTER TABLE skins ADD COLUMN owner_name TEXT;
ALTER TABLE skins ADD COLUMN owner_username TEXT;
ALTER TABLE skins ADD COLUMN owner_avatar TEXT;
CREATE INDEX IF NOT EXISTS idx_skins_owner ON skins(owner_id, created_at DESC);
