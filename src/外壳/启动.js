  /* ---------------- 启动 ---------------- */
  function boot() {
    $('#core-ver').textContent = Core.version;
    renderStarters(); buildPalette(); renderBgs(); bind(); setStageMode('day');
    var restored = false;
    try {
      var d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (d && d.pack) {
        var p = d.pack;
        // 草稿可能还没署名，先用占位通过规范化再把空值放回去
        // 草稿中的空链接和半截网址也属于用户输入。保留位置，等用户填完再走导出校验。
        var draftStickers = (Array.isArray(p.stickers) ? p.stickers : []).slice(0, STK_MAX);
        var n = Core.normalizeSkinPack(Object.assign({}, p, { name: p.name || '未命名皮肤', author: p.author || '占位',
          stickers: draftStickers.map(function (s) { return Object.assign({}, s, { url: LOCAL_HOST + 'draft' }); }) }));
        n.stickers.forEach(function (s, i) { s.url = String(draftStickers[i] && draftStickers[i].url || ''); });
        ASSETS.forEach(function (a) {
          if (!a.path) return;
          var u = getPath(p.assets, a.path);
          if (typeof u === 'string') setPath(n.assets, a.path, u);
        });
        n.name = p.name || ''; n.author = String(p.author || ''); n.id = String(p.id || '');
        S.pack = n; S.idAuto = !!d.idAuto; restored = true;
      }
    } catch (e) { restored = false; }
    if (!restored) { loadPack(clone(window.BP_STARTERS[0].pack), { blankId: true, snapshot: false }); }
    else { fillForm(); update(); }
    bootTheme();
    initStages();
    renderGuideContent();
    var seenGuide = false;
    try { seenGuide = localStorage.getItem(GUIDE_SEEN_KEY) === '1'; } catch (_) {}
    if (!seenGuide) openGuideModal('start', true);
    if (restored) toast('已恢复上次没导出的草稿');
    bootFromUrl();
  }
  boot();
