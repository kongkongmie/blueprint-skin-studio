  // 任意图片 → WebP（不支持则 JPEG）；超 5MB 降质量 / 等比缩宽；高 > 16000px 按宽缩
  async function pubEncode(src) {
    var bmp;
    if (window.createImageBitmap) { try { bmp = await createImageBitmap(src); } catch (_) { bmp = null; } }
    if (!bmp) {
      bmp = await new Promise(function (resolve, reject) {
        var u = URL.createObjectURL(src), im = new Image();
        im.onload = function () { URL.revokeObjectURL(u); resolve(im); };
        im.onerror = function () { URL.revokeObjectURL(u); reject(new Error('这张图读不了')); };
        im.src = u;
      });
    }
    var w0 = bmp.width, h0 = bmp.height;
    var k = h0 > PUB_MAX_H ? PUB_MAX_H / h0 : 1;
    var mime = 'image/webp', q = 0.86;
    for (var tries = 0; tries < 12; tries++) {
      var cw = Math.max(1, Math.round(w0 * k)), ch = Math.max(1, Math.round(h0 * k));
      var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      var cx = cv.getContext('2d');
      if (mime === 'image/jpeg') { cx.fillStyle = '#fff'; cx.fillRect(0, 0, cw, ch); }
      cx.drawImage(bmp, 0, 0, cw, ch);
      var blob = await new Promise(function (r) { cv.toBlob(r, mime, q); });
      if (!blob) throw new Error('图片转码失败');
      if (mime === 'image/webp' && blob.type !== 'image/webp') { mime = 'image/jpeg'; q = 0.88; continue; }
      if (blob.size <= PUB_MAX_BYTES) { if (bmp.close) bmp.close(); return { blob: blob, w: cw, h: ch }; }
      if (q > 0.6) q -= 0.13; else k *= 0.8;
    }
    throw new Error('这张图压不到 5 MB 以内');
  }

  function pubSetItemImage(it, res) {
    if (it.url && it.kind === 'new') URL.revokeObjectURL(it.url);
    if (!it.part) it.part = PUB.kind === 'duo' && res.w > res.h ? 'tavern' : 'blueprint';   // 横图多半是酒馆整屏，不对可以点一下换
    it.kind = 'new'; it.blob = res.blob; it.w = res.w; it.h = res.h; it.key = '';
    it.url = URL.createObjectURL(res.blob); it.state = 'ready'; it.err = '';
  }
  function pubDropItem(it) { if (it.kind === 'new' && it.url) URL.revokeObjectURL(it.url); }

  function pubGenOpts(which) {
    return { layout: which, bgMode: 'auto', width: 420, scale: 1.5, cover: true, panel: true, panelPages: false, chat: true, expand: true, chrome: false, lite: S.lite };
  }
  // 复用分享长图管线：generateShareImage({opts}) 无界面模式
  function pubGen(it) {
    var epoch = PUB.epoch;
    it.state = 'loading'; it.err = ''; it.step = '排队中…'; pubRenderList();
    PUB.chain = PUB.chain.then(async function () {
      if (epoch !== PUB.epoch) { it.state = 'err'; it.err = '已取消，点「重新生成」'; return; }
      try {
        var onStep = function (t) { it.step = t; pubUpdateStep(it); }, tavern = /^tavern-(.+)$/.exec(it.auto);
        var r = tavern ? await pubShotTheme(tavern[1], onStep) : await generateShareImage({ opts: pubGenOpts(it.auto), onStep: onStep });
        if (epoch !== PUB.epoch) { it.state = 'err'; it.err = '已取消，点「重新生成」'; return; }
        if (!r) throw new Error('生成被中断');
        it.step = '压缩为 WebP…'; pubUpdateStep(it);
        var enc = await pubEncode(r.blob);
        if (!PUB.items.includes(it)) return;
        pubSetItemImage(it, enc);
      } catch (e) { it.state = 'err'; it.err = '生成失败：' + (e && e.message || e); }
      pubRenderList();
    });
    return PUB.chain;
  }
  function pubNewItem(o) { return Object.assign({ id: ++PUB.uid, kind: 'new', auto: '', part: '', caption: '', state: 'ready', url: '', blob: null, key: '', w: 0, h: 0, err: '', step: '' }, o); }
  function pubAddAuto(which) {
    if (PUB.items.length >= PUB_MAX_IMG) { toast('最多 ' + PUB_MAX_IMG + ' 张图', 'err'); return null; }
    var it = pubNewItem({ auto: which, caption: which === 'tavern-day' && themeOneLook() ? '酒馆界面' : /day$/.test(which) ? '日间' : '夜间', part: pubPartOf(which), state: 'loading' });
    PUB.items.push(it); pubGen(it); return it;
  }

  function pubUpdateStep(it) {
    var el = document.querySelector('#pub-imgs [data-cid="' + it.id + '"] .pub-step');
    if (el) el.textContent = it.step;
  }
  function pubRenderList() {
    var box = $('#pub-imgs'); if (!box) return;
    var ae = document.activeElement, focus = null;
    if (ae && ae.dataset && ae.dataset.cap != null && box.contains(ae)) focus = { id: ae.dataset.cap, s: ae.selectionStart, e: ae.selectionEnd };
    var n = PUB.items.length;
    box.innerHTML = PUB.items.map(function (it, i) {
      var th;
      if (it.state === 'loading') th = '<span class="share-spin"></span><span class="pub-step">' + esc(it.step || '生成中…') + '</span>';
      else if (it.state === 'err') th = '<span>' + esc(it.err || '失败') + '</span>';
      else th = '<img alt="" src="' + esc(it.url) + '">';
      var tag = i === 0 ? '<span class="tag">封面</span>' : (it.kind === 'keep' ? '<span class="tag">已发表</span>' : '');
      var setCov = i === 0 ? '' : '<button type="button" class="set-cov" data-pa="cover" title="把这张设为封面">设为封面</button>';
      return '<div class="pub-card' + (i === 0 ? ' cov' : '') + '" data-cid="' + it.id + '" draggable="true">' +
        '<div class="pub-th"' + (i === 0 ? '' : ' data-pa="cover" title="点一下设为封面"') + '>' + tag + setCov + th + '</div>' +
        '<input class="in" data-cap="' + it.id + '" maxlength="40" placeholder="图片说明（≤40 字，可空）" value="' + esc(it.caption) + '">' +
        '<div class="pub-acts">' +
        (PUB.kind === 'duo' ? '<button class="btn sm part" data-pa="part" title="这张图展示的是哪一边，点一下换"' + (it.auto ? ' disabled' : '') + '>' + (it.part === 'tavern' ? '🍺 酒馆那边的图' : '📘 蓝图那边的图') + '</button>' : '') +
        '<button class="btn sm" data-pa="up" title="上移"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button class="btn sm" data-pa="down" title="下移"' + (i === n - 1 ? ' disabled' : '') + '>↓</button>' +
        (it.auto ? '<button class="btn sm" data-pa="regen" title="按当前皮肤重新生成"' + (it.state === 'loading' ? ' disabled' : '') + '>↻ 重生成</button>' : '') +
        '<button class="btn sm" data-pa="rep" title="替换为本地图片">替换</button>' +
        '<button class="btn sm" data-pa="del" title="删除">删除</button></div></div>';
    }).join('');
    $('#pub-imgcount').textContent = n + '/' + PUB_MAX_IMG;
    $('#pub-add').disabled = n >= PUB_MAX_IMG;
    if (focus) {
      var f = box.querySelector('[data-cap="' + focus.id + '"]');
      if (f) { f.focus(); try { f.setSelectionRange(focus.s, focus.e); } catch (_) {} }
    }
    pubUpdateSum();
  }
  function pubTotalBytes() { return PUB.items.reduce(function (s, it) { return s + (it.kind === 'new' && it.blob ? it.blob.size : 0); }, 0); }
  function pubUpdateSum() {
    var keep = PUB.items.filter(function (i) { return i.kind === 'keep'; }).length;
    var skinB = 0; try { skinB = (pubHas('blueprint') ? new Blob([packJson()]).size : 0) + (pubWithTheme() ? new Blob([pubThemeJson()]).size : 0) + (PUB.script && PUB.script.blob ? PUB.script.blob.size : 0); } catch (_) {}
    var t = pubTotalBytes();
    $('#pub-sum').textContent = '皮肤 ' + fmtBytes(skinB) + ' · 新图 ' + fmtBytes(t) + (keep ? ' · 保留已发表图 ' + keep + ' 张' : '') + '（上限 20 MB）';
    var loading = PUB.items.some(function (i) { return i.state === 'loading'; });
    $('#pub-go').disabled = PUB.busy || loading;
  }
  function pubShowErr(msg) { var el = $('#pub-err'); el.textContent = msg || ''; el.hidden = !msg; }
  function pubState(st) { $('#pub-box').dataset.st = st; }

  function pubFillHead() {
    var p = pubName();
    $('#pub-name').textContent = p.name;
    $('#pub-author').textContent = p.author;
    $('#pub-ver').textContent = pubHas('blueprint') ? '· v' + (S.pack.version || '1.0.0') : '';
    pubKindUi();
    $('#pub-mode').textContent = PUB.editId ? ' 当前为「更新已发表」模式。' : '';
    $('#pub-go').textContent = PUB.editId ? '💾 更新' : '🚀 发表';
    $('#m-pub-t').textContent = PUB.editId ? '🚀 更新已发表的皮肤' : '🚀 发表到皮肤广场';
    $('#pub-regen-all').hidden = !PUB.editId;
  }
  function pubCounters() {
    $('#pub-summary-c').textContent = Array.from($('#pub-summary').value).length + '/80';
    $('#pub-intro-c').textContent = Array.from($('#pub-intro').value).length + '/2000';
  }
