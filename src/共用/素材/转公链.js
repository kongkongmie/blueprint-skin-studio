  /* ---- V1.7.3 一键转公链：本地图经蓝乐园小窗传到皮肤广场的存储（Cloudflare KV），换回 https 公链 ---- */
  var CLOUD = { busy: false, msg: '' };
  var CLOUD_MAX = 600 * 1024;
  function localRefs() {
    var out = [];
    ASSETS.forEach(function (a) { if (!a.path || a.font) return; var u = getPath(S.pack.assets, a.path); if (isLocal(u) && S.local[localKey(u)] && out.indexOf(u) < 0) out.push(u); });
    stickers().forEach(function (st) { if (isLocal(st.url) && S.local[localKey(st.url)] && out.indexOf(st.url) < 0) out.push(st.url); });
    return out;
  }
  function renderCloud() {
    var n = localRefs().length;
    ['#cloud-d', '#cloud-f'].forEach(function (id) {
      var el = $(id); if (!el) return;
      el.hidden = !n && !CLOUD.busy;
      if (el.hidden) { el.innerHTML = ''; return; }
      el.innerHTML = '<div class="cloud-t"><b>' + (CLOUD.busy ? '正在上传' + CLOUD.msg + '…' : '有 ' + n + ' 张本地图还不是公链') + '</b>' +
        '<small>两种做法任选：贴你自己图床的 https 链接；或者一键存到蓝乐园换公链（要登录 Discord，每张 ≤ 600 KB，每人每天 30 张）。</small></div>' +
        '<button type="button" class="btn sm pri" data-cloud-go' + (CLOUD.busy ? ' disabled' : '') + '>☁ 一键转公链</button>' +
        '<p class="cloud-warn">蓝乐园是免费空间，满了或者不合适的图可能会被清理。原图请自己留好一份，皮肤包也记得导出保存。</p>';
    });
  }
  async function cloudGo() {
    if (CLOUD.busy) return;
    var refs = localRefs();
    if (!refs.length) { toast('没有需要转的本地图'); return; }
    if (!BR.win || BR.win.closed) { BR.user = undefined; if (!brOpen()) { toast('浏览器拦住了登录小窗：请允许本页弹出窗口后再点', 'err'); return; } }
    CLOUD.busy = true;
    var done = 0, fail = [];
    for (var i = 0; i < refs.length; i++) {
      var u = refs[i];
      CLOUD.msg = '（' + (i + 1) + ' / ' + refs.length + '）'; renderCloud();
      try {
        var blob = await (await fetch(S.local[localKey(u)])).blob();
        if (!/^image\/(png|webp|jpeg)$/.test(blob.type)) throw new Error('动图和 SVG 请用你自己的图床');
        if (blob.size > CLOUD_MAX) throw new Error('超过 600 KB');
        var res = await brRequest({ type: 'bss-asset', rid: String(i), blob: blob });
        if (!res.ok) throw new Error(res.error || '上传失败');
        var nu = res.data && res.data.url;
        if (!nu) throw new Error('没拿到公链');
        snapshot();
        ASSETS.forEach(function (a) { if (a.path && getPath(S.pack.assets, a.path) === u) setPath(S.pack.assets, a.path, nu); });
        stickers().forEach(function (st) { if (st.url === u) st.url = nu; });
        done++;
        CLOUD.busy = false; update(); CLOUD.busy = true;
      } catch (e) {
        fail.push(localName(u) + '：' + e.message);
        if (/小窗被关掉|等待太久|太频繁/.test(e.message)) break;
      }
    }
    CLOUD.busy = false; CLOUD.msg = ''; renderCloud();
    if (fail.length) toast((done ? '转好 ' + done + ' 张；' : '') + '没转成：' + fail.join('；'), 'err');
    else toast('已转好 ' + done + ' 张公链。原图自己留一份，蓝乐园的空间满了可能会清理', 'ok');
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-cloud-go]')) cloudGo(); });

