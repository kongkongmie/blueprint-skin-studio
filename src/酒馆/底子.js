  /* ---------------- 酒馆皮肤的底子：晦明 v42.1（原作者 @honest_cc） ---------------- */
  // 底子原样保留，用户的改动都写在它后面，所以升级底子只要换 底子-晦明/ 里的文件。
  var HM_BASE = Object.keys(HUIMING_CSS).map(function (k) { return HUIMING_CSS[k]; }).join('\n');
  var HM_FIELDS = JSON.parse(HUIMING_FIELDS);

  // 晦明一份样式管日夜两套，变量都写成 --x: var(--hm-light-value, 日) var(--hm-dark-value, 夜)
  var HM_VARS = {};
  HM_BASE.replace(/(--[\w-]+): var\(--hm-light-value, ((?:[^()]|\([^()]*\))*)\) var\(--hm-dark-value, ((?:[^()]|\([^()]*\))*)\)( !important)?;/g, function (_, name, day, night, bang) {
    if (!HM_VARS[name]) HM_VARS[name] = { day: day, night: night, bang: bang || '' };
  });

  // 一个颜色带动一组变量：组里其余颜色保持和它原来的深浅、冷暖差距，改一个底色不用再挨个配
  var THEME_COLORS = [
    { key: 'canvas', label: '聊天底色', vars: ['--hm-canvas', '--hm-canvas-button-bg', '--hm-special-bg', '--hm-quote-bg'] },
    { key: 'surface', label: '面板和顶栏', vars: ['--hm-surface', '--hm-toolbar-bg', '--hm-button-bg', '--hm-card-button-bg', '--hm-card-bg', '--hm-subtle-bg', '--hm-input-bg', '--hm-card-input-bg',
      '--hm-chip-bg', '--hm-neutral-selection-bg', '--hm-selection-bg', '--hm-neutral-hover-bg', '--hm-ui-hover-bg', '--hm-reading-overlay-bg'] },
    { key: 'text', label: '界面文字', vars: ['--hm-ui-text', '--hm-ui-muted', '--hm-ui-button-text', '--hm-control-muted', '--hm-ui-icon-active',
      '--hm-ui-track', '--hm-card-track', '--hm-scrollbar-color', '--hm-entry-toggle-off', '--hm-card-toggle-off', '--SmartThemeUnderlineColor'] },
    { key: 'icon', label: '图标', vars: ['--hm-ui-icon', '--hm-toolbar-icon'] },
    { key: 'reading', label: '正文', vars: ['--hm-reading-color', '--hm-text-selection-color', '--hm-reasoning-text', '--hm-reading-muted', '--reasoning-body-color', '--hm-code-body', '--hm-code-muted', '--hm-selected-body'] },
    { key: 'dialogue', label: '对话', vars: ['--hm-dialogue', '--hm-selected-dialogue', '--hm-code-dialogue'] },
    { key: 'italic', label: '斜体', vars: ['--hm-reading-italic', '--hm-selected-italic'] },
    { key: 'accent', label: '强调色', same: true, vars: ['--hm-ui-accent', '--SmartThemeQuoteColor', '--hm-entry-toggle-on', '--hm-quote-rule'] },
    { key: 'line', label: '边线', same: true, vars: ['--hm-ui-border', '--hm-control-border', '--hm-reading-structure-border', '--hm-reading-control-border'] },
    { key: 'botBubble', label: '角色气泡', bubble: true, day: '#f8f7f6', night: '#262524' },
    { key: 'userBubble', label: '我的气泡', bubble: true, day: '#e3e1df', night: '#33312f' }
  ];
  THEME_COLORS.forEach(function (c) {
    if (c.vars) { c.day = readColor(HM_VARS[c.vars[0]].day).hex; c.night = readColor(HM_VARS[c.vars[0]].night).hex; }
  });

  // '#rrggbb' 或 'rgba(...)' → { hex, a }；引用别的变量的返回 null，它会自己跟着走
  function readColor(text) {
    if (/^#[0-9a-f]{6}$/i.test(text)) return { hex: text.toLowerCase(), a: 1 };
    var m = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(text);
    return m && { hex: '#' + [m[1], m[2], m[3]].map(function (n) { return ('0' + Number(n).toString(16)).slice(-2); }).join(''), a: m[4] === undefined ? 1 : Number(m[4]) };
  }
  function hexRgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); }); }
  function rgbaText(hex, a) { return 'rgba(' + hexRgb(hex).concat(a).join(', ') + ')'; }

  // OKLab：在人眼觉得均匀的颜色空间里算差距
  function toLab(hex) {
    var c = hexRgb(hex).map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    var l = Math.cbrt(0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2]);
    var m = Math.cbrt(0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2]);
    var s = Math.cbrt(0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2]);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function fromLab(lab) {
    var l = Math.pow(lab[0] + 0.3963377774 * lab[1] + 0.2158037573 * lab[2], 3);
    var m = Math.pow(lab[0] - 0.1055613458 * lab[1] - 0.0638541728 * lab[2], 3);
    var s = Math.pow(lab[0] - 0.0894841775 * lab[1] - 1.291485548 * lab[2], 3);
    return '#' + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(function (v) {
      v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
      return ('0' + Math.round(clampN(v || 0, 0, 1) * 255).toString(16)).slice(-2);
    }).join('');
  }
  function shiftColor(color, from, to) {
    var a = toLab(from), b = toLab(to);
    return fromLab(toLab(color).map(function (v, i) { return v + b[i] - a[i]; }));
  }
