  /* ---------------- 事件 ---------------- */
  function bind() {
    bindShape(); bindAssets(); bindStickers(); bindKind(); bindTheme();
    $('#tabs').addEventListener('click', function (e) { var b = e.target.closest('.tab'); if (b) setTab(b.dataset.tab); });
    $('#starters').addEventListener('click', function (e) {
      var b = e.target.closest('[data-starter]'); if (!b) return;
      var s = window.BP_STARTERS.filter(function (x) { return x.key === b.dataset.starter; })[0];
      // 官方示范（带 id 的：糖纸簿 / 素笺…）保留原 id，二改后导回主脑会覆盖同一套，不会多出一份
      var demo = !!(s.pack && s.pack.id);
      loadPack(clone(s.pack), { blankId: !demo });
      if (demo) { S.idAuto = false; syncFormBits(); }
      toast('已载入「' + s.label + '」' + (demo ? '（官方示范，二改请换成你的署名）' : '') + '，点「↶ 撤销」可回到上一步');
    });
    $('#f-name').addEventListener('input', function (e) {
      markEdit(); S.pack.name = e.target.value; e.target.classList.remove('bad', 'need');
      if (S.idAuto) { S.pack.id = autoIdFor(S.pack); $('#f-id').value = S.pack.id; }
      update();
    });
    $('#f-author').addEventListener('input', function (e) {
      markEdit(); var v = e.target.value.replace(/^@+/, '');
      if (v !== e.target.value) e.target.value = v;
      S.pack.author = v; e.target.classList.remove('bad', 'need'); update();
    });
    $('#f-desc').addEventListener('input', function (e) { markEdit(); S.pack.description = e.target.value; update(); });
    $('#f-id').addEventListener('input', function (e) {
      markEdit(); var v = e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
      if (v !== e.target.value) e.target.value = v;
      S.pack.id = v; update();
    });
    $('#f-idauto').addEventListener('change', function (e) {
      snapshot(); S.idAuto = e.target.checked;
      if (S.idAuto) { S.pack.id = autoIdFor(S.pack); $('#f-id').value = S.pack.id; }
      update();
    });
    $('#f-ver').addEventListener('input', function (e) { markEdit(); S.pack.version = e.target.value; update(); });
    $('#part-seg').addEventListener('click', function (e) {
      var b = e.target.closest('[data-part]'); if (!b) return;
      var want = b.dataset.part === 'module';
      if (want === !!packMods()) return;
      snapshot();
      if (want) { S.pack.part = 'module'; S.pack.modules = ['top']; }
      else { delete S.pack.part; delete S.pack.modules; }
      // 模块包的 id 必须和整套皮肤不同，否则导入时会把同名整套皮肤顶掉
      if (S.idAuto) S.pack.id = autoIdFor(S.pack);
      else if (want && !/-part$/.test(S.pack.id)) S.pack.id = String(S.pack.id || '').slice(0, 35) + '-part';
      else if (!want) S.pack.id = String(S.pack.id || '').replace(/-part$/, '');
      $('#f-id').value = S.pack.id;
      update();
      toast(want ? '只做一块：先选好要做哪几张卡，右边预览只留这几块' : '回到整套皮肤');
    });
    $('#mod-chips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-mod]'); if (!b) return;
      var m = (packMods() || []).slice(), i = m.indexOf(b.dataset.mod);
      if (i >= 0) { if (m.length === 1) { toast('至少留一块；不想只做一块就点「整套皮肤」', 'err'); return; } m.splice(i, 1); }
      else m.push(b.dataset.mod);
      snapshot(); S.pack.modules = m; update();
    });
    $('#tpl-cards').addEventListener('click', function (e) { var b = e.target.closest('[data-tpl]'); if (!b) return; snapshot(); S.pack.baseTemplate = b.dataset.tpl; update(); });
    $('#orn-cards').addEventListener('click', function (e) { var b = e.target.closest('[data-orn]'); if (!b) return; snapshot(); S.pack.tokens.ornament = b.dataset.orn; update(); });
    $('#f-radius').addEventListener('input', function (e) { markEdit(); S.pack.tokens.radius = Number(e.target.value); update(); });
    $('#f-fdisp').addEventListener('change', function (e) { snapshot(); S.pack.tokens.fontDisplay = e.target.value; update(); });
    $('#f-fbody').addEventListener('change', function (e) { snapshot(); S.pack.tokens.fontBody = e.target.value; update(); });
    $('#f-cfont').addEventListener('input', function (e) { markEdit(); S.pack.tokens.customFontFamily = e.target.value; update(); });
    $('#f-cfont').addEventListener('change', function (e) {
      var w = Core.normalizeSkinPack(previewPack()).tokens.customFontFamily;
      if (w !== e.target.value) { e.target.value = w; S.pack.tokens.customFontFamily = w; toast('字体名里只认中英文、数字、空格、连字符和逗号，已清理'); update(); }
    });
    var pal = $('#pal');
    pal.addEventListener('input', function (e) {
      var t = e.target;
      if (t.dataset.c) { markEdit(); setColor(t.dataset.c, t.value.toLowerCase(), 'color'); update(); }
      else if (t.dataset.h) {
        var hx = Core.cleanHex(t.value);
        t.classList.toggle('bad', !hx);
        if (hx) { markEdit(); setColor(t.dataset.h, hx, 'hex'); update(); }
      } else if (t.dataset.a) { markEdit(); S.pack.tokens[t.dataset.a].surfaceAlpha = Number(t.value); update(); }
    });
    pal.addEventListener('change', function (e) {
      var t = e.target; if (!t.dataset.h) return;
      var hx = Core.cleanHex(t.value), path = t.dataset.h.split('.');
      t.value = hx || S.pack.tokens[path[0]][path[1]]; t.classList.remove('bad');
    });
    $('#pal-seg').addEventListener('click', function (e) {
      var b = e.target.closest('[data-pm]'); if (!b) return;
      S.palMode = b.dataset.pm;
      $$('#pal-seg button').forEach(function (x) { x.classList.toggle('on', x === b); });
      pal.className = 'pal' + (S.palMode === 'both' ? '' : ' only-' + S.palMode);
    });
    $('#b-d2n').addEventListener('click', function () {
      snapshot(); var n = dayToNight(S.pack.tokens.day); Object.assign(S.pack.tokens.night, n);
      fillForm(); update(); setStageMode('both'); toast('已按日间色推算夜间色，右边日夜同屏对比一下', 'ok');
    });
    $('#b-n2d').addEventListener('click', function () {
      snapshot(); var d = nightToDay(S.pack.tokens.night); Object.assign(S.pack.tokens.day, d);
      fillForm(); update(); setStageMode('both'); toast('已按夜间色推算日间色，右边日夜同屏对比一下', 'ok');
    });
    $('#b-fixc').addEventListener('click', fixContrast);
    $('#slots').addEventListener('click', function (e) {
      var b = e.target.closest('[data-slot]'); if (!b) return;
      S.slot = b.dataset.slot; loadSlotText(); renderSlots(); renderRadar();
    });
    var ta = $('#f-css');
    ta.addEventListener('input', function () { markEdit(); slotSet(S.slot, ta.value); update(); });
    ta.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || e.shiftKey) return;
      e.preventDefault();
      var s = ta.selectionStart, en = ta.selectionEnd;
      ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(en); ta.selectionStart = ta.selectionEnd = s + 2;
      ta.dispatchEvent(new Event('input'));
    });
    $('#snips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-snip]'); if (!b) return;
      var sn = SNIPS[slotDef(S.slot).kind][+b.dataset.snip][1];
      snapshot(); ta.value = (ta.value.trim() ? ta.value.replace(/\s*$/, '\n') : '') + sn + '\n';
      slotSet(S.slot, ta.value); update();
    });
    $('#out-seg').addEventListener('click', function (e) {
      var b = e.target.closest('[data-ov]'); if (!b) return;
      S.outView = b.dataset.ov; $$('#out-seg button').forEach(function (x) { x.classList.toggle('on', x === b); }); renderRadar();
    });
    $('#b-copyout').addEventListener('click', function () { copyText($('#out').textContent, '已复制编译结果'); });
    $('#b-export').addEventListener('click', doExport);
    $('#b-share').addEventListener('click', openShareModal);
    bindPublish();
    $('#b-stage-share').addEventListener('click', openShareModal);
    $('#m-share').addEventListener('click', function (e) { if (e.target === e.currentTarget || e.target.closest('[data-close]')) closeShareModal(); });
    $('#share-opts').addEventListener('click', function (e) {
      var b = e.target.closest('[data-v]'), box = b && b.closest('[data-sh]'); if (!box) return;
      var k = box.dataset.sh, v = b.dataset.v;
      shareOpts[k] = (k === 'width' || k === 'scale') ? Number(v) : v;
      shareUiSync(); generateShareImage();
    });
    $('#share-opts').addEventListener('change', function (e) {
      var inp = e.target.closest('[data-shc]'); if (!inp) return;
      var k = inp.dataset.shc, val = inp.checked;
      if (!val && (k === 'cover' || k === 'panel' || k === 'chat')) {
        var nextCover = k === 'cover' ? false : shareOpts.cover;
        var nextPanel = k === 'panel' ? false : shareOpts.panel;
        var nextChat = k === 'chat' ? false : shareOpts.chat;
        if (!nextCover && !nextPanel && !nextChat) {
          inp.checked = true;
          toast('至少保留一项展示内容');
          return;
        }
      }
      shareOpts[k] = val;
      shareUiSync(); generateShareImage();
    });
    $('#b-share-regen').addEventListener('click', generateShareImage);
    $('#b-share-dl').addEventListener('click', downloadShareImage);
    $('#b-share-copy').addEventListener('click', copyShareImage);
    $('#b-share-open').addEventListener('click', function () {
      if (!shareUrl) return;
      var w = window.open(shareUrl, '_blank');
      if (!w) toast('浏览器拦住了弹窗，可以直接点「保存长图」', 'err');
    });
    $('#b-copy').addEventListener('click', function () { if (readyToShare()) copyText(packJson(), '已复制皮肤 JSON，可以直接粘进主脑「粘贴皮肤 JSON 导入」'); });
    $('#b-undo').addEventListener('click', undo);
    $('#b-reset').addEventListener('click', function () { loadPack(clone(window.BP_STARTERS[0].pack), { blankId: true }); toast('已重置为「空明起点」，点撤销可找回'); });
    $('#b-import').addEventListener('click', function () { $('#f-file').click(); });
    $('#f-file').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () { var text = String(rd.result).replace(/^\uFEFF/, ''); if (!importScript(text)) importText(text, f.name); };
      rd.onerror = function () { toast('读不了这个文件', 'err'); };
      rd.readAsText(f, 'utf-8'); e.target.value = '';
    });
    $('#b-guide').addEventListener('click', function () { openGuideModal('start', false); });
    $('#b-help').addEventListener('click', function () { openGuideModal('start', false); });
    $('#m-help').addEventListener('click', function (e) { if (e.target === e.currentTarget || e.target.closest('[data-close]')) closeGuideModal(); });
    $('#guide-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-gt]'); if (b) setGuideTab(b.dataset.gt); });
    $('#guide-bd').addEventListener('click', function (e) {
      var go = e.target.closest('[data-gt-go]'); if (go) { setGuideTab(go.dataset.gtGo); return; }
      var dl = e.target.closest('[data-dl-studio]'); if (dl) downloadLocalStudio(dl);
    });
    $('#b-copy-ai-prompt').addEventListener('click', function () { copyText(AI_SKIN_PROMPT, '已复制 AI 制皮完整提示词（含避坑红线）'); });
    $('#b-copy-pitfalls').addEventListener('click', function () { copyText(SKIN_PITFALLS_MD, '已复制避坑红线全文'); });
    $('#b-paste').addEventListener('click', function () { $('#m-paste').classList.add('on'); setTimeout(function () { $('#paste-ta').focus(); }, 30); });
    $('#m-paste').addEventListener('click', function (e) { if (e.target === e.currentTarget || e.target.closest('[data-close]')) $('#m-paste').classList.remove('on'); });
    // V1.7.8.2 「我传过的图」原来没挂关闭：右上 ✕、底部「关闭」、点遮罩都关不掉
    $('#m-gal').addEventListener('click', function (e) { if (e.target === e.currentTarget || e.target.closest('[data-close]')) { GAL.delArm = ''; $('#m-gal').classList.remove('on'); } });
    $('#paste-ok').addEventListener('click', function () {
      var v = $('#paste-ta').value.trim();
      if (!v) { toast('先粘贴 JSON 内容', 'err'); return; }
      if (importScript(v) || importText(v, '粘贴')) { $('#m-paste').classList.remove('on'); $('#paste-ta').value = ''; }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { $('#m-paste').classList.remove('on'); $('#m-gal').classList.remove('on'); if ($('#m-help').classList.contains('on')) closeGuideModal(); if ($('#m-share').classList.contains('on')) closeShareModal(); if ($('#m-publish').classList.contains('on')) closePublish(); }
      var tag = (e.target.tagName || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && tag !== 'input' && tag !== 'textarea') { e.preventDefault(); undo(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (S.kind === 'theme') exportTheme(); else doExport(); }
    });
    $('#stage-seg').addEventListener('click', function (e) { var b = e.target.closest('[data-sm]'); if (b) setStageMode(b.dataset.sm); });
    $('#b-lite').addEventListener('click', function () {
      S.lite = !S.lite; $('#b-lite').classList.toggle('on', S.lite);
      $('#b-lite').textContent = S.lite ? '⚡ 省电模式 · 开' : '⚡ 省电模式';
      applyAllStages();
    });
    $('#bgs').addEventListener('click', function (e) { var b = e.target.closest('[data-bg]'); if (!b) return; S.bg = b.dataset.bg; renderBgs(); applyAllStages(); });
  }

