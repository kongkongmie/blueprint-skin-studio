  /* ---- 发表中转小窗（bridge）客户端 ---- */
  var BR = { win: null, ready: false, user: undefined, req: null, timer: 0 };   // user: undefined 未连接 / null 未登录 / {name,avatarUrl,owner}
  function brOpen(url) {
    if (!url && BR.win && !BR.win.closed) { try { BR.win.focus(); } catch (_) {} return true; }
    BR.ready = false;
    BR.win = window.open(url || (BASE + '/bridge'), 'bss-bridge', 'width=460,height=640');
    return !!BR.win;
  }
  function brSend(msg) { if (BR.win && !BR.win.closed) BR.win.postMessage(msg, HOME_ORIGIN); }
  function brSetUser(u) {
    BR.user = u;
    var av = $('#pub-who-av'), nm = $('#pub-who-nm');
    if (u) { av.hidden = false; av.src = u.avatarUrl; nm.textContent = u.name; }
    else { av.hidden = true; nm.textContent = u === null ? '未登录' : '连接中…'; }
    $('#pub-go').hidden = u === null;
    $('#pub-login').hidden = u !== null;
    if (PUB.kind) pubKindUi();
    var er = $('#pub-err'); if (u && /登录 Discord/.test(er.textContent)) pubShowErr('');
  }
  function brWatch() {
    if (BR.timer) return;
    BR.timer = setInterval(function () {
      if (!BR.req) { clearInterval(BR.timer); BR.timer = 0; return; }
      var gone = !BR.win || BR.win.closed, late = Date.now() - BR.req.t0 > 10 * 60 * 1000;
      if (gone || late) { var r = BR.req; BR.req = null; r.reject(new Error(gone ? '登录小窗被关掉了，请重试' : '等待太久了，请重试')); }
    }, 500);
  }
  // 发请求给小窗；小窗没就绪 / 没登录时先挂着，等它发来 bss-ready 再（重）发
  function brRequest(msg) {
    return new Promise(function (resolve, reject) {
      if (BR.req) BR.req.reject(new Error('被新的请求取代了'));
      BR.req = { msg: msg, resolve: resolve, reject: reject, t0: Date.now() };
      if (BR.ready) brSend(msg);
      brWatch();
    });
  }
  window.addEventListener('message', function (ev) {
    if (ev.origin !== HOME_ORIGIN || !BR.win || ev.source !== BR.win) return;    // 只认蓝乐园中转页
    var d = ev.data;
    if (!d || typeof d !== 'object' || typeof d.type !== 'string') return;
    if (d.type === 'bss-ready') { BR.ready = true; brSetUser(d.user || null); if (BR.req) brSend(BR.req.msg); }
    else if (d.type === 'bss-me') brSetUser(d.user || null);
    else if (d.type === 'bss-need-login') { brSetUser(null); pubShowErr('请先在弹出的小窗里登录 Discord，登录后会自动继续。'); if (CLOUD.busy) toast('请先在弹出的小窗里登录 Discord，登录后会自动接着传', 'ok'); }
    else if ((d.type === 'bss-detail' || d.type === 'bss-result' || d.type === 'bss-asset' || d.type === 'bss-assets' || d.type === 'bss-asset-del') && BR.req) { var r = BR.req; BR.req = null; r.resolve(d); }
  });
  function pubHref(path) { return BASE + path; }

