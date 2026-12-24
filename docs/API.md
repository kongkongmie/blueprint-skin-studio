# 皮肤广场 API 约定（前后端唯一依据）

> **2026-12-09 起挂在蓝乐园 `/skins` 下**：下文所有路径都要加 `/skins` 前缀（`/api/x` → `/skins/api/x`，`/f/x` → `/skins/f/x`），返回的 url 也带前缀；登录身份、`/api/me`、`/api/my`、`publisher`、发表必须登录、鉴权顺序等变化见 `接入蓝乐园.md`。下面表格里的写法保留原样，以免和那份文档重复；与它冲突时以它为准。
> **编辑钥匙整套取消**：不再有 editToken / verify / `bss-my-skins`。PUT/DELETE 只认登录用户 id == `owner_id`（owner_id 为空的旧皮肤只有 admin 能改）；站主登录（owner:true）或 `ADMIN_TOKEN`（Bearer，只认这一种）能管全部。POST 返回 `{ id, url: "/skins?id=<id>" }`，`url` 是 `/skins?id=<id>`。DELETE 会清空 owner_name / owner_username / owner_avatar（owner_id 保留）。`/skins/api/*`、`/skins/f/*` 响应带 `Cross-Origin-Resource-Policy: cross-origin`。`edit_hash` 列保留但写空串。

部署：Cloudflare Workers（`wrangler.jsonc`），静态页仍在 `public/`；`/api/*` 和 `/f/*` 由 Worker 处理。
存储：D1（绑定名 `DB`）存元数据；KV（绑定名 `FILES`，免费档不用绑卡）存皮肤 JSON 和图片；代码里经 `store(env)` 包成 R2 式接口，以后可换回 R2。管理员口令：secret `ADMIN_TOKEN`；IP 哈希盐：secret `IP_SALT`（缺省时用固定串，仅本地开发）。

## 数据
皮肤条目 `Skin`：
```
{ id, name, author, summary, intro, tags: string[], cover: url|null,
  images: [{ key, url, w, h, caption }], skinUrl, skinBytes, skinVersion,
  downloads, status: 'public'|'hidden'|'deleted', createdAt, updatedAt }   // 时间是毫秒时间戳
```
- `id`：10 位小写 base32 随机串。
- `name`、`author`、`skinVersion` 一律取自皮肤包本身（`pack.name` / `pack.author` 去掉开头 @ / `pack.version`），前端不能另填，保证广场署名 = 主脑里显示的署名。
- `summary` ≤ 80 字（缺省取 `pack.description`）；`intro` ≤ 2000 字纯文本（展示时保留换行，不解析 HTML）；`tags` ≤ 6 个、每个 ≤ 12 字。
- 图片 1–8 张，`image/webp|png|jpeg`，单张 ≤ 5 MB，合计 ≤ 20 MB；`caption` ≤ 40 字。第一张是封面。
- 皮肤 JSON ≤ 256 KB，须 `kind === 'blueprint-skin'` 且 `name`、`author` 非空。

## 三种皮肤：蓝图 / 酒馆 / 双配套（2026-12-24）
一条皮肤里可以有最多三份文件，存在 `skin_extra` 表（`skin` 仍在 `skins.skin_key`；没有对应行就是老的纯蓝图皮肤，不用迁移）：
| 份 | 上传字段 | 限制 |
|---|---|---|
| `skin` 蓝图皮肤 | `skin` | ≤ 256 KB，`kind: blueprint-skin` |
| `theme` 酒馆主题 | `theme` | ≤ 4 MB，酒馆导出的 UI 主题，要有 `name`、`main_text_color`、`custom_css` |
| `script` 配套脚本 | `script` | ≤ 4 MB，酒馆助手导出的脚本；**只收站主 / ADMIN_TOKEN**，别人 403 |

- `Skin` 和 `SkinCard` 多了：`kind`（`blueprint` 只有蓝图；`tavern` 只有酒馆；`duo` 两边都有，脚本算酒馆那边）、`parts: [{ part, name, bytes }]`、`themeUrl`、`coverPart`、`cover2`（双配套时另一边的第一张图）。只有酒馆时 `skinUrl` 为 null。
- 图片多了 `part: 'blueprint' | 'tavern' | ''`。POST 用 `meta.imageParts: []`（按序），PUT 写在 `meta.images[].part`，不写就保持原样。
- 有蓝图时名字、署名取自蓝图皮肤包；只有酒馆时名字取自主题，署名用 `meta.author`（必填）。
- PUT 的 `meta.parts: ['skin','theme']` 表示改完要有哪几份：没传文件的沿用旧的，没列出的删掉。不写 `parts` 就只替换传上来的。
- `GET /api/skins?kind=blueprint|tavern|duo`：前两种都包含双配套。
- `GET /api/skins/:id/download?part=skin|theme|script`：不写 `part` 依次取蓝图、脚本、主题。带 `&again` 不计下载数（同一套接着下另一份）。
- `GET /api/skins/:id/theme.json`：不计数，给工坊载入用。

## 接口（JSON 错误统一 `{ error: "中文说明" }` + 4xx/5xx）
| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | `{ ok: true }` |
| GET | `/api/skins?sort=new\|hot&q=&tag=&cursor=&limit=24` | 只列 public。`{ items: SkinCard[], next: cursor\|null }`；`SkinCard` = Skin 去掉 intro/images，留 `cover`、`imageCount` |
| GET | `/api/skins/:id` | 详情（public；发表者登录、站主或 ADMIN_TOKEN 时 hidden 也能看） |
| GET | `/api/skins/:id/download` | 返回皮肤 JSON，`Content-Disposition: attachment; filename*=UTF-8''蓝图皮肤-<名> @<作者>.bpskin.json`，`downloads+1` |
| GET | `/api/skins/:id/skin.json` | 同上但不计数、不带 attachment（给工坊 `?skin=<id>` 载入用） |
| POST | `/api/skins` | multipart：`meta`(JSON `{summary,intro,tags,captions:[]}`)、`skin`(文件)、`image0..image7`(文件，按序)。返回 `{ id, url: "/skins?id=<id>" }` |
| PUT | `/api/skins/:id` | 发表者登录 / 站主登录 / `Authorization: Bearer <ADMIN_TOKEN>`。multipart：`meta`(JSON，同上，另加 `images: [{keep:"<key>"}\|{file:"image3"}]` 决定最终顺序，含 caption)、可选 `skin`、可选 `imageN`。返回新 Skin |
| DELETE | `/api/skins/:id` | 同上鉴权。软删：status=deleted，存储里的文件删掉 |
| POST | `/api/skins/:id/report` | `{ reason }` ≤ 200 字，记入 reports 表 |
| GET | `/api/admin/skins?status=` | 管理员：全部列表（含 hidden/deleted、举报数） |
| POST | `/api/admin/skins/:id/status` | 管理员：`{ status: 'public'\|'hidden' }` |
| GET | `/f/<key>` | 存储里的文件；`Cache-Control: public, max-age=31536000, immutable` |

- 举报限流：同一 IP 24 小时内最多 12 次，超了 429。
- DELETE 成功返回 `{ ok: true }`；POST 发表成功状态码 201；管理员 status 接口返回更新后的 SkinCard；`/api/admin/skins` 的条目是 SkinCard 另加 `reportCount`、`reports:[{reason,createdAt}]`。
- 校验补充：皮肤名 ≤ 60 字、作者 ≤ 40 字；图片按文件头判断格式（不信 Content-Type）；存储 key 的扩展名 jpeg 记作 `.jpg`；请求体 Content-Length > 28 MB 直接 413。
- 发表限流：同一 IP（加盐 SHA-256）24 小时内最多 6 次 POST、30 次 PUT；超了 429。
- 存储 key：`skins/<id>/<随机8位>.json`、`img/<id>/<随机8位>.<ext>`（换图就换 key，所以能 immutable）。
- CORS：GET 放开 `*`；写操作也放开（靠登录身份头 / ADMIN_TOKEN），预检要回。

## 前端约定
- 工坊在自己的域名根路径（`STUDIO_ORIGIN`），`?skin=<id>`：跨源 GET `HOME_ORIGIN/skins/api/skins/<id>/skin.json` 载入二改；`?edit=<id>`：点「连接账号并载入」打开 `/skins/bridge` 小窗，经 postMessage 取详情（`bss-detail`，带 `mine`），再以「更新已发表」模式打开发表弹窗。发表 / 更新全部经 bridge（`bss-publish` / `bss-result`），工坊不直接请求同源接口。
- 工坊的 `HOME_ORIGIN`：线上固定 `https://home.lanleyuan.workers.dev`；工坊开在 `127.0.0.1:<端口>` 时取 `http://localhost:<同端口>`（本地测试）；`file://` 离线打开时发表按钮提示去 `https://home.lanleyuan.workers.dev/skins/studio`。
