# 管理员操作（curl）

**网页版**：打开 `https://home.lanleyuan.workers.dev/skins/admin`：用站主 Discord 账号登录后直接可用（没登录也可输入管理员口令），即可隐藏 / 恢复 / 删除 / 看举报 / 下载皮肤包（口令只存在当前标签页）。下面是命令行方式。

先设变量（`ADMIN_TOKEN` 就是 `npx wrangler secret put ADMIN_TOKEN` 时填的值）：

```bash
B=https://home.lanleyuan.workers.dev/skins
T=你的ADMIN_TOKEN
```

- 看全部皮肤（含 hidden / deleted，带举报数和举报理由；可加 `?status=public|hidden|deleted`）：
  `curl -s -H "Authorization: Bearer $T" "$B/api/admin/skins" | jq '.items[] | {id,name,author,status,reportCount,reports}'`
- 只看被举报的：
  `curl -s -H "Authorization: Bearer $T" "$B/api/admin/skins" | jq '.items[] | select(.reportCount>0)'`
- 隐藏（广场列表和详情都看不到，作者自己带令牌仍可见）：
  `curl -s -X POST -H "Authorization: Bearer $T" -H "Content-Type: application/json" -d '{"status":"hidden"}' "$B/api/admin/skins/<id>/status"`
- 恢复：把上面的 `hidden` 换成 `public`。
- 彻底下架（软删，存储文件一并删除，不可恢复）：
  `curl -s -X DELETE -H "Authorization: Bearer $T" "$B/api/skins/<id>"`

管理员令牌同样可以当编辑令牌用（PUT / DELETE）。
