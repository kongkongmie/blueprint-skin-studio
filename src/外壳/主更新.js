  /* ---------------- 主更新 ---------------- */
  var upT = 0;
  function update() {
    syncFormBits();
    ensureShape();
    try { S.compiled = localize(Core.compileSkinPack(previewPack())); }
    catch (e) { toast('编译出错：' + e.message, 'err'); return; }
    renderSlots(); renderRadar(); renderContrast(); syncShape(); if (S.stk >= stickers().length) S.stk = -1; renderStkPanel(); if ($('#assets').children.length) syncAssets(); else renderAssets();
    clearTimeout(upT); upT = setTimeout(applyAllStages, 40);
    renderCloud();
    var draft = JSON.stringify({ pack: S.pack, idAuto: S.idAuto, t: Date.now() });
    Object.keys(S.local).forEach(function (key) {
      var prefix = LOCAL_HOST + encodeURIComponent(key) + '/';
      if (draft.includes(prefix) || S.history.some(function (j) { return j.includes(prefix); })) return;
      URL.revokeObjectURL(S.local[key]); delete S.local[key];
    });
    try { localStorage.setItem(DRAFT_KEY, draft); }
    catch (e) { if (!S.draftWarned) { toast('浏览器无法保存草稿，离开前请导出皮肤包', 'err'); S.draftWarned = true; } }
  }
  function setTab(t) {
    S.tab = t;
    $$('#tabs .tab').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === t); });
    if (t === 'f') setSceneView('panel');   // 贴纸都贴在主脑上
    $$('.pane').forEach(function (p) { p.classList.toggle('on', p.dataset.pane === t); });
    ['day', 'night'].forEach(function (m) { var st = STAGES[m]; if (st && st.ready) { st.fr.contentDocument.documentElement.classList.toggle('stk-edit', t === 'f'); placeHandle(st); } });
  }

