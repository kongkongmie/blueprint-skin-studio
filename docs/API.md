# 皮肤广场 API 约定（前后端唯一依据）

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

## 接口（JSON 错误统一 `{ error: "中文说明" }` + 4xx/5xx）
| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | `{ ok: true }` |
| GET | `/api/skins?sort=new\|hot&q=&tag=&cursor=&limit=24` | 只列 public。`{ items: SkinCard[], next: cursor\|null }`；`SkinCard` = Skin 去掉 intro/images，留 `cover`、`imageCount` |
| GET | `/api/skins/:id` | 详情（public；带有效编辑令牌或管理员令牌时 hidden 也能看） |
| GET | `/api/skins/:id/download` | 返回皮肤 JSON，`Content-Disposition: attachment; filename*=UTF-8''蓝图皮肤-<名> @<作者>.bpskin.json`，`downloads+1` |
| GET | `/api/skins/:id/skin.json` | 同上但不计数、不带 attachment（给工坊 `?skin=<id>` 载入用） |
| POST | `/api/skins` | multipart：`meta`(JSON `{summary,intro,tags,captions:[]}`)、`skin`(文件)、`image0..image7`(文件，按序)。返回 `{ id, editToken, url: "/gallery.html?id=<id>" }` |
| PUT | `/api/skins/:id` | `Authorization: Bearer <editToken 或 ADMIN_TOKEN>`。multipart：`meta`(JSON，同上，另加 `images: [{keep:"<key>"}\|{file:"image3"}]` 决定最终顺序，含 caption)、可选 `skin`、可选 `imageN`。返回新 Skin |
| DELETE | `/api/skins/:id` | 同上鉴权。软删：status=deleted，存储里的文件删掉 |
| GET | `/api/skins/:id/verify` | 同上鉴权。核对编辑钥匙：`{ ok, role: 'owner'\|'admin', id, name, createdAt }`，不对 403 |
| POST | `/api/skins/:id/report` | `{ reason }` ≤ 200 字，记入 reports 表 |
| GET | `/api/admin/skins?status=` | 管理员：全部列表（含 hidden/deleted、举报数） |
| POST | `/api/admin/skins/:id/status` | 管理员：`{ status: 'public'\|'hidden' }` |
| GET | `/f/<key>` | 存储里的文件；`Cache-Control: public, max-age=31536000, immutable` |

- 举报限流：同一 IP 24 小时内最多 12 次，超了 429。
- DELETE 成功返回 `{ ok: true }`；POST 发表成功状态码 201；管理员 status 接口返回更新后的 SkinCard；`/api/admin/skins` 的条目是 SkinCard 另加 `reportCount`、`reports:[{reason,createdAt}]`。
- 校验补充：皮肤名 ≤ 60 字、作者 ≤ 40 字；图片按文件头判断格式（不信 Content-Type）；存储 key 的扩展名 jpeg 记作 `.jpg`；请求体 Content-Length > 28 MB 直接 413。
- 发表限流：同一 IP（加盐 SHA-256）24 小时内最多 6 次 POST、30 次 PUT；超了 429。
- 编辑令牌：32 字节随机 base64url，库里只存 SHA-256。
- 存储 key：`skins/<id>/<随机8位>.json`、`img/<id>/<随机8位>.<ext>`（换图就换 key，所以能 immutable）。
- CORS：GET 放开 `*`；写操作也放开（靠令牌），预检要回。

## 前端约定
- `localStorage['bss-my-skins']` = `[{ id, name, editToken, createdAt }]`，工坊和广场页共用（同源）。
- 「编辑钥匙」= `BSS1.<id>.<editToken>`：发表成功页显示；广场「我的发表」可复制 / 下载备份 / 粘贴导入（导入前走 verify）。
- 工坊 `/?skin=<id>`：拉 `/api/skins/<id>/skin.json` 载入编辑器二改；`/?edit=<id>`：载入并以「更新已发表」模式打开发表弹窗（令牌从 `bss-my-skins` 取）。
- 离线（`file://`）打开的工坊：发表按钮提示去线上 `ONLINE_ORIGIN`（`https://blueprint-skin-studio.lanleyuan.workers.dev`）发表。
