  /* ---------------- V1.6.3 自由贴纸 ---------------- */
  S.stk = -1;   // 选中的是 S.pack.stickers 里的第几张
  var STK_MAX = 24;
  function stickers() { if (!Array.isArray(S.pack.stickers)) S.pack.stickers = []; return S.pack.stickers; }
  // 引擎会丢掉链接无效的贴纸，data-stk 是规范化后的序号；这里换算回原数组下标
  function stkValidIdx() { var out = []; stickers().forEach(function (st, i) { if (out.length < STK_MAX && Core.cleanUrl(st.url)) out.push(i); }); return out; }
  function stkProblems() { return stickers().map(function (st, i) { return [i, urlState(st.url)]; }).filter(function (x) { return x[1][0] !== 'ok'; }); }
  function stkSub(html) { return String(html || '').replace(/https:\/\/bp-local\.invalid\/[^"')\s]+/g, function (u) { return S.local[localKey(u)] || 'about:blank'; }); }
  function stageShell(doc) { return doc && doc.querySelector('#fruit-heart-v6 .fh-shell'); }
  function anchorEl(doc, anchor, sec) { var sh = stageShell(doc); return !sh ? null : anchor === 'header' ? sh.querySelector('.fh-header') : anchor === 'nav' ? sh.querySelector('.fh-bottom-nav') : anchor === 'main' ? (sec && sh.querySelector('.fh-main [data-stk-sec="' + sec + '"]')) || sh.querySelector('.fh-main') : sh; }
  // V1.7.7 「内容」贴纸可以跟着首页某一块（主脑 V1.6.9 起）：工具箱换分页、卡片展开收起，它都跟着那一块走
  var STK_SECS = [['', '内容顶端'], ['toolbox', '工具箱'], ['turn', '写作设置'], ['theatre', '小剧场'], ['nsfw', 'NSFW'], ['rest', '输出控制']];
  function renderStageStickers(st, skipEditMode) {
    var doc = st.fr.contentDocument, sh = stageShell(doc); if (!sh) return;
    sh.querySelectorAll('.fh-stk-layer').forEach(function (n) { n.remove(); });
    var p = previewPack(), map = stkValidIdx();
    ['shell', 'header', 'nav', 'main'].forEach(function (a) {
      if (a === 'main' && (st.panelPage || 'overview') !== 'overview') return;   // 「内容」贴纸只在首页
      var host = anchorEl(doc, a), html = stkSub(Core.stickerLayerHtml(p, a)); if (!host) return;
      if (html) host.insertAdjacentHTML('beforeend', html);
      if (a === 'main') host.querySelectorAll('[data-stk-sec]').forEach(function (sec) {
        var part = stkSub(Core.stickerLayerHtml(p, 'main', sec.dataset.stkSec)); if (part) sec.insertAdjacentHTML('afterbegin', part);
      });
    });
    sh.querySelectorAll('.fh-stk').forEach(function (img) { img.dataset.raw = map[Number(img.dataset.stk)]; img.dataset.z = (stickers()[Number(img.dataset.raw)] || {}).z || 'over'; img.classList.toggle('sel', !skipEditMode && Number(img.dataset.raw) === S.stk); });
    if (skipEditMode) {
      doc.documentElement.classList.remove('stk-edit', 'stk-drop');
      return;
    }
    if (!doc.getElementById('stk-edit-css')) {
      var css = doc.createElement('style'); css.id = 'stk-edit-css';
      // V1.7.3.1 编辑时夹层 / 垫底的贴纸保持真实层级（看得到效果），只有拖动那一下浮上来；选中的用一个蓝框标出范围
      css.textContent = 'html.stk-edit #fruit-heart-v6 .fh-stk{pointer-events:auto!important;cursor:move;outline:1px dashed #ffffffb0;outline-offset:1px;touch-action:none}' +
        'html.stk-edit #fruit-heart-v6 .fh-stk:not([data-z=mid]):not([data-z=under]),html.stk-drag #fruit-heart-v6 .fh-stk.sel{z-index:40!important}' +
        'html.stk-edit #fruit-heart-v6 .fh-stk.sel{outline:2px solid #3b82f6}' +
        '#stk-box{position:fixed;z-index:2147482999;pointer-events:none;border:1.5px dashed #3b82f6;border-radius:3px;display:none}html.stk-edit #stk-box.on{display:block}' +
        '#stk-handle{position:fixed;z-index:2147483000;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#3b82f6;border:2px solid #fff;box-shadow:0 1px 4px #0006;cursor:nwse-resize;display:none;touch-action:none}' +
        'html.stk-edit #stk-handle.on{display:block}html.stk-drop #fruit-heart-v6 .fh-shell{outline:3px dashed #3b82f6;outline-offset:-3px}';
      doc.head.appendChild(css);
      var hd = doc.createElement('div'); hd.id = 'stk-handle'; doc.body.appendChild(hd);
      var bx = doc.createElement('div'); bx.id = 'stk-box'; doc.body.appendChild(bx);
    }
    doc.documentElement.classList.toggle('stk-edit', S.tab === 'f');
    placeHandle(st);
  }
  function placeHandle(st) {
    var doc = st.fr.contentDocument, hd = doc && doc.getElementById('stk-handle'); if (!hd) return;
    var bx = doc.getElementById('stk-box');
    var el = doc.querySelector('#fruit-heart-v6 .fh-stk.sel');
    if (!el || S.tab !== 'f' || getComputedStyle(el).display === 'none') { hd.classList.remove('on'); if (bx) bx.classList.remove('on'); return; }
    var r = el.getBoundingClientRect(); hd.style.left = r.right + 'px'; hd.style.top = r.bottom + 'px'; hd.classList.add('on');
    if (bx) { var low = el.dataset.z === 'mid' || el.dataset.z === 'under'; bx.classList.toggle('on', low); if (low) { bx.style.left = r.left + 'px'; bx.style.top = r.top + 'px'; bx.style.width = r.width + 'px'; bx.style.height = r.height + 'px'; } }
  }
  // 屏幕上一点 → 吸附到哪个锚点的哪个角、偏多少（百分比）
  function stkPlace(doc, cx, cy, wPx, hPx, force, sec) {
    var sh = stageShell(doc), head = anchorEl(doc, 'header'), nav = anchorEl(doc, 'nav');
    // 中心落在顶栏 / 导航栏里、高度也放得下，才吸到它们身上（它们会裁掉露出去的部分）；否则吸在整块面板上
    var inside = function (el) { if (!el) return false; var r = el.getBoundingClientRect(); return cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom && hPx <= r.height * 1.15; };
    var anchor = force || (inside(head) ? 'header' : inside(nav) ? 'nav' : 'shell');
    var r = anchorEl(doc, anchor).getBoundingClientRect();
    if (anchor === 'main' && sec && anchorEl(doc, 'main', sec) !== anchorEl(doc, 'main')) {   // V1.7.7 跟着某一块：x 按那一块宽度 %，y 是离它顶端的像素
      var bk = anchorEl(doc, 'main', sec), br = bk.getBoundingClientRect(), bx = cx - br.left - bk.clientLeft, bl = bx <= bk.clientWidth - bx, rd3 = function (v) { return Math.round(v * 100) / 100; };
      return { anchor: 'main', sec: sec, corner: bl ? 'tl' : 'tr', x: rd3(Math.max(-30, Math.min(130, (bl ? bx : bk.clientWidth - bx) / bk.clientWidth * 100))),
        y: Math.round(Math.max(-200, Math.min(6000, cy - br.top - bk.clientTop))), w: rd3(Math.max(2, Math.min(100, wPx / bk.clientWidth * 100))) };
    }
    if (anchor === 'main') {   // V1.7.5 跟着内容滚：x 按内容宽度 %，y 是离内容顶端的像素（含已经滚过的）
      var mn = anchorEl(doc, 'main'), mx = cx - r.left - mn.clientLeft, ml = mx <= mn.clientWidth - mx, rd2 = function (v) { return Math.round(v * 100) / 100; };
      return { anchor: 'main', corner: ml ? 'tl' : 'tr', x: rd2(Math.max(-30, Math.min(130, (ml ? mx : mn.clientWidth - mx) / mn.clientWidth * 100))),
        y: Math.round(Math.max(-200, Math.min(6000, cy - r.top - mn.clientTop + mn.scrollTop))), w: rd2(Math.max(2, Math.min(100, wPx / mn.clientWidth * 100))) };
    }
    var left = cx - r.left <= r.right - cx, top = cy - r.top <= r.bottom - cy, rd = function (v) { return Math.round(v * 100) / 100; };
    return { anchor: anchor, corner: (top ? 't' : 'b') + (left ? 'l' : 'r'),
      x: rd(Math.max(-30, Math.min(130, (left ? cx - r.left : r.right - cx) / r.width * 100))),
      y: rd(Math.max(-30, Math.min(130, (top ? cy - r.top : r.bottom - cy) / r.height * 100))),
      w: rd(Math.max(2, Math.min(100, wPx / r.width * 100))) };
  }
  function addSticker(url, at) {
    if (stickers().length >= STK_MAX) { toast('贴纸最多 ' + STK_MAX + ' 张', 'err'); return; }
    snapshot();
    var st = { url: url, anchor: 'shell', corner: 'tl', x: 50, y: 40, w: 22, rot: 0, op: 1, z: 'over', flip: false, only: 'both' };
    if (!at) {   // 没指定位置：放在预览里眼下看得见的那块面板正中
      var stage = STAGES[S.stage === 'night' ? 'night' : 'day'], d = stage && stage.ready && stage.fr.contentDocument, sh = stageShell(d);
      if (sh) { var r = sh.getBoundingClientRect(), vh = d.defaultView.innerHeight, top = Math.max(r.top, 0), bot = Math.min(r.bottom, vh); at = { doc: d, x: r.left + r.width / 2, y: (top + bot) / 2 }; }
    }
    if (at) { var pl = stkPlace(at.doc, at.x, at.y, 72, 72); st.anchor = pl.anchor; st.corner = pl.corner; st.x = pl.x; st.y = pl.y; st.w = pl.w; }
    stickers().push(st); S.stk = stickers().length - 1; update();
  }
