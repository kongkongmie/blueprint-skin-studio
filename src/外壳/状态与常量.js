  'use strict';
  var Core = window.BPSkinCore;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var DRAFT_KEY = 'bp-skin-studio-draft-v1';

  var COLOR_META = [
    ['surface', '卡片主底', 'surface'], ['sheet', '次级内衬', 'sheet'], ['ink', '主墨色（字）', 'ink'], ['accent', '主强调色', 'accent'],
    ['onAccent', '按钮字色', 'onAccent'], ['gold', '印章徽章色', 'gold'], ['highlight', '荧光点缀色', 'highlight'], ['border', '边框色', 'border']
  ];
  var SLOTS = [
    { key: 'panel', label: '主脑面板', kind: 'panel' },
    { key: 'chat', label: '聊天区组件', kind: 'chat' },
    { key: 'all', label: 'iframe 通用', kind: 'iframe' },
    { key: '10', label: '10 TOP', kind: 'iframe' },
    { key: '12', label: '12 远景', kind: 'iframe' },
    { key: '15', label: '15 分支选择器', kind: 'iframe' },
    { key: '15b', label: '15b 悬浮窗', kind: 'iframe' },
    { key: '17', label: '17 小剧场温室', kind: 'iframe' }
  ];
  var SNIPS = {
    panel: [['圆角主按钮', '.fh-btn.primary{border-radius:999px;letter-spacing:.08em}'], ['夜间品牌字发光', '[data-bp-mode="night"] .fh-brand{text-shadow:0 0 12px var(--k-coral)}'], ['署名徽章换印章色', '.fh-custom-skin-author{background:var(--k-gold-soft);color:var(--k-gold);border-color:var(--k-gold)}']],
    chat: [['摘要卡双线框', ':is(.meow-fm-ghost,.custom-meow-fm-ghost){border-style:double;border-width:3px}'], ['强调改成波浪下划线', ':is(.bp-em,.custom-bp-em){background:none;text-decoration:underline wavy var(--k-coral);text-underline-offset:4px}'], ['时间线圆点变菱形', '.btl-dot{border-radius:2px;transform:rotate(45deg)}']],
    iframe: [['标题字距加宽', '.tb-title, .bpx-title{letter-spacing:.08em}'], ['胶囊改直角', '.bpx-pill, .tb-card{border-radius:3px}'], ['夜间卡片描边发光', '[data-bp-mode="night"] .tb{box-shadow:0 0 0 1px var(--k-acc-soft),0 0 24px var(--k-acc-soft)}']]
  };
  var BGS = [
    { key: 'slate', label: '深灰夜航', sw: 'linear-gradient(160deg,#2a2d33,#1d1f24)', bg: 'linear-gradient(160deg,#2a2d33,#1b1d22)', body: '#d8d6cf', em: '#9fb9cc', quote: '#e3a96b', tint: '#1c1e22d9', chat: '#23262bb3', border: '#ffffff1c', input: '#2a2d33' },
    { key: 'parch', label: '暖米羊皮纸', sw: 'linear-gradient(160deg,#efe3cb,#ddcaa4)', bg: 'linear-gradient(160deg,#efe3cb,#e1cfab)', body: '#3a3024', em: '#6e5b45', quote: '#9a5320', tint: '#f3e9d6e0', chat: '#f6eedfb3', border: '#5a462c26', input: '#fbf5e9' },
    { key: 'fog', label: '雾蓝壁纸', sw: 'linear-gradient(160deg,#a9bed2,#5d7489)', bg: 'radial-gradient(circle at 18% 8%,#d3e0ec 0,transparent 46%),radial-gradient(circle at 90% 70%,#7e95ab 0,transparent 50%),linear-gradient(160deg,#9ab0c5,#5a7186)', body: '#f4f7fa', em: '#d9e7f3', quote: '#ffe0a3', tint: '#2f4256c7', chat: '#2a3c4f80', border: '#ffffff30', input: '#3a4f64' },
    { key: 'black', label: '纯黑', sw: '#000', bg: '#000', body: '#d6d6d6', em: '#9a9a9a', quote: '#e6b35c', tint: '#0b0b0be6', chat: '#000000', border: '#ffffff1c', input: '#111' }
  ];

  // kind：skin = 蓝图皮肤，theme = 酒馆皮肤
  var S = {
    kind: 'skin', theme: null, themeView: 'chat', themeTab: 'color', pick: -1, iconSlot: '', shelf: 'deco',
    pack: null, idAuto: true, tab: 'a', palMode: 'both', slot: 'panel', outView: 'slot',
    stage: 'day', scene: '', view: 'panel', size: 'phone', lite: false, bg: 'auto', compiled: null, history: [], editing: false, editTimer: 0
  };

