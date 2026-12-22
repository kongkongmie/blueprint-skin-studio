  /* ---------------- V1.6.2 素材（只收公链，本地图只预览） ---------------- */
  var FIT = [['cover', '铺满'], ['contain', '完整显示'], ['tile', '平铺']];
  var POS = [['center', '居中'], ['top', '靠上'], ['bottom', '靠下'], ['left', '靠左'], ['right', '靠右']];
  var CTRL = {
    fit: { type: 'select', label: '方式', opts: FIT }, pos: { type: 'select', label: '位置', opts: POS },
    show: { type: 'range', label: '显出', min: 0.05, max: 1, step: 0.05, fmt: function (v) { return Math.round(v * 100) + '%'; } },
    blur: { type: 'range', label: '模糊', min: 0, max: 12, step: 1, fmt: function (v) { return v + 'px'; } },
    at: { type: 'select', label: '位置', opts: [['br', '右下'], ['bl', '左下'], ['tr', '右上']] },
    size: { type: 'range', label: '大小', min: 24, max: 180, step: 2, fmt: function (v) { return v + 'px'; } },
    tsize: { type: 'range', label: '纹理大小', min: 16, max: 600, step: 4, fmt: function (v) { return v + 'px'; }, key: 'size' },
    tshow: { type: 'range', label: '显出', min: 0.03, max: 0.8, step: 0.01, fmt: function (v) { return Math.round(v * 100) + '%'; }, key: 'show' },
    height: { type: 'range', label: '高度', min: 2, max: 40, step: 1, fmt: function (v) { return v + 'px'; } },
    use: { type: 'select', label: '用在', opts: [['display', '只给标题'], ['body', '只给正文'], ['both', '标题和正文']] }
  };
  var ASSETS = [
    { grp: '面板' },
    { path: 'panelBg.day', label: '面板背景 · 日间', tip: '整块主脑面板的底图', ctl: 'panelBg', ctls: ['fit', 'pos', 'show', 'blur'] },
    { path: 'panelBg.night', label: '面板背景 · 夜间', tip: '不填就和日间共用一张' },
    { path: 'header.url', label: '顶栏横幅', tip: '顶栏底图；配 C 页「大横幅」最好看', ctl: 'header', ctls: ['fit', 'pos', 'show'] },
    { path: 'logo.url', label: '品牌图标', tip: '换掉左上角的荷鲁斯之眼，透明底 PNG / SVG 最好' },
    { path: 'sticker.url', label: '角落贴纸', tip: '面板角上的一张小装饰；想贴很多张、随手摆，去 F 页', ctl: 'sticker', ctls: ['at', 'size', 'show'] },
    { path: 'texture.url', label: '卡片纹理', tip: '平铺在每张卡片上，用能无缝拼接的小图', ctl: 'texture', ctls: ['tsize', 'tshow'] },
    { path: 'divider.url', label: '分割线花边', tip: '顶栏下沿和导航栏边上横向平铺的细长图', ctl: 'divider', ctls: ['height'] },
    { grp: '导航图标' },
    { path: 'navIcons.overview', label: '首页', icon: 1 }, { path: 'navIcons.trope', label: '叙事注入', icon: 1 }, { path: 'navIcons.qr', label: 'QR', icon: 1 },
    { path: 'navIcons.entries', label: '条目修改', icon: 1 }, { path: 'navIcons.settings', label: '综合设置', icon: 1 },
    { grp: '楼层' },
    { path: 'floorBg.day', label: '楼层卡背景 · 日间', tip: 'TOP、远景、分支选择器、温室卡片的底图', ctl: 'floorBg', ctls: ['fit', 'pos', 'show'] },
    { path: 'floorBg.night', label: '楼层卡背景 · 夜间', tip: '不填就和日间共用一张' },
    { grp: '字体' },
    { path: 'font.url', label: '网络字体', tip: 'woff2 / woff / ttf 链接。中文整套字体常有好几 MB，手机会卡，建议只给标题用、或用子集字体', ctl: 'font', ctls: ['use'], font: 1 }
  ];
  function isLocal(u) { return String(u || '').indexOf(LOCAL_HOST) === 0; }
  function localKey(u) { try { return decodeURIComponent(String(u).slice(LOCAL_HOST.length).split('/')[0]); } catch (_) { return ''; } }
  function localName(u) {
    var file = u.slice(u.lastIndexOf('/') + 1);
    try { return decodeURIComponent(file); } catch (_) { return file; }
  }
  function urlState(u) {
    u = String(u || '').trim();
    if (!u) return ['', ''];
    if (isLocal(u)) return S.local[localKey(u)] ? ['warn', '本地预览中 · 导出前要换成 https 公链'] : ['err', '本地预览已失效（刷新过页面），请重新选文件或换成公链'];
    var n = Core.normalizeSkinPack({ kind: 'blueprint-skin', name: 'x', assets: { logo: { url: u } } }).assets.logo.url;
    return n ? ['ok', '✓ 公链'] : ['err', /^data:/i.test(u) ? '× 不收 base64，请先传到图床' : /^http:\/\//i.test(u) ? '× 要 https，不能是 http' : '× 不是可用的 https 公链，不会生效'];
  }
  function viewUrl(u) { return isLocal(u) ? (S.local[localKey(u)] || '') : Core.cleanUrl(u); }
  function assetProblems() {
    var bad = [];
    ASSETS.forEach(function (a) { if (a.path && urlState(getPath(S.pack.assets, a.path))[0] === 'err' || a.path && isLocal(getPath(S.pack.assets, a.path))) bad.push(a); });
    return bad;
  }
  function ctlHtml(a, name) {
    var c = CTRL[name], key = c.key || name, path = a.ctl + '.' + key, v = getPath(S.pack.assets, path);
    if (c.type === 'select') return '<label>' + c.label + ' <select data-actl="' + path + '">' + c.opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>';
    return '<label>' + c.label + ' <input type="range" data-actl="' + path + '" data-num="1" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" value="' + v + '"><output>' + c.fmt(v) + '</output></label>';
  }
  function renderAssets() {
    ensureShape();
    $('#assets').innerHTML = ASSETS.map(function (a) {
      if (a.grp) return '<div class="asset-grp">' + esc(a.grp) + '</div>';
      return '<div class="asset" data-asset="' + a.path + '"><div class="asset-h"><b>' + esc(a.label) + '</b><small>' + esc(a.tip || '') + '</small></div>' +
        '<div class="asset-row"><span class="asset-th">' + (a.font ? 'Aa' : '') + '</span><input class="in" data-aurl="' + a.path + '" placeholder="https://…" spellcheck="false" autocomplete="off">' +
        '<button class="btn sm ghost" data-alocal="' + a.path + '" title="先用本机文件看效果（导出前要换成公链）">本地预览</button><button class="btn sm ghost" data-aclear="' + a.path + '" title="清空">✕</button></div>' +
        '<div class="asset-st"></div>' + (a.ctls ? '<div class="asset-ctl">' + a.ctls.map(function (n) { return ctlHtml(a, n); }).join('') + '</div>' : '') + '</div>';
    }).join('');
    syncAssets();
  }
  function syncAssets() {
    ensureShape();
    var bad = 0;
    $$('#assets [data-asset]').forEach(function (box) {
      var path = box.dataset.asset, u = getPath(S.pack.assets, path) || '', st = urlState(u), inp = $('[data-aurl]', box);
      if (document.activeElement !== inp) inp.value = isLocal(u) ? '（本地文件）' + localName(u) : u;
      inp.readOnly = isLocal(u);
      var th = $('.asset-th', box), vu = viewUrl(u);
      if (!th.textContent) th.style.backgroundImage = vu && st[0] !== 'err' ? 'url("' + vu.replace(/"/g, '%22') + '")' : '';
      var el = $('.asset-st', box); el.className = 'asset-st ' + st[0]; el.textContent = st[1];
      box.classList.toggle('bad', st[0] === 'err' || isLocal(u));
      if (st[0] === 'err' || isLocal(u)) bad++;
      $$('[data-actl]', box).forEach(function (c) {
        var v = getPath(S.pack.assets, c.dataset.actl);
        if (document.activeElement !== c) c.value = v;
        var out = c.nextElementSibling;
        if (out && out.tagName === 'OUTPUT') out.textContent = CTRL[c.dataset.actl.split('.').pop()].fmt(v);
      });
    });
    var cnt = $('#cnt-d'); cnt.hidden = !bad; cnt.textContent = bad;
  }
  function pickLocal(path) {
    var a = ASSETS.filter(function (x) { return x.path === path; })[0];
    var f = document.createElement('input'); f.type = 'file';
    f.accept = a.font ? '.woff2,.woff,.ttf,.otf' : 'image/*';
    f.onchange = function () {
      var file = f.files && f.files[0]; if (!file) return;
      (a.font ? Promise.resolve(file) : shrinkImage(file, 'asset')).then(function (small) {
        snapshot();
        setPath(S.pack.assets, path, localFileUrl(small, 'asset' + Date.now().toString(36) + (stkSeq++)));
        update();
        toast('已用本地文件预览「' + file.name + '」' + (a.font ? '' : shrinkNote(file, small)) + '——导出前记得换成 https 公链', 'ok');
      }, function (e) { toast(e.message, 'err'); });
    };
    f.click();
  }
  function bindAssets() {
    var box = $('#assets');
    box.addEventListener('input', function (e) {
      var t = e.target;
      if (t.dataset.aurl) { markEdit(); setPath(S.pack.assets, t.dataset.aurl, t.value.trim()); update(); }
      else if (t.dataset.actl && t.dataset.num) { markEdit(); setPath(S.pack.assets, t.dataset.actl, Number(t.value)); update(); }
    });
    box.addEventListener('change', function (e) { var t = e.target; if (t.dataset.actl && !t.dataset.num) { snapshot(); setPath(S.pack.assets, t.dataset.actl, t.value); update(); } });
    box.addEventListener('click', function (e) {
      var l = e.target.closest('[data-alocal]'); if (l) { pickLocal(l.dataset.alocal); return; }
      var c = e.target.closest('[data-aclear]');
      if (c) { snapshot(); setPath(S.pack.assets, c.dataset.aclear, ''); var th = $('.asset-th', c.closest('.asset')); if (!th.textContent) th.style.backgroundImage = ''; update(); }
      var inp = e.target.closest('[data-aurl]');
      if (inp && inp.readOnly) { snapshot(); setPath(S.pack.assets, inp.dataset.aurl, ''); inp.value = ''; update(); inp.focus(); }
    });
  }
  // 预览里把本地占位换成本机 blob 地址；导出的包里不会有 blob
  function localize(c) {
    var re = /https:\/\/bp-local\.invalid\/[^"')\s]+/g;
    var sub = function (css) { return String(css || '').replace(re, function (u) { return S.local[localKey(u)] || 'about:blank'; }); };
    c.hostCss = sub(c.hostCss);
    Object.keys(c.iframeCss).forEach(function (k) { c.iframeCss[k] = sub(c.iframeCss[k]); });
    return c;
  }

