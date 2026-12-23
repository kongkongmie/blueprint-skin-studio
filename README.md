# 蓝图皮肤工坊（Blueprint Skin Studio）

当前同步版本：**V1.7.1**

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
本仓库部署在 Cloudflare Workers：工坊 `index.html` 在自己域名根路径；皮肤广场 `gallery.html`、管理页 `admin.html`、发表中转页 `bridge.html` 和接口挂在蓝乐园 `https://home.lanleyuan.workers.dev/skins` 下（蓝乐园 Worker 经 Service Binding 转发并签身份头）。`src/worker.js` 按 `/skins` 前缀路由；`STUDIO_ORIGIN` / `HOME_ORIGIN` 在 `wrangler.jsonc` 的 vars 里；secret 另需 `BSS_PROXY_SECRET`（与蓝乐园同一个）。D1 存元数据、KV 存皮肤包和图片（免费档）。约定见 `docs/接入蓝乐园.md`、`docs/API.md`；管理员操作见 `scripts/admin.md`（路径需加 `/skins`）。

### 首次部署
1. `npx wrangler d1 create bss-db`，把输出的 `database_id` 填进 `wrangler.jsonc` 的 `REPLACE_WITH_D1_ID`。
2. `npx wrangler d1 migrations apply bss-db --remote`
3. `npx wrangler kv namespace create bss-files`，把输出的 `id` 填进 `wrangler.jsonc` 的 `REPLACE_WITH_KV_ID`。
4. `npx wrangler secret put ADMIN_TOKEN`（管理员口令），`npx wrangler secret put IP_SALT`（任意长随机串，用于 IP 哈希），`npx wrangler secret put BSS_PROXY_SECRET`（与蓝乐园一致）。
5. 推 GitHub 触发自动部署，或手动 `npx wrangler deploy`。

### 本地开发与冒烟测试
```
npx wrangler d1 migrations apply bss-db --local
npx wrangler dev --local --var BSS_PROXY_SECRET:test-proxy --var ADMIN_TOKEN:test-admin --var STUDIO_ORIGIN:http://127.0.0.1:8787 --var HOME_ORIGIN:http://localhost:8787
node scripts/smoke.mjs            # 另开终端；脚本自己签身份头
```
`.wrangler/` 与 `node_modules/` 已在 `.gitignore`。

### 日常更新
改 `src/` 后跑 `node 工具/构建.mjs` 生成 `public/index.html`（先看 `功能树/功能树.md` 找文件），推到 GitHub `main` 即自动部署；`public/_headers` 让页面刷新即用最新版。新增迁移文件放 `migrations/`，再对 `--remote` 执行一次 apply（本次需要 `0002_owner.sql`）。工坊在 `127.0.0.1:8787`、蓝乐园侧在 `localhost:8787`，两个 hostname 即两个源，浏览器回归见 `docs/shots/v2-*.png`。

## 署名与许可

- 预览用的酒馆样例页取自 [SillyTavern](https://github.com/SillyTavern/SillyTavern/tree/1.19.0) 1.19.0，AGPL-3.0，见 `src/预览/样例/酒馆/LICENSE`。
- 酒馆皮肤的底子是 @honest_cc 的「晦明」v42.1（`src/酒馆/底子-晦明/`），作者同意在工坊里使用和二改；仅限非营利分享，禁止商用，二改要保留原作者声明。
- 酒馆皮肤部分融合自 @芝士 的 [tavern-theme-studio](https://github.com/demilich1117/tavern-theme-studio)，MIT，已获授权。
- 酒馆皮肤里能换的图标取自 [Phosphor Icons](https://github.com/phosphor-icons/core) 和 [pixelarticons](https://github.com/halfmage/pixelarticons)，都是 MIT，许可原文见 `工具/图标库-许可.txt`。花枝、胶带、蕾丝这些装饰是工坊自己画的。
