-- 双配套：一套皮肤除了蓝图皮肤，还可以有酒馆主题、配套脚本。Worker 第一次用到时也会自己建，不跑迁移也行。
-- 没有对应行 = 老的纯蓝图皮肤。
CREATE TABLE IF NOT EXISTS skin_extra (
  skin_id TEXT PRIMARY KEY,
  kind    TEXT NOT NULL DEFAULT 'blueprint', -- blueprint | tavern | duo，只用来筛选
  parts   TEXT NOT NULL DEFAULT '{}'         -- JSON：{ theme?: {key,bytes,name}, script?: {key,bytes,name} }
);
