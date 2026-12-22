  /* ---- V1.7.6 我传过的图：经蓝乐园小窗列出 / 删除自己存过的图 ---- */
  var GAL = { items: [], delArm: '' };
  function galRender(msg) {
    var g = $('#gal-grid');
    if (msg) { g.innerHTML = '<div class="gal-empty">' + esc(msg) + '</div>'; return; }
    if (!GAL.items.length) { g.innerHTML = '<div class="gal-empty">还没有传过图。本地图贴上以后，点「☁ 一键转公链」就会存到这里。</div>'; return; }
    var canSwap = S.tab === 'f' && S.stk >= 0 && stickers()[S.stk];
    g.innerHTML = GAL.items.map(function (it) {
      return '<div class="gal-it" data-key="' + esc(it.key) + '"><div class="ph"><img src="' + esc(it.url) + '" alt="" loading="lazy" decoding="async"></div>' +
        '<small>' + (it.bytes ? fmtBytes(it.bytes) : '') + (it.w ? ' · ' + it.w + '×' + it.h : '') + (it.createdAt ? ' · ' + new Date(it.createdAt).toLocaleDateString() : '') + '</small>' +
        '<div class="acts"><button class="btn sm pri" data-gal="stk">贴成贴纸</button>' + (canSwap ? '<button class="btn sm" data-gal="swap">换掉选中的</button>' : '') +
        '<button class="btn sm" data-gal="copy">复制链接</button><button class="btn sm ghost" data-gal="del">' + (GAL.delArm === it.key ? '再点一次删除' : '删除') + '</button></div></div>';
    }).join('');
  }
  async function galLoad() {
    if (!BR.win || BR.win.closed) { BR.user = undefined; if (!brOpen()) { galRender('浏览器拦住了登录小窗：请允许本页弹出窗口后再点「刷新」'); return; } }
    galRender('正在读取…（要在弹出的小窗里登录 Discord）');
    try {
      var r = await brRequest({ type: 'bss-assets' });
      if (!r.ok) { galRender(r.error || '读取失败'); return; }
      GAL.items = (r.data && r.data.items) || [];
      $('#gal-meta').textContent = GAL.items.length + ' 张 · 今天传了 ' + (r.data.today || 0) + ' / ' + (r.data.perDay || 30);
      galRender();
    } catch (e) { galRender(e.message); }
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    if (e.target.closest('[data-gal-open]')) { GAL.delArm = ''; $('#m-gal').classList.add('on'); galLoad(); return; }
    if (e.target.closest('#gal-reload')) { galLoad(); return; }
    var b = e.target.closest('[data-gal]'); if (!b) return;
    var key = b.closest('.gal-it').dataset.key, it = GAL.items.find(function (x) { return x.key === key; }); if (!it) return;
    var act = b.dataset.gal;
    if (act === 'stk') { if (S.tab !== 'f') setTab('f'); addSticker(it.url); $('#m-gal').classList.remove('on'); toast('贴好了，在右边拖到想要的位置', 'ok'); }
    else if (act === 'swap') { var st = stickers()[S.stk]; if (st) { snapshot(); st.url = it.url; update(); toast('换好了', 'ok'); $('#m-gal').classList.remove('on'); } }
    else if (act === 'copy') { (navigator.clipboard ? navigator.clipboard.writeText(it.url) : Promise.reject()).then(function () { toast('链接已复制', 'ok'); }, function () { window.prompt('复制这个链接', it.url); }); }
    else if (act === 'del') {
      if (GAL.delArm !== key) { GAL.delArm = key; galRender(); return; }
      GAL.delArm = ''; b.disabled = true;
      brRequest({ type: 'bss-asset-del', key: key }).then(function (r) {
        if (!r.ok) { toast(r.error || '删除失败', 'err'); galRender(); return; }
        GAL.items = GAL.items.filter(function (x) { return x.key !== key; }); galRender(); toast('删掉了。用了这张图的皮肤会显示不出来', 'ok');
      }, function (err) { toast(err.message, 'err'); galRender(); });
    }
  });

