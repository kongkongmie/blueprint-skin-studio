  /* ---------------- 酒馆皮肤的左栏：起点、表单、草稿 ---------------- */
  var THEME_DRAFT_KEY = 'bp-studio-theme-draft-v1';
  var decoSticker = function (name, host, ax, ay, x, y, w, more) { return Object.assign({ src: { type: 'deco', name: name }, host: host, back: false, ax: ax, ay: ay, x: x, y: y, w: w, rot: 0, flip: false, flipY: false, alpha: 100 }, more); };
  // 起点是一整套：颜色、形状、布局、图标、装饰都换，名字、壁纸、字体留着
  var THEME_STARTERS = [
    { key: 'plain', label: '晦明', note: '原样，黑白灰', colors: { day: {}, night: {} } },
    { key: 'mist', label: '雾港', note: '灰蓝书页，月相', avatar: 'round', layout: { mes: 'book', top: 'pill', send: 'float' }, icons: { style: 'thin' }, stickers: [decoSticker('moons', 'user', 'center', 'bottom', 0, -8, 120), decoSticker('stars', 'send', 'right', 'top', 16, -26, 38)], colors: {
      day: { canvas: '#e6ebf0', surface: '#edf1f5', text: '#25303c', reading: '#36424f', dialogue: '#23618f', italic: '#5d6f85', accent: '#4d7396', line: '#4a6480', icon: '#4d6780' },
      night: { canvas: '#151a20', surface: '#1d242c', text: '#dfe7ef', reading: '#bfc9d4', dialogue: '#9cc6e6', italic: '#93a5b8', accent: '#8fb4d3', line: '#a9c4de', icon: '#a3bdd4' } } },
    { key: 'rouge', label: '胭脂', note: '暖粉聊天，蕾丝', avatar: 'round', radius: 160, layout: { mes: 'chat', send: 'pill', sendFill: true }, icons: { style: 'duotone' }, stickers: [decoSticker('lace', 'top', 'center', 'bottom', 0, -15, 20), decoSticker('branch', 'chat', 'right', 'bottom', 4, 2, 190, { flip: true, alpha: 75 })], frames: { bot: { src: { type: 'deco', name: 'petals' }, size: 132 }, user: null }, colors: {
      day: { canvas: '#f3e7e4', surface: '#f8efec', text: '#40292b', reading: '#4c3a39', dialogue: '#a33f55', italic: '#7d6a58', accent: '#b0576b', line: '#8a4a52', icon: '#a1596a', botBubble: '#fdf8f6', userBubble: '#f2d9d8' },
      night: { canvas: '#1c1617', surface: '#272021', text: '#f0e2e0', reading: '#d6c6c3', dialogue: '#f0a5b0', italic: '#c2ae98', accent: '#e39aa8', line: '#e8b8bd', icon: '#dba3ad', botBubble: '#282021', userBubble: '#3c2a2e' } } },
    { key: 'moss', label: '苔原', note: '灰绿信纸，竖栏', bubble: 'card', avatar: 'soft', layout: { top: 'side', name: 'under' }, icons: { style: 'regular' }, stickers: [decoSticker('corner', 'bot', 'right', 'bottom', 6, 6, 54, { flip: true, flipY: true, alpha: 70 }), decoSticker('tape2', 'bot', 'center', 'top', 0, -12, 92)], textures: { bot: { name: 'grid', strength: 10, scale: 100 } }, colors: {
      day: { canvas: '#e7ebdf', surface: '#eff2e8', text: '#2b3327', reading: '#3b4236', dialogue: '#4a6b2a', italic: '#7a6a4a', accent: '#64804c', line: '#5d6f4c', icon: '#5b7345', botBubble: '#f8faf3', userBubble: '#dbe4cc' },
      night: { canvas: '#151915', surface: '#1e241e', text: '#e2e8dc', reading: '#c4ccbd', dialogue: '#b3d08e', italic: '#c4b68f', accent: '#a5c38a', line: '#bcd0a8', icon: '#a9c191', botBubble: '#1f251f', userBubble: '#2c3829' } } }
  ];
  var THEME_FIELDS = [['main_text_color', '主要文字'], ['italics_text_color', '斜体'], ['underline_text_color', '下划线'], ['quote_text_color', '引用和对话'], ['blur_tint_color', '面板底色'], ['chat_tint_color', '聊天底色'],
    ['user_mes_blur_tint_color', '我的楼层'], ['bot_mes_blur_tint_color', '角色楼层'], ['border_color', '边线'], ['shadow_color', '阴影']];

  function getAt(o, path) { return path.split('.').reduce(function (x, k) { return x[k]; }, o); }
  function setAt(o, path, v) { var ks = path.split('.'), last = ks.pop(); ks.reduce(function (x, k) { return x[k]; }, o)[last] = v; }

  function loadTheme(t) { snapshot(); S.theme = t; S.pick = -1; S.slot = ''; fillThemeForm(); updateTheme(); }
  function updateTheme() {
    applyAllStages();
    syncThemeForm();
    clearTimeout(updateTheme.t);
    updateTheme.t = setTimeout(function () {
      try { saveThemeImages(); localStorage.setItem(THEME_DRAFT_KEY, JSON.stringify(S.theme)); }
      catch (e) { if (!S.themeDraftWarned) { toast('浏览器存不下草稿了（多半是图太大），离开前记得导出', 'err'); S.themeDraftWarned = true; } }
    }, 300);
  }
  function bootTheme() {
    S.theme = newTheme();
    try {
      var saved = JSON.parse(localStorage.getItem(THEME_DRAFT_KEY) || 'null');
      if (saved && saved.colors) { S.theme = Object.assign(newTheme(), saved); loadThemeImages(); }
      if (!IS_FILE && localStorage.getItem(KIND_KEY) === 'theme') S.kind = 'theme';
    } catch (_) {}
    var fonts = THEME_FONTS.map(function (f) { return '<option value="' + esc(f[0]) + '">' + f[1] + '</option>'; }).join('');
    $('#t-uifont').innerHTML = $('#t-readfont').innerHTML = fonts;
    $('#theme-starters').innerHTML = THEME_STARTERS.map(function (s) {
      var c = function (mode, key) { return '<span style="background:' + themeColor(s, mode, key) + '"></span>'; };
      return '<button class="st-card" data-tstart="' + s.key + '" title="换成「' + s.label + '」整套，名字、壁纸、字体不动。撤销可以找回"><span class="st-sw">' + c('day', 'canvas') + c('day', 'accent') + c('day', 'dialogue') + c('night', 'canvas') + c('night', 'accent') + '</span><b>' + s.label + '</b><i>' + s.note + '</i></button>';
    }).join('');
    $('#theme-pal').innerHTML = '<span class="ph">颜色</span><span class="ph">☀️ 日间</span><span class="ph">🌙 夜间</span><span></span>' + THEME_COLORS.map(function (c) {
      var cell = function (mode) { return '<span class="cc"' + (c.bubble ? ' data-bubble' : '') + '><input type="color" data-tc="' + mode + '.' + c.key + '" aria-label="' + c.label + (mode === 'day' ? '日间' : '夜间') + '"><input class="in" data-th="' + mode + '.' + c.key + '" maxlength="7" spellcheck="false"></span>'; };
      return '<span' + (c.bubble ? ' data-bubble' : '') + '>' + c.label + '</span>' + cell('day') + cell('night') + '<button class="back" data-tback="' + c.key + '" title="回到原来的颜色">↺</button>';
    }).join('');
    $('#theme-walls').innerHTML = [['day', '☀️ 日间'], ['night', '🌙 夜间']].map(function (m) {
      return '<div class="wall"><span>' + m[1] + '</span><button class="pic" data-wpick="' + m[0] + '">选一张图</button><input class="in" data-wurl="' + m[0] + '" placeholder="或贴 https 链接" inputmode="url"><div class="acts"><button class="btn sm" data-wdel="' + m[0] + '">去掉</button></div></div>';
    }).join('');
    $('#theme-fields').innerHTML = THEME_FIELDS.map(function (f) { return '<label>' + f[1] + '<input type="color" data-tf="' + f[0] + '"></label>'; }).join('');
    bootLayoutTab();
    syncThemeForm(); fillThemeForm(); markKind();
  }

  // 文字框只在换主题、撤销时重填，打字时不动它
  function fillThemeForm() {
    var t = S.theme;
    drawLayoutTab(); drawIconTab(); drawDecorTab();   // 先换掉上一个主题留下的控件
    $('#theme-left').dataset.base = t.base;
    $('#t-name').value = t.name; $('#t-author').value = String(t.author || '').replace(/^@+/, ''); $('#t-css').value = t.css;
    $$('#t-name,#t-author').forEach(function (el) { el.classList.remove('bad'); });
    $$('#theme-left [data-t]').forEach(function (el) { var v = getAt(t, el.dataset.t); if (el.type === 'checkbox') el.checked = !!v; else el.value = v || el.dataset.zero || (v === undefined ? '' : v); });
    $$('#theme-pal [data-th]').forEach(function (el) { var p = el.dataset.th.split('.'); el.value = themeColor(t, p[0], p[1]); el.classList.remove('bad'); });
    $$('#theme-walls [data-wurl]').forEach(function (el) { var u = t.wall[el.dataset.wurl]; el.value = /^data:/.test(u) ? '' : u; el.placeholder = /^data:/.test(u) ? '用的是本地图' : '或贴 https 链接'; });
    if (t.base === 'import') $$('#theme-fields [data-tf]').forEach(function (el) { var c = readCssColor(t.fields[el.dataset.tf]); el.value = c.hex; });
    $('#theme-css-title').textContent = t.base === 'import' ? '主题的 CSS' : '自己写 CSS';
  }
  function syncThemeForm() {
    var t = S.theme;
    drawLayoutTab(); drawIconTab(); drawDecorTab();
    $$('#theme-left [data-tseg]').forEach(function (seg) { $$('button', seg).forEach(function (b) { b.classList.toggle('on', b.dataset.v === String(getAt(t, seg.dataset.tseg))); }); });
    $$('#theme-left input[type=range]').forEach(function (el) { if (el !== document.activeElement) el.value = getAt(t, el.dataset.t) || el.dataset.zero || getAt(t, el.dataset.t);
      el.nextElementSibling.textContent = !getAt(t, el.dataset.t) && el.dataset.zero ? '默认' : el.value + (el.dataset.unit || ''); });
    $$('#theme-pal [data-tc]').forEach(function (el) { var p = el.dataset.tc.split('.'); el.value = themeColor(t, p[0], p[1]); });
    $$('#theme-pal [data-tback]').forEach(function (b) { b.classList.toggle('on', !!(t.colors.day[b.dataset.tback] || t.colors.night[b.dataset.tback])); });
    $$('#theme-pal [data-bubble]').forEach(function (el) { el.style.opacity = t.bubble === 'card' || t.layout.mes === 'chat' ? '' : .45; });
    $$('#theme-walls .pic').forEach(function (b) { var u = t.wall[b.dataset.wpick]; b.style.backgroundImage = u ? 'url("' + u + '")' : ''; b.classList.toggle('on', !!u); });
    var steps = t.lineage.concat(t.parent ? [t.parent] : []).map(function (x) { return '「<b>' + esc(x.name) + '</b>」' + esc(handle(x.author)); });
    if (t.base === 'huiming') steps.unshift('「<b>晦明</b>」' + HM_AUTHOR);
    $('#theme-from').innerHTML = '在 ' + steps.join(' → ') + ' 上改。导出时会自动写进 CSS 开头，原作者的声明也会一直留着。';
    var bad = t.base === 'huiming' ? themeContrast(t) : [];
    $('#theme-contrast').innerHTML = bad.map(function (x) { return '<div class="note warn">' + x + '</div>'; }).join('');
    if (S.kind === 'theme') syncThemeStage();
  }
  // 只有一套颜色的主题，不用分日夜看
  function syncThemeStage() {
    var one = S.theme.base === 'import' ? S.theme.css.indexOf('data-hm-scheme') < 0 : S.theme.look !== 'auto';
    $('#stage-seg').hidden = one;
    if (one && S.stage === 'both') setStageMode('day');
  }

  // 聊天底色盖满时看不见壁纸，第一次放壁纸先让它透一点
  function letWallShow() {
    var t = S.theme;
    if (t.wall.day || t.wall.night || t.chatAlpha < 100) return;
    t.chatAlpha = 75; $('[data-t=chatAlpha]').value = 75;
  }
  // 酒馆的颜色字段可能是任何 CSS 写法，借浏览器认一遍
  function readCssColor(text) {
    var ctx = document.createElement('canvas').getContext('2d');
    ctx.fillStyle = '#000000'; ctx.fillStyle = text || '#000000';
    var v = ctx.fillStyle;
    return /^#/.test(v) ? { hex: v, a: 1 } : readColor(v) || { hex: '#000000', a: 1 };
  }

  function setThemeTab(tab) {
    S.themeTab = tab;
    $$('#theme-tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.ttab === tab); });
    $$('#theme-scroll [data-tpane]').forEach(function (p) { p.classList.toggle('on', p.dataset.tpane === tab); });
    [STAGES.day, STAGES.night].forEach(function (st) {
      if (!st.ready || S.kind !== 'theme') return;
      st.fr.contentDocument.documentElement.dataset.tab = tab; placePick(st);
    });
  }

  function bindTheme() {
    var left = $('#theme-left'), t = function () { return S.theme; };
    var edit = function (path, v) { markEdit(); setAt(t(), path, v); updateTheme(); };
    $('#theme-view-seg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setThemeView(b.dataset.tview); });
    $('#t-undo').addEventListener('click', undo);
    $('#t-export').addEventListener('click', exportTheme);
    $('#t-import').addEventListener('click', function () { $('#t-file').click(); });
    $('#t-file').addEventListener('change', function (e) { var f = e.target.files[0]; e.target.value = ''; if (f) f.text().then(importTheme); });
    $('#t-reset').addEventListener('click', function () { loadTheme(Object.assign(newTheme(), { author: t().author })); toast('已回到晦明原样，点撤销可找回'); });
    left.addEventListener('input', function (e) {
      var el = e.target, d = el.dataset;
      if (el.id === 't-name' || el.id === 't-author' || el.id === 't-css') { el.classList.remove('bad'); edit(el.id.slice(2), el.value); }
      else if (d.t) {
        if (d.t === 'fontUrl') { var ok = !el.value || /^https:\/\/[^\s"'()\\]+$/.test(el.value); el.classList.toggle('bad', !ok); if (!ok) return; }
        edit(d.t, el.type === 'range' ? Number(el.value) : el.type === 'checkbox' ? el.checked : el.value);
      } else if (d.tc) { edit('colors.' + d.tc, el.value); $('[data-th="' + d.tc + '"]').value = el.value; }
      else if (d.th) { var hex = Core.cleanHex(el.value); el.classList.toggle('bad', !hex); if (hex) edit('colors.' + d.th, hex); }
      else if (d.wurl) { var good = !el.value || /^https:\/\/[^\s"'()\\]+$/.test(el.value); el.classList.toggle('bad', !good); if (!good) return; if (el.value) { markEdit(); letWallShow(); } edit('wall.' + d.wurl, el.value); }
      else if (d.tf) edit('fields.' + d.tf, rgbaText(el.value, readCssColor(t().fields[d.tf]).a));
    });
    left.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var d = b.dataset, seg = b.closest('[data-tseg]');
      if (seg) { snapshot(); setAt(t(), seg.dataset.tseg, d.v === 'true' || (d.v === 'false' ? false : d.v)); updateTheme(); }
      else if (d.ttab) setThemeTab(d.ttab);
      else if (d.tstart) {
        var s = THEME_STARTERS.filter(function (x) { return x.key === d.tstart; })[0], old = t().base === 'import' ? newTheme() : t();
var fresh = newTheme(), look = clone(s);
        ['name', 'author', 'lineage', 'parent', 'notices', 'look', 'wall', 'chatAlpha', 'uiFont', 'readFont', 'fontUrl', 'readSize', 'lineHeight', 'width', 'css'].forEach(function (k) { if (old[k] !== undefined) fresh[k] = old[k]; });
        ['colors', 'bubble', 'avatar', 'radius', 'stickers', 'textures'].forEach(function (k) { if (look[k]) fresh[k] = look[k]; });
        ['layout', 'icons', 'frames'].forEach(function (k) { Object.assign(fresh[k], look[k]); });
        loadTheme(clone(fresh));
      } else if (d.tback) { snapshot(); delete t().colors.day[d.tback]; delete t().colors.night[d.tback]; fillThemeForm(); updateTheme(); }
      else if (d.wdel) { snapshot(); t().wall[d.wdel] = ''; fillThemeForm(); updateTheme(); }
      else if (d.wpick) { $('#t-wall').dataset.mode = d.wpick; $('#t-wall').click(); }
    });
    bindLayoutTab(left); bindIconTab(left); bindDecorTab(left); bindThemePicture();
    $('#t-wall').addEventListener('change', function (e) {
      var file = e.target.files[0], mode = e.target.dataset.mode; e.target.value = '';
      if (!file) return;
      shrinkImage(file, 'asset').then(function (small) {
        return new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.readAsDataURL(small); }).then(function (url) {
          snapshot(); letWallShow(); t().wall[mode] = url;
          fillThemeForm(); updateTheme();
          toast('壁纸会直接存进主题文件里，不用另外找图床' + shrinkNote(file, small), 'ok');
        });
      }).catch(function (err) { toast(err.message, 'err'); });
    });
  }
