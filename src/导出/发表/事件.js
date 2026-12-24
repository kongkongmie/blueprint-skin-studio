  function bindPublish() {
    var gl = $('#b-gallery'); gl.href = BASE;
    $('#pub-login').addEventListener('click', function () {
      if (!brOpen(BASE.replace(/\/skins$/, '') + '/login?next=' + encodeURIComponent('/skins/bridge'))) pubShowErr('浏览器拦截了登录小窗：请允许本页弹出窗口后重试。');
    });
    $('#b-publish').addEventListener('click', function () { openPublish(); });
    $('#t-publish').addEventListener('click', function () { openPublish(); });
    $('#pub-kind').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pubSetKind(b.dataset.pk); });
    $('#pub-script-pick').addEventListener('click', function () { $('#pub-script-file').click(); });
    $('#pub-script-file').addEventListener('change', function (e) { var f = e.target.files[0]; e.target.value = ''; if (f) pubPickScript(f); });
    $('#pub-script-del').addEventListener('click', function () { pubSetScript(null); });
    $('#m-publish').addEventListener('click', function (e) { if (e.target === e.currentTarget || e.target.closest('[data-close]')) closePublish(); });
    $('#pub-summary').addEventListener('input', pubCounters);
    $('#pub-intro').addEventListener('input', pubCounters);
    $('#pub-go').addEventListener('click', pubSubmit);
    $('#pub-add').addEventListener('click', function () { $('#pub-file').click(); });
    $('#pub-file').addEventListener('change', function (e) { var fs = e.target.files; pubAddFiles(fs, -1); e.target.value = ''; });
    $('#pub-file-one').addEventListener('change', function (e) { var fs = e.target.files, i = PUB.replaceIdx; PUB.replaceIdx = -1; pubAddFiles(fs, i); e.target.value = ''; });
    $('#pub-regen-all').addEventListener('click', function () {
      var shots = pubWant();
      if (PUB.items.length + shots.length > PUB_MAX_IMG) { toast('图片位不够，先删掉几张再生成', 'err'); return; }
      shots.forEach(pubAddAuto);
    });
    $('#pub-imgs').addEventListener('input', function (e) {
      var c = e.target.closest('[data-cap]'); if (!c) return;
      var it = PUB.items.filter(function (x) { return String(x.id) === c.dataset.cap; })[0]; if (it) it.caption = c.value;
    });
    var dragCid = '';
    function pubClearDrag() { document.querySelectorAll('#pub-imgs .drag,#pub-imgs .over').forEach(function (x) { x.classList.remove('drag', 'over'); }); }
    $('#pub-imgs').addEventListener('dragstart', function (e) {
      var c = e.target.closest && e.target.closest('[data-cid]'); if (!c || (e.target.closest && e.target.closest('input'))) return;
      dragCid = c.dataset.cid; c.classList.add('drag');
      try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragCid); } catch (_) {}
    });
    $('#pub-imgs').addEventListener('dragover', function (e) {
      if (!dragCid) return; var c = e.target.closest('[data-cid]'); if (!c) return;
      e.preventDefault();
      document.querySelectorAll('#pub-imgs .over').forEach(function (x) { if (x !== c) x.classList.remove('over'); });
      if (c.dataset.cid !== dragCid) c.classList.add('over');
    });
    $('#pub-imgs').addEventListener('drop', function (e) {
      if (!dragCid) return; e.preventDefault(); var c = e.target.closest('[data-cid]');
      var from = PUB.items.findIndex(function (x) { return String(x.id) === dragCid; });
      var to = c ? PUB.items.findIndex(function (x) { return String(x.id) === c.dataset.cid; }) : -1;
      dragCid = ''; pubClearDrag();
      if (from >= 0 && to >= 0 && from !== to) { PUB.items.splice(to, 0, PUB.items.splice(from, 1)[0]); pubRenderList(); }
    });
    $('#pub-imgs').addEventListener('dragend', function () { dragCid = ''; pubClearDrag(); });
    $('#pub-imgs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-pa]'); if (!b) return;
      var cid = b.closest('[data-cid]').dataset.cid;
      var i = PUB.items.findIndex(function (x) { return String(x.id) === cid; }); if (i < 0) return;
      var act = b.dataset.pa, it = PUB.items[i];
      if (act === 'part') { it.part = it.part === 'tavern' ? 'blueprint' : 'tavern'; }
      else if (act === 'cover' && i > 0) { PUB.items.unshift(PUB.items.splice(i, 1)[0]); }
      else if (act === 'up' && i > 0) { PUB.items.splice(i - 1, 0, PUB.items.splice(i, 1)[0]); }
      else if (act === 'down' && i < PUB.items.length - 1) { PUB.items.splice(i + 1, 0, PUB.items.splice(i, 1)[0]); }
      else if (act === 'del') { pubDropItem(it); PUB.items.splice(i, 1); }
      else if (act === 'regen') { pubGen(it); return; }
      else if (act === 'rep') { PUB.replaceIdx = i; $('#pub-file-one').click(); return; }
      pubRenderList();
    });
  }

