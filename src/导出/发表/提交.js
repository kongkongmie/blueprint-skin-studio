  function openPublish(kind) {
    var m = $('#m-publish');
    if (IS_FILE) {
      $('#pub-online').textContent = ONLINE + '/studio'; $('#pub-online').href = ONLINE + '/studio';
      $('#pub-online-btn').href = ONLINE + '/studio';
      pubState('off'); m.classList.add('on'); return;
    }
    // 新发表时跟着现在做的这边走；已经选过双配套的就还是双配套
    var next = kind || (PUB.editId || PUB.kind === 'duo' ? PUB.kind : S.kind === 'theme' ? 'tavern' : 'blueprint');
    if (!pubReady(next)) { if (!PUB.editId) PUB.kind = ''; return; }
    PUB.kind = next;
    if (PUB.last && !PUB.editId) { PUB.last = null; }
    pubState('form'); pubShowErr('');
    if (!BR.win || BR.win.closed) {   // 必须在点击里同步打开，否则会被浏览器拦
      BR.user = undefined; brSetUser(undefined);
      if (!brOpen()) pubShowErr('浏览器拦截了登录小窗：请允许本页弹出窗口后，再点「发表」。');
    }
    var sig = pubSig();
    if (!$('#pub-summary').value && !PUB.editId && pubHas('blueprint')) $('#pub-summary').value = Array.from(S.pack.description || '').slice(0, 80).join('');
    pubFillHead(); pubCounters();
    var sigChanged = PUB.sig && PUB.sig !== sig;
    PUB.sig = sig;
    m.classList.add('on');
    var before = PUB.items.slice();
    if (!PUB.editId) pubSyncAuto();
    PUB.items.forEach(function (it) {
      if (it.auto && before.indexOf(it) >= 0 && (it.state !== 'ready' || (sigChanged && it.kind === 'new'))) pubGen(it);
    });
    pubRenderList();
  }
  function closePublish() {
    $('#m-publish').classList.remove('on');
    if (PUB.items.some(function (i) { return i.state === 'loading'; })) { PUB.epoch++; shareSeq++; }
  }
  function pubResetAll() {
    PUB.items.forEach(pubDropItem); PUB.items = []; PUB.kind = ''; PUB.script = null; PUB.editId = ''; PUB.sig = '';
    $('#pub-summary').value = ''; $('#pub-tags').value = ''; $('#pub-intro').value = '';
  }

  async function pubAddFiles(files, replaceIdx) {
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return;
    var errs = [];
    for (var i = 0; i < list.length; i++) {
      var f = list[i], target;
      if (replaceIdx >= 0 && PUB.items[replaceIdx]) target = PUB.items[replaceIdx];
      else {
        if (PUB.items.length >= PUB_MAX_IMG) { errs.push('最多 ' + PUB_MAX_IMG + ' 张，多余的没加'); break; }
        target = pubNewItem({ caption: '', state: 'loading', step: '转码中…' });
        PUB.items.push(target); pubRenderList();
      }
      try {
        if (!/^image\//.test(f.type)) throw new Error('「' + f.name + '」不是图片');
        var enc = await pubEncode(f);
        target.auto = '';
        pubSetItemImage(target, enc);
        if (!target.caption && replaceIdx < 0) target.caption = '';
      } catch (e) {
        errs.push(e.message || String(e));
        if (replaceIdx < 0) { PUB.items = PUB.items.filter(function (x) { return x !== target; }); }
        else target.state = 'ready';
      }
      pubRenderList();
      if (replaceIdx >= 0) break;
    }
    if (errs.length) toast(errs[0], 'err');
  }

  function pubMeta() {
    var summary = $('#pub-summary').value.trim(), intro = $('#pub-intro').value, tags = pubTags($('#pub-tags').value);
    if (Array.from(summary).length > 80) return { err: '一句话简介最多 80 字' };
    if (Array.from(intro).length > 2000) return { err: '详细介绍最多 2000 字' };
    if (tags.length > 6) return { err: '标签最多 6 个' };
    var long = tags.filter(function (t) { return Array.from(t).length > 12; })[0];
    if (long) return { err: '标签「' + long + '」超过 12 字' };
    if (!PUB.items.length) return { err: '至少要有 1 张图片' };
    if (PUB.items.length > PUB_MAX_IMG) return { err: '最多 ' + PUB_MAX_IMG + ' 张图片' };
    if (PUB.items.some(function (i) { return i.state !== 'ready'; })) return { err: '还有图片没生成好，请稍等或删掉失败的图' };
    if (pubTotalBytes() > 20 * 1048576) return { err: '新图合计超过 20 MB，请删掉几张' };
    return { summary: summary, intro: intro, tags: tags };
  }
  async function pubSubmit() {
    if (PUB.busy) return;
    pubShowErr('');
    if (!pubReady(PUB.kind)) { closePublish(); return; }
    var m = pubMeta();
    if (m.err) { pubShowErr(m.err); return; }
    var json = pubHas('blueprint') ? packJson() : '', themeJson = pubWithTheme() ? pubThemeJson() : '';
    if (new Blob([json]).size > 256 * 1024) { pubShowErr('皮肤 JSON 超过 256 KB，广场放不下，请精简内嵌素材'); return; }
    if (new Blob([themeJson]).size > 4 * 1048576) { pubShowErr('酒馆主题超过 4 MB，广场放不下，换小一点的壁纸再试'); return; }
    var who = pubName();
    var meta = { summary: m.summary, intro: m.intro, tags: m.tags, captions: PUB.items.map(function (i) { return (i.caption || '').trim().slice(0, 40); }) };
    if (PUB.kind === 'tavern') meta.author = who.author;
    if (PUB.kind === 'duo') meta.imageParts = PUB.items.map(function (i) { return i.part; });
    var fileIdx = 0;
    if (PUB.editId) {
      meta.parts = [].concat(json ? 'skin' : [], themeJson ? 'theme' : [], PUB.kind === 'duo' && PUB.script ? 'script' : []);
      meta.images = PUB.items.map(function (it) {
        var cap = (it.caption || '').trim().slice(0, 40), part = PUB.kind === 'duo' ? it.part || 'blueprint' : '';
        if (it.kind === 'keep') return { keep: it.key, caption: cap, part: part };
        return { file: 'image' + (fileIdx++), caption: cap, part: part };
      });
      fileIdx = 0;
    }
    var images = [];
    PUB.items.forEach(function (it) { if (it.kind === 'new') images.push({ field: 'image' + (fileIdx++), blob: it.blob }); });
    if (!BR.win || BR.win.closed) {   // 还在点击调用栈里：同步重开小窗
      if (!brOpen()) { pubShowErr('浏览器拦截了登录小窗：请允许本页弹出窗口后重试。'); return; }
    }
    PUB.busy = true; $('#pub-go').disabled = true; $('#pub-go').textContent = PUB.editId ? '更新中…' : '发表中…';
    try {
      var res = await brRequest({ type: 'bss-publish', id: PUB.editId || '', meta: meta, skin: json && new Blob([json], { type: 'application/json' }), theme: themeJson && new Blob([themeJson], { type: 'application/json' }), script: PUB.kind === 'duo' && PUB.script && PUB.script.blob || '', images: images });
      var data = res.data;
      if (!res.ok) { if (res.login || res.status === 401) brSetUser(null); throw new Error(res.error || ('服务器返回 ' + res.status)); }
      var id = PUB.editId || data.id;
      PUB.last = { id: id };
      $('#pub-done-msg').textContent = (PUB.editId ? '已更新「' : '已发表「') + who.name + '」';
      $('#pub-see').href = pubHref('?id=' + encodeURIComponent(id));
      var wasEdit = !!PUB.editId;
      pubResetAll(); pubRenderList();
      pubState('done');
      if (wasEdit) history.replaceState(null, '', location.pathname);
    } catch (e) {
      pubShowErr('发表失败：' + (e && e.message || e));
    } finally {
      PUB.busy = false; $('#pub-go').textContent = PUB.editId ? '💾 更新' : '🚀 发表'; pubUpdateSum();
    }
  }

  function loadPackQuiet(text) { return importText(text, '广场'); }
  // ?edit=<id>：必须点一下才能开登录小窗（浏览器拦截非点击弹窗），所以先停在「连接账号」页
  function pubConnErr(msg) { var e = $('#pub-conn-err'); e.textContent = msg || ''; e.hidden = !msg; }
  async function pubEditConnect(editId) {
    if (!brOpen()) { pubConnErr('浏览器拦截了小窗：请允许本页弹出窗口后再点一次。'); return; }
    pubConnErr('');
    $('#pub-conn-btn').disabled = true;
    try {
      var res = await brRequest({ type: 'bss-detail', id: editId });
      if (!res.ok) throw new Error(res.error || '没有找到这个皮肤');
      if (!res.mine) throw new Error('这套皮肤不是当前登录的 Discord 账号发表的，不能修改。');
      var detail = res.data;
      await pubLoadParts(detail);
      pubResetAll();
      PUB.editId = editId; PUB.kind = detail.kind;
      var script = detail.parts.filter(function (p) { return p.part === 'script'; })[0];
      if (script) PUB.script = { keep: true, name: script.name };
      $('#pub-summary').value = detail.summary || ''; $('#pub-tags').value = (detail.tags || []).join('，'); $('#pub-intro').value = detail.intro || '';
      PUB.items = (detail.images || []).map(function (im) {
        return pubNewItem({ kind: 'keep', key: im.key, url: HOME_ORIGIN + im.url, w: im.w, h: im.h, caption: im.caption || '', part: im.part || 'blueprint' });
      });
      openPublish();
    } catch (e) { pubConnErr('载入失败：' + (e && e.message || e)); }
    finally { $('#pub-conn-btn').disabled = false; }
  }
  async function bootFromUrl() {
    var q = new URLSearchParams(location.search), skinId = q.get('skin'), editId = q.get('edit');
    try {
      if (IS_FILE) return;
      if (editId) {
        if (!/^[a-z2-7]{10}$/.test(editId)) { toast('?edit= 的皮肤 id 不对', 'err'); return; }
        pubState('conn'); pubConnErr(''); $('#m-publish').classList.add('on');
        $('#pub-conn-btn').onclick = function () { pubEditConnect(editId); };
      } else if (skinId) {
        var found = JSON.parse(await pubFetchText(BASE + '/api/skins/' + encodeURIComponent(skinId)));
        await pubLoadParts(found);
        toast('已载入广场皮肤「' + found.name + '」，可以二改了' + (found.skinUrl && found.themeUrl ? '。酒馆那一半在顶上「酒馆」里' : ''), 'ok');
      }
    } catch (e) { toast('载入广场皮肤失败：' + (e && e.message || e), 'err'); }
  }
