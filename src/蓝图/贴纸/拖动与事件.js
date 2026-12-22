  function wireStageStickers(st) {
    var doc = st.fr.contentDocument, drag = null;
    var stIdx = function (el) { return Number(el.dataset.raw); };
    doc.addEventListener('pointerdown', function (e) {
      if (S.tab !== 'f') return;
      var hd = e.target.closest('#stk-handle'), sel = doc.querySelector('#fruit-heart-v6 .fh-stk.sel'), el = hd ? sel : e.target.closest('.fh-stk');
      if (!el && sel && (sel.dataset.z === 'mid' || sel.dataset.z === 'under')) {   // 夹层 / 垫底的贴纸被文字盖着：点在它的蓝框里也能拖
        var sr = sel.getBoundingClientRect();
        if (e.clientX >= sr.left && e.clientX <= sr.right && e.clientY >= sr.top && e.clientY <= sr.bottom) el = sel;
      }
      if (!el) return;
      doc.documentElement.classList.add('stk-drag');
      e.preventDefault(); e.stopPropagation();
      var i = stIdx(el); if (S.stk !== i) { S.stk = i; doc.querySelectorAll('.fh-stk').forEach(function (x) { x.classList.toggle('sel', x === el); }); renderStkPanel(); placeHandle(st); }
      var r = el.getBoundingClientRect();
      drag = { el: el, i: i, resize: !!hd, sx: e.clientX, sy: e.clientY, cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: el.offsetWidth, h: el.offsetHeight, moved: false };
      try { (hd || el).setPointerCapture(e.pointerId); } catch (_) {}
    }, true);
    doc.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy; if (Math.abs(dx) + Math.abs(dy) > 2) drag.moved = true;
      if (drag.resize) drag.el.style.width = Math.max(12, drag.w + dx) + 'px'; else drag.el.style.translate = dx + 'px ' + dy + 'px';
      placeHandle(st);
    }, true);
    var end = function (e) {
      doc.documentElement.classList.remove('stk-drag');
      if (!drag) return;
      var d = drag; drag = null; if (!d.moved) return;
      var dx = e.clientX - d.sx, dy = e.clientY - d.sy, sticker = stickers()[d.i]; if (!sticker) return;
      snapshot();
      if (d.resize) {
        var ar = anchorEl(doc, sticker.anchor, sticker.sec).getBoundingClientRect();
        sticker.w = Math.round(Math.max(2, Math.min(100, Math.max(12, d.w + dx) / ar.width * 100)) * 100) / 100;
      } else {
        var pl = stkPlace(doc, d.cx + dx, d.cy + dy, d.w, d.h, sticker.anchor === 'main' ? 'main' : '', sticker.sec);
        sticker.anchor = pl.anchor; sticker.corner = pl.corner; sticker.x = pl.x; sticker.y = pl.y; sticker.w = pl.w; if (pl.sec) sticker.sec = pl.sec; else delete sticker.sec;
      }
      update();
    };
    doc.addEventListener('pointerup', end, true); doc.addEventListener('pointercancel', end, true);
    doc.addEventListener('scroll', function () { placeHandle(st); }, true);
    doc.addEventListener('keydown', stkKeys, true);
    // 从电脑拖图片 / 从网页拖图片链接到面板上
    doc.addEventListener('dragover', function (e) { if (!stageShell(doc)) return; e.preventDefault(); doc.documentElement.classList.add('stk-drop'); }, true);
    doc.addEventListener('dragleave', function (e) { if (!e.relatedTarget) doc.documentElement.classList.remove('stk-drop'); }, true);
    doc.addEventListener('drop', function (e) {
      doc.documentElement.classList.remove('stk-drop');
      var dt = e.dataTransfer; if (!dt) return;
      e.preventDefault(); e.stopPropagation();
      var at = { doc: doc, x: e.clientX, y: e.clientY };
      if (S.tab !== 'f') setTab('f');
      var files = Array.prototype.slice.call(dt.files || []).filter(function (f) { return /^image\//.test(f.type); });
      if (files.length) { files.slice(0, 6).forEach(function (f, k) { addLocalSticker(f, { doc: doc, x: at.x + k * 24, y: at.y + k * 24 }); }); return; }
      var text = (dt.getData('text/uri-list') || dt.getData('text/plain') || '').split(/\s+/)[0];
      if (Core.cleanUrl(text)) { addSticker(text, at); toast('已贴上', 'ok'); }
      else toast('拖进来的不是图片文件，也不是 https 图片链接', 'err');
    }, true);
  }
  function stkKeys(e) {
    if (S.tab !== 'f' || S.stk < 0 || !stickers()[S.stk]) return;
    var t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    var st = stickers()[S.stk];
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delSticker(S.stk); }
    else if ((e.ctrlKey || e.metaKey) && /^d$/i.test(e.key)) { e.preventDefault(); dupSticker(S.stk); }
    else if (/^Arrow/.test(e.key)) {
      e.preventDefault(); markEdit();
      var k = e.shiftKey ? 2 : 0.5, left = st.corner[1] === 'l', top = st.corner[0] === 't';
      if (e.key === 'ArrowLeft') st.x += left ? -k : k; if (e.key === 'ArrowRight') st.x += left ? k : -k;
      if (e.key === 'ArrowUp') st.y += top ? -k : k; if (e.key === 'ArrowDown') st.y += top ? k : -k;
      if (st.anchor === 'main' && /^Arrow(Up|Down)$/.test(e.key)) st.y += (e.key === 'ArrowUp' ? -1 : 1) * (e.shiftKey ? 10 : 2) - (e.key === 'ArrowUp' ? -k : k);   // 内容贴纸的 y 是像素
      st.x = Math.max(-30, Math.min(130, Math.round(st.x * 100) / 100)); st.y = st.anchor === 'main' ? Math.max(-200, Math.min(6000, Math.round(st.y))) : Math.max(-30, Math.min(130, Math.round(st.y * 100) / 100)); update();
    }
  }
  function bindStickers() {
    var pane = $('[data-pane="f"]');
    $('#stk-add').addEventListener('click', function () {
      var u = $('#stk-url').value.trim();
      if (!Core.cleanUrl(u)) { toast(urlState(u)[1] || '先贴一个 https 图片链接', 'err'); return; }
      addSticker(u); $('#stk-url').value = '';
    });
    $('#stk-url').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#stk-add').click(); });
    var pickImg = function (cb) { var f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.onchange = function () { if (f.files && f.files[0]) cb(f.files[0]); }; f.click(); };
    $('#stk-local').addEventListener('click', function () { pickImg(function (file) { addLocalSticker(file); }); });
    $('#stk-pw').addEventListener('click', function (e) {
      var b = e.target.closest('[data-w]'); if (!b) return;
      $$('#stk-pw button').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('#stage').classList.remove('w390', 'w620'); if (b.dataset.w) $('#stage').classList.add('w' + b.dataset.w);
      setTimeout(function () { ['day', 'night'].forEach(function (m) { if (STAGES[m].ready) placeHandle(STAGES[m]); }); }, 80);
    });
    pane.addEventListener('click', function (e) {
      var it = e.target.closest('[data-stki]'); if (it) { S.stk = Number(it.dataset.stki); update(); return; }
      var sg = e.target.closest('[data-stkseg] [data-v]');
      if (sg) {
        var key = sg.closest('[data-stkseg]').dataset.stkseg, v = sg.dataset.v, i = S.stk;
        stkCommit(i, function (st) {
          if ((key === 'anchor' && st.anchor !== v) || (key === 'sec' && (st.sec || '') !== v)) {   // 换锚点 / 换跟着的那一块：按现在看到的位置换算，贴纸不跳
            var stage = STAGES[S.stage === 'night' ? 'night' : 'day'], doc = stage.fr.contentDocument, el = doc.querySelector('#fruit-heart-v6 .fh-stk.sel');
            if (el) { var r = el.getBoundingClientRect(), pl = stkPlace(doc, r.left + r.width / 2, r.top + r.height / 2, el.offsetWidth, el.offsetHeight, key === 'sec' ? 'main' : v, key === 'sec' ? v : ''); st.corner = pl.corner; st.x = pl.x; st.y = pl.y; st.w = pl.w; }
            else if (key === 'sec') toast('切到首页再换，位置会按眼前看到的换算', 'err');
          }
          if (key === 'sec') { if (v) st.sec = v; else delete st.sec; }
          else { st[key] = v; if (key === 'anchor') delete st.sec; }
        });
        return;
      }
      var a = e.target.closest('[data-stka]'); if (!a) return;
      var i = S.stk, list = stickers();
      if (a.dataset.stka === 'dup') dupSticker(i);
      else if (a.dataset.stka === 'del') delSticker(i);
      else { var j = a.dataset.stka === 'up' ? i + 1 : i - 1; if (j < 0 || j >= list.length) return; snapshot(); list.splice(j, 0, list.splice(i, 1)[0]); S.stk = j; update(); }
      if (e.target.id === 'stk-relocal') return;
    });
    pane.addEventListener('click', function (e) { if (e.target.id === 'stk-relocal') pickImg(function (file) { var i = S.stk; shrinkImage(file, 'sticker').then(function (small) { stkCommit(i, function (st) { st.url = localFileUrl(small, 'stk' + Date.now().toString(36) + (stkSeq++)); }); toast('已换图' + shrinkNote(file, small), 'ok'); }, function (er) { toast(er.message, 'err'); }); }); });
    pane.addEventListener('input', function (e) {
      var t = e.target, st = stickers()[S.stk]; if (!st) return;
      if (t.id === 'stk-u') { markEdit(); st.url = t.value.trim(); update(); }
      else if (t.dataset.stkr) { markEdit(); st[t.dataset.stkr] = Number(t.value); update(); }
    });
    pane.addEventListener('change', function (e) { if (e.target.id === 'stk-flip') stkCommit(S.stk, function (st) { st.flip = e.target.checked; }); });
    document.addEventListener('keydown', stkKeys);
  }

