  /* ---------------- 使用说明与 AI 提示词 ---------------- */
  var GUIDE_SEEN_KEY = 'bp-skin-studio-guide-seen-v1';

  var SKIN_PITFALLS_MD = [
    '# 蓝图皮肤制作避坑提示（纯技术红线 · 不限制创意）',
    '以下仅列蓝图工坊解析器与酒馆真实 DOM 的硬性暗坑；配色、排版、风格、动效与材质构思请完全自由发挥。',
    '## 1. 工坊 CSS 清洗器（`sanitizeAndScopeCss`）红线',
    '- **禁止组合器**：选择器中不可用 `+`、`~`、`|`（即使在 `:is()` 内也会拦截整条）。',
    '- **`:is()` 两条语法禁区**：',
    '  1. 不可把伪元素 `::before` / `::after` 写进 `:is()` 内（应把 `::before` 放在 `:is()` 之后）；',
    '  2. **同一复合选择器中不可紧挨着连写两个 `:is()`**（如 `:is(.a,.b):is(*,#x)`），工坊括号切片器会误判并报错「已拦截无效 CSS：括号不平衡」；需用逗号拆写或加空格隔开。',
    '- **`chatCss` 顶层校验与未闭合剧场边界**：`chatCss` 规则必须以蓝图组件类名开头；不可写未映射的类名，也不可写以 `:is(...)` 开头直接接 `[open]` 等属性后缀的顶层选择器，否则报「越界选择器」。聊天区未闭合小剧场外层是无 class 的 `details`，`chatCss` 禁用 `details` 词元，仅样式化内部 `.bpx-th-t` / `.bpx-th-m` 即可。',
    '- **选择器与变量名**：最大嵌套深度 `<= 5`；`@media` / `@supports` 同规；禁用 `html`、`body` 词元与 `position:fixed`。`tokens[mode].highlight` 在 `5c1a` 中编译为 `--k-coral` / `--k-pink`，**不存在 `--k-highlight` 变量**；引用未定义变量会让 `border-color` 等回退成 `currentColor`（夜间变刺眼白边）。',
    '- **内联 SVG 与字数**：`data:image/svg+xml` 长度不可超 `4096` 字符；切勿触发 `$2+` 或反引号 `` ``` `` 截断陷阱。',
    '## 2. 双类名、三档优先级与面板栅格同权',
    '- **正文双类名**：主脑正则 11/24 等会将聊天正文 class 加上 `custom-` 前缀，因此 `chatCss` 自定义类名**必须逗号双写 `.foo,.custom-foo`**。',
    '- **压过宿主的权重档位**（推荐叠写无副作用 ID 如 `:is(*,#k#k#k)`）：',
    '  - **主脑面板 `panelCss`**：宿主含 `#fruit-heart-v6[data-skin=bpclear] ... :is(*,#_cs#_cs)`，DIY 规则至少需要 **3 ID**；',
    '  - **聊天区 `chatCss`**：宿主 `REAL_HOST_CSS` 含 **5 ID**，重要规则需 **5 ID**；',
    '  - **iframe 卡片（10/12/15/17）**：卡片模板（REAL_FRAMES）对 `.clickable-text`、`.bv-go`、`.tb-voice`、`.quote-block`、`.hl-block` 生成 **5 ID** 规则，覆写子元素**必须写 `#卡片ID:is(*,#k#k#k#k#k) .目标类`（6 ID）**。',
    '- **面板核心卡与分段条陷阱**：首页 `.fh-core-m` 实为 `.fh-core-n` 子节点（`<strong>..</strong><small>..</small><span class="fh-core-m">..</span>`），需允许 `.fh-core-n` 换行并给 `.fh-core-m` 设 `flex: 0 0 100%` 防挤到数字旁。若把 `.fh-seg` 提权为 `inline-flex`，必须用**同等 3+ ID** 为 `.fh-sum-seg`、`.fh-inject-cats`、`.fh-inject-head .fh-seg`、`.fh-uiskin .fh-seg`、`.fh-set-blk .fh-seg`、`.fh-qrow>.fh-seg` 写回 `display: grid`（并清 `.fh-inject-cats button` 边框）。`.fh-perf-cell`（楼层减负）宿主仅在 `@media (min-width:640px)` 跨整行，窄屏需补 `grid-column: 1 / -1` 防压中线。',
    '## 3. 真实 DOM 暗坑（LOG / 角标 / 折叠态 / 远景 / 段评）',
    '- **11 LOG 双壳与日期**：真实 DOM 为 `.meow-fm-ghost` 包着 `.bpx-log` 且尾部带 `.bpx-log-cat`；不清 `.meow-fm-ghost` 会双框套娃，不清 `.bpx-log-cat` 会露爪。窄屏（390px）须让 `.bpx-log-time` `grid-column: 1 / -1`，并给 `.bpx-log-scene-h` 配 `min-width: 0; overflow-wrap: anywhere`。',
    '- **全卡片角标与折叠图标**：`10/12/15/0e31` `.bpx-pill`、`11 .bpx-log-sum::before`、`7b20 .bpa-round-head::before` 默认带 `border-radius: 999px` 与 `box-shadow: inset 0 1px 0 #ffffffb3!important`，改无框微标须全部清零 `border: 0; border-radius: 0; box-shadow: none; text-shadow: none; height: auto`；`12` 远景 `.bv-fold-i::before` 在 `polishCss` 里有默认三角箭头，改用 `::after` 图标时须显式隐藏 `::before` 防叠字；`10` 静态卡 `#tb` 默认展开且仅折叠时挂 `.bpx-folded`（初始无 `aria-expanded="true"`），图标应默认 `−`、`.bpx-folded` 切 `+`。',
    '- **12 远景、24 段评与防串色**：`12 .bv-veil` 不可再放 `url(...)` 叠图，并需实测 `#bv-go` 按钮对比度；`.hc-layer` / `.hc-bubble` 复用 `--hc-*` 独立变量；绝不污染酒馆原生 `#top-bar`、`p.native`、`.mes_reasoning_details` 与 `#send_form`。',
    '## 4. 素材防拉伸、体积与实机三关',
    '- **禁止双定值拉伸位图**：`background-size` 严禁同时给固定宽高，必须一侧为 `auto` 或用 `contain` / `cover`；内联 SVG 禁用 `preserveAspectRatio="none"`。',
    '- **外链与体积**：外链用免鉴权 HTTPS 并锁 commit SHA；`.bpskin.json` 紧凑体积控制在 **`< 60 KB`（59.5 KB 内安全）**，长 `var(--k-*)` 可在卡片根重映射短局部别名（忌双 `:is()`）。',
    '- **验收必测**：进 `蓝图皮肤工坊.html` 实机编译 **0 警告**；并在 **深底酒馆日间**、**夜间** 与 **390px 窄屏** 实查全图。'
  ].join('\n');

