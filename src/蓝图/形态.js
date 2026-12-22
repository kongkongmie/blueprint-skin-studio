  /* ---------------- V1.6.2 形态排版 ---------------- */
  var LOCAL_HOST = 'https://bp-local.invalid/';
  S.local = {};
  var TOP_PARTS = [['heading', '章节号与标题'], ['meta', '地点 · 天气 · CP'], ['tags', '标签'], ['quote', '题记'], ['voice', '心声批注'], ['en', '英文小句']];
  var TOP_HIDABLE = ['meta', 'tags', 'en'];
  function getPath(o, path) { return path.split('.').reduce(function (x, k) { return x == null ? undefined : x[k]; }, o); }
  function setPath(o, path, v) {
    var ks = path.split('.'), last = ks.pop();
    ks.reduce(function (x, k) { if (!x[k] || typeof x[k] !== 'object') x[k] = {}; return x[k]; }, o)[last] = v;
  }
  function ensureShape() {
    if (!S.pack.layout || !S.pack.assets) {
      var n = Core.normalizeSkinPack(Object.assign({}, S.pack, { name: S.pack.name || '占位', author: S.pack.author || '占位' }));
      if (!S.pack.layout) S.pack.layout = n.layout;
      if (!S.pack.assets) S.pack.assets = n.assets;
    }
  }
  function topOrder() { var o = S.pack.layout.top.order; return o && o.length ? o.slice() : TOP_PARTS.map(function (x) { return x[0]; }); }
  function syncShape() {
    ensureShape();
    var L = S.pack.layout;
    $$('[data-shape]').forEach(function (box) {
      var v = getPath(L, box.dataset.shape) || 'auto';
      $$('[data-v]', box).forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); });
    });
    var order = topOrder(), hide = L.top.hide || [];
    $('#top-order').innerHTML = order.map(function (k, i) {
      var label = TOP_PARTS.filter(function (x) { return x[0] === k; })[0][1], off = hide.indexOf(k) >= 0, can = TOP_HIDABLE.indexOf(k) >= 0;
      return '<li class="' + (off ? 'off' : '') + '" data-part="' + k + '"><span class="nm">' + esc(label) + '</span>' +
        (can ? '<label class="chk"><input type="checkbox" data-hide="' + k + '"' + (off ? '' : ' checked') + '> 显示</label>' : '') +
        '<button class="mv" data-mv="-1" title="往上挪"' + (i ? '' : ' disabled') + '>↑</button><button class="mv" data-mv="1" title="往下挪"' + (i < order.length - 1 ? '' : ' disabled') + '>↓</button></li>';
    }).join('');
  }
  function bindShape() {
    $('[data-pane="c"]').addEventListener('click', function (e) {
      var b = e.target.closest('[data-v]'), box = b && b.closest('[data-shape]');
      if (box) { snapshot(); setPath(S.pack.layout, box.dataset.shape, b.dataset.v); update(); return; }
      var mv = e.target.closest('[data-mv]');
      if (mv) {
        var li = mv.closest('li'), order = topOrder(), i = order.indexOf(li.dataset.part), j = i + Number(mv.dataset.mv);
        if (j < 0 || j >= order.length) return;
        snapshot(); order.splice(j, 0, order.splice(i, 1)[0]); S.pack.layout.top.order = order; update(); return;
      }
      if (e.target.closest('#top-reset')) { snapshot(); S.pack.layout.top.order = []; S.pack.layout.top.hide = []; update(); }
    });
    $('#top-order').addEventListener('change', function (e) {
      var c = e.target.closest('[data-hide]'); if (!c) return;
      snapshot();
      var hide = (S.pack.layout.top.hide || []).filter(function (k) { return k !== c.dataset.hide; });
      if (!c.checked) hide.push(c.dataset.hide);
      S.pack.layout.top.hide = hide; update();
    });
  }

