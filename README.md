# 蓝图皮肤工坊（Blueprint Skin Studio）

当前同步版本：**V1.6.5**

纯前端单页离线工具，打开即可设计 **SillyTavern 蓝图预设** 的自定义皮肤（`.bpskin.json`），支持：
- 日间 / 夜间双态调色盘与对比度检查
- 顶栏、导航栏、卡片形态与 TOP 卡内排版
- 公链素材与自由拖拽贴纸
- 安全 DIY CSS 防串色沙箱与零串色实时哨兵
- 一键导出展示长图（PNG）

## 导入酒馆用法
1. 在页面设计并点击「⬇ 导出皮肤包」保存 `.bpskin.json`。
2. 打开酒馆的 **蓝图主脑 → 综合设置 → 外观 → 自定义皮肤工坊与管理**，导入刚导出的文件即可。

## 托管与更新
本仓库部署在 Cloudflare Workers：`public/` 是静态资源（工坊 `index.html`、皮肤广场 `gallery.html`），`src/worker.js` 处理 `/api/*` 与 `/f/*`（D1 存元数据、KV 存皮肤包和图片；都在免费档内，不用绑卡）。接口约定见 `docs/API.md`，管理员操作见 `scripts/admin.md`。

### 首次部署
1. `npx wrangler d1 create bss-db`，把输出的 `database_id` 填进 `wrangler.jsonc` 的 `REPLACE_WITH_D1_ID`。
2. `npx wrangler d1 migrations apply bss-db --remote`
3. `npx wrangler kv namespace create bss-files`，把输出的 `id` 填进 `wrangler.jsonc` 的 `REPLACE_WITH_KV_ID`。
4. `npx wrangler secret put ADMIN_TOKEN`（管理员口令），`npx wrangler secret put IP_SALT`（任意长随机串，用于 IP 哈希）。
5. 推 GitHub 触发自动部署，或手动 `npx wrangler deploy`。

### 本地开发与冒烟测试
```
npx wrangler d1 migrations apply bss-db --local
npx wrangler dev --local --var ADMIN_TOKEN:test-admin
node scripts/smoke.mjs            # 另开终端
```
`.wrangler/` 与 `node_modules/` 已在 `.gitignore`。

### 日常更新
改完 `public/index.html` 等推到 GitHub 即自动部署；`public/_headers` 让页面刷新即用最新版。新增迁移文件放 `migrations/`，再对 `--remote` 执行一次 apply。
