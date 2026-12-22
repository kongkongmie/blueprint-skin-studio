  /* ---------------- 导出 / 复制 ---------------- */
  function requireSign() {
    var name = String(S.pack.name || '').trim(), author = String(S.pack.author || '').replace(/^@+/, '').trim();
    var bad = !name ? '#f-name' : !author ? '#f-author' : null;
    if (!bad) return true;
    setTab('a');
    var el = $(bad);
    setTimeout(function () {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.remove('need', 'bad'); void el.offsetWidth; el.classList.add('need', 'bad');
      el.focus({ preventScroll: true });
    }, 30);
    toast(!name ? '请先填写皮肤名称' : '导出前必须填写创作者署名 @你的名字（必填）', 'err');
    return false;
  }
  // 只做一块：去掉面板、贴纸、面板素材和没选的卡片样式，只留选中块（主脑 V1.6.7 起能叠用）
  function exportPack() {
    var p = settleCredits(Core.normalizeSkinPack(S.pack)), mods = packMods(p);
    if (!mods) return p;
    if (!/-part$/.test(p.id)) p.id = p.id.slice(0, 35) + '-part';
    var keep = { all: 1 };
    mods.forEach(function (k) { MOD_TIDS[k].forEach(function (t) { keep[t] = 1; }); });
    Object.keys(p.diy.iframes).forEach(function (t) { if (!keep[t]) p.diy.iframes[t] = ''; });
    p.diy.panelCss = '';
    if (!mods.some(function (k) { return !MOD_TIDS[k].length; })) p.diy.chatCss = '';
    p.stickers = [];
    var font = p.assets.font;
    p.assets = Core.normalizeSkinPack({ kind: 'blueprint-skin', name: 'x' }).assets;
    p.assets.font = font;
    return Core.normalizeSkinPack(p);
  }
  function packJson() {
    return JSON.stringify(exportPack(), null, 2);
  }
  function fileName() {
    var safe = function (s) { return String(s).replace(/[\\/:*?"<>|\r\n\t]/g, '_').trim(); };
    var p = Core.normalizeSkinPack(S.pack), mods = packMods(p);
    if (mods) return '蓝图模块-' + safe(p.name) + '（' + modLabel(mods) + '）@' + safe(p.author) + '.bpskin.json';
    return '蓝图皮肤-' + safe(p.name) + ' @' + safe(p.author) + '.bpskin.json';
  }
  function readyToShare() {
    if (!requireSign()) return false;
    var sbad = stkProblems();
    if (sbad.length) {
      setTab('f'); S.stk = sbad[0][0]; update();
      $('#stk-u').focus();
      toast('第 ' + sbad.map(function (x) { return x[0] + 1; }).join('、') + ' 张贴纸还没有 https 公链：贴你自己的图床链接，或者点「☁ 一键转公链」', 'err');
      return false;
    }
    var bad = assetProblems();
    if (bad.length) {
      setTab('d');
      var el = $('[data-asset="' + bad[0].path + '"]');
      setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 30);
      toast('「' + bad.map(function (a) { return a.label; }).join('」「') + '」还不是 https 公链：贴你自己的图床链接，或者点下面的「☁ 一键转公链」', 'err');
      return false;
    }
    // 和主脑导入时同一道检查，免得导出去才发现装不上
    var why = importProblem(exportPack());
    if (why) { setTab('e'); toast('蓝图会拒收这套皮肤，改好再导出：' + why, 'err'); return false; }
    return true;
  }
  function importProblem(pack) {
    try { Core.validateSkinImport(pack); return ''; } catch (e) { return e.message.replace(/^皮肤校验未通过：/, ''); }
  }
  function doExport() {
    if (!readyToShare()) return;
    var json = packJson(), fn = fileName();
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json;charset=utf-8' }));
    a.download = fn; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    var w = S.compiled.warnings.length;
    toast('已导出「' + fn + '」' + (w ? '（沙箱提示 ' + w + ' 条，导入时会自动过滤）' : ''), 'ok');
  }
  function copyText(text, okMsg) {
    var done = function () { toast(okMsg, 'ok'); };
    var fallback = function () {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('复制失败，请手动选择复制', 'err'); }
      ta.remove();
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  }
  function importText(text, from) {
    try {
      var warns = loadPack(text, {});
      if (S.guideAuto && $('#m-help').classList.contains('on')) closeGuideModal();
      S.idAuto = false; $('#f-idauto').checked = false; syncFormBits();
      var w = S.compiled.scoped ? S.compiled.warnings.filter(function (x) { return /^［/.test(x); }).length : 0;
      var why = importProblem(exportPack());
      if (why) { toast('已载入「' + S.pack.name + '」，但蓝图会拒收它，要改：' + why, 'err'); return true; }
      toast('已载入「' + S.pack.name + ' @' + S.pack.author + '」' + (warns.length ? '（规范化修正 ' + warns.length + ' 处）' : '') + (w ? '，DIY 里有 ' + w + ' 处会被沙箱过滤' : '') + (from ? ' · ' + from : ''), 'ok');
      return true;
    } catch (e) { toast('导入失败：' + e.message, 'err'); return false; }
  }

