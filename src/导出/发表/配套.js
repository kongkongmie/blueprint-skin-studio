  /* ---- 发表什么：只有蓝图、只有酒馆、双配套（两边各做一半） ---- */
  // PUB.kind 是这次要发的；PUB.script 是站主放的配套脚本：{ blob, name } 新选的，{ keep, name } 已发表的那份
  function pubHas(part) { return PUB.kind === 'duo' || PUB.kind === part; }
  function pubWithTheme() { return pubHas('tavern') && !(PUB.kind === 'duo' && PUB.script); }   // 有脚本就由脚本管酒馆那边
  function pubThemeJson() { return JSON.stringify(buildTheme(settleLineage(S.theme)), null, 4); }
  // 要发的内容变没变，变了自动出的图要重出
  function pubSig() { return (pubHas('blueprint') ? packJson() : '') + (pubWithTheme() ? textHash(pubThemeJson()) : ''); }
  function pubName() { return PUB.kind === 'tavern' ? { name: S.theme.name.trim(), author: handle(S.theme.author) } : { name: S.pack.name, author: handle(S.pack.author) }; }

  // 和导出同一套检查；哪边没弄好就切到哪边
  // picking：站主刚点「双配套」，可能要放脚本而不是主题，先不拦主题，提交时再查
  function pubReady(kind, picking) {
    var skin = kind !== 'tavern', theme = kind === 'tavern' || (kind === 'duo' && !PUB.script);
    if (skin) {
      if (!readyToShare()) { if (S.kind === 'theme') { setKind('skin'); readyToShare(); } return false; }
    }
    if (theme && themeProblem(true) && !(picking && kind === 'duo' && BR.user && BR.user.owner)) { setKind('theme'); return themeReady(true); }
    return true;
  }

  function pubSetKind(kind) {
    if (kind === PUB.kind || PUB.busy) return;
    var before = PUB.kind;
    PUB.kind = kind;
    if (!pubReady(kind, true)) { PUB.kind = before; closePublish(); return; }
    pubSyncAuto(); PUB.sig = pubSig();
    pubFillHead(); pubRenderList();
  }
  // 自动出的图跟着种类走：多了一边就补上，少了一边就拿掉；自己传的图不动
  function pubSyncAuto() {
    var want = pubWant();
    // 更新时先用原来的图，只给新添的那一边补
    if (PUB.editId) want = want.filter(function (w) { return !PUB.items.some(function (i) { return i.auto !== w && i.part === pubPartOf(w); }); });
    PUB.items = PUB.items.filter(function (it) { var stay = !it.auto || want.indexOf(it.auto) >= 0; if (!stay) pubDropItem(it); return stay; });
    want.forEach(function (w) { if (!PUB.items.some(function (i) { return i.auto === w; })) pubAddAuto(w); });
  }
  function pubWant() { return [].concat(pubHas('blueprint') ? ['day', 'night'] : [], pubWithTheme() && !themeProblem(true) ? pubThemeShots() : []); }
  function pubPartOf(auto) { return /^tavern/.test(auto) ? 'tavern' : 'blueprint'; }
  // 只有一套颜色的主题出一张就够
  function pubThemeShots() { return themeOneLook() ? ['tavern-day'] : ['tavern-day', 'tavern-night']; }

  function pubKindUi() {
    $$('#pub-kind button').forEach(function (b) { b.classList.toggle('on', b.dataset.pk === PUB.kind); });
    var duo = PUB.kind === 'duo', owner = !!(BR.user && BR.user.owner);
    $('#pub-kind-note').textContent = duo ? '两边会放在一张卡片里，标明「双配套」，别人可以分开下载。' : PUB.kind === 'tavern' ? '只发酒馆的界面主题。' : '只发蓝图主脑和卡片的皮肤。';
    $('#pub-other').hidden = !duo;
    if (duo) $('#pub-other').textContent = '酒馆那一半：' + (PUB.script ? '用配套脚本「' + PUB.script.name + '」' : themeProblem(true) ? '还没有。放一个配套脚本，或者到顶上「酒馆」那边把主题做好、写上名字和署名' : '「' + S.theme.name.trim() + '」' + handle(S.theme.author) + '，就是顶上「酒馆」那边正在做的');
    $('#pub-script').hidden = !duo || !(owner || PUB.script);
    $('#pub-script-name').textContent = PUB.script ? PUB.script.name : '没放。放了就用脚本代替酒馆主题';
    $('#pub-script-pick').hidden = !owner; $('#pub-script-del').hidden = !owner || !PUB.script;
  }
  function pubPickScript(file) {
    file.text().then(function (text) {
      var j = null; try { j = JSON.parse(text.replace(/^\uFEFF/, '')); } catch (_) {}
      if (!j || j.type !== 'script' || typeof j.content !== 'string' || !j.name) throw new Error('这不是酒馆助手导出的脚本文件');
      pubSetScript({ blob: new Blob([text], { type: 'application/json' }), name: j.name });
    }).catch(function (e) { pubShowErr(e.message); });
  }
  function pubSetScript(script) {
    pubShowErr('');
    PUB.script = script;
    if (!script && !pubReady(PUB.kind, true)) { closePublish(); return; }
    pubSyncAuto(); PUB.sig = pubSig();
    pubFillHead(); pubRenderList();
  }

  /* ---- 酒馆那边的展示图：电脑宽度的一整屏 ---- */
  var TAVERN_SHOT = { w: 1280, h: 800, scale: 1.5 };
  async function pubShotTheme(mode, onStep) {
    onStep('打开酒馆样例…');
    await loadSamplePage();
    var fr = document.createElement('iframe');
    fr.style.cssText = OFFSCREEN_FR_CSS + 'width:' + TAVERN_SHOT.w + 'px;height:' + TAVERN_SHOT.h + 'px';
    fr.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fr);
    try {
      fr.srcdoc = themeDoc();
      await waitIframeReady(fr, function (d) { return d.readyState === 'complete' && !!d.getElementById('custom-style'); }, 6000);
      var st = { fr: fr, ready: true, mode: mode, shot: true }, doc = fr.contentDocument;
      fillThemeSample(st); applyTheme(st);
      doc.getElementById('bss-pick').remove();
      injectShareFreezeCss(doc, '');
      onStep('正在拍酒馆界面…');
      await waitDocImagesAndFonts(doc); await nextFrame(); await waitMs(60);
      var cv = await renderDocToCanvas(doc, TAVERN_SHOT.w, TAVERN_SHOT.h, TAVERN_SHOT.scale, new Map(), { failedUrls: new Set() }, true);
      return { blob: await new Promise(function (ok, no) { cv.toBlob(function (b) { b ? ok(b) : no(new Error('图片没拍成')); }, 'image/png'); }) };
    } finally { fr.remove(); }
  }

  /* ---- 从广场载入：蓝图、酒馆各进各的左栏 ---- */
  async function pubFetchText(url) {
    var r = await fetch(url);                      // 跨源 GET（接口放开了 CORS，不带凭据）
    if (!r.ok) { var d = null; try { d = await r.json(); } catch (_) {} throw new Error((d && d.error) || ('服务器返回 ' + r.status)); }
    return (await r.text()).replace(/^\uFEFF/, '');
  }
  async function pubLoadParts(detail) {
    if (detail.themeUrl) {
      var theme = parseTheme(await pubFetchText(HOME_ORIGIN + detail.themeUrl)).theme;
      if (!handle(theme.author)) { theme.author = detail.author; if (theme.parent) theme.parent.author = detail.author; }
      loadTheme(theme);
    }
    if (detail.skinUrl && !loadPackQuiet(await pubFetchText(HOME_ORIGIN + detail.skinUrl))) throw new Error('皮肤文件载入失败');
    setKind(detail.skinUrl ? 'skin' : 'theme');
  }
