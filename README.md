# 蓝图皮肤工坊（Blueprint Skin Studio）

当前同步版本：**V1.6.4**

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
本仓库通过 Cloudflare Workers Static Assets（`wrangler.jsonc` + `public/index.html`）自动部署，并配合 `public/_headers` 控制刷新即用最新版，同时保留日后扩展后端能力。
