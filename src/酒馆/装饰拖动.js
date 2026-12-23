  /* ---------------- 预览里直接摆贴图：点中、拖动、拉大小；在「图标」页点图标就是选它 ---------------- */
  function hostEls(doc, key) { return key === 'screen' ? [doc.documentElement] : $$(HOSTS[key].el, doc); }
  function stickerRect(s, host) {
    var h = host.getBoundingClientRect(), box = turnedBox(s.w, srcRatio(s.src), s.rot);
    var at = function (side, near, far, start, size, own, off) { return side === near ? start + off : side === far ? start + size - own - off : start + (size - own) / 2 + off; };
    if (isTile(s)) return { x: h.left, y: at(s.ay, 'top', 'bottom', h.top, h.height, box.h, s.y), w: h.width, h: box.h };
    return { x: at(s.ax, 'left', 'right', h.left, h.width, box.w, s.x), y: at(s.ay, 'top', 'bottom', h.top, h.height, box.h, s.y), w: box.w, h: box.h };
  }
  function stickerAt(doc, x, y) {
    for (var i = S.theme.stickers.length - 1; i >= 0; i--) {
      var s = S.theme.stickers[i], hit = hostEls(doc, s.host).filter(function (el) { var r = stickerRect(s, el); return x >= r.x - 4 && x <= r.x + r.w + 4 && y >= r.y - 4 && y <= r.y + r.h + 4; })[0];
      if (hit) return { i: i, el: hit };
    }
    return null;
  }
  // 放手的地方离哪条边近，就从哪条边算
  function dropAt(s, r, host) {
    var h = host.getBoundingClientRect(), cx = (r.x + r.w / 2 - h.left) / h.width, cy = (r.y + r.h / 2 - h.top) / h.height;
    if (!isTile(s)) {
      s.ax = cx < .38 ? 'left' : cx > .62 ? 'right' : 'center';
      s.x = Math.round(s.ax === 'left' ? r.x - h.left : s.ax === 'right' ? h.right - r.x - r.w : r.x + r.w / 2 - h.left - h.width / 2);
    }
    s.ay = cy < .5 ? 'top' : 'bottom';
    s.y = Math.round(s.ay === 'top' ? r.y - h.top : h.bottom - r.y - r.h);
  }

  function wireDecor(st) {
    var doc = st.fr.contentDocument, pick = doc.createElement('div'), drag = null;
    pick.id = 'bss-pick'; pick.innerHTML = '<i></i>';
    doc.documentElement.appendChild(pick);
    doc.head.insertAdjacentHTML('beforeend', '<style>#bss-pick{position:fixed;z-index:99999;pointer-events:none;border:1.5px dashed #2f7bd6;border-radius:4px;box-shadow:0 0 0 1px #ffffffb0;box-sizing:border-box}#bss-pick[hidden]{display:none}#bss-pick i{position:absolute;right:-9px;bottom:-9px;width:18px;height:18px;border-radius:50%;background:#2f7bd6;border:2px solid #fff;pointer-events:auto;cursor:nwse-resize;touch-action:none}html.bss-over,html.bss-over *{cursor:grab!important}html[data-tab=icons] :is(.drawer-icon,#options_button,#extensionsMenuButton,#send_but,.mes_edit,.extraMesButtonsHint):hover{outline:2px dashed #2f7bd6;outline-offset:2px;border-radius:6px}</style>');
    var stop = function (e) { e.preventDefault(); e.stopPropagation(); };
    doc.addEventListener('pointerdown', function (e) {
      if (S.themeTab !== 'decor') return;
      var sizing = e.target === pick.firstChild, hit = sizing ? { i: S.pick, el: st.pickEl } : stickerAt(doc, e.clientX, e.clientY);
      if (!hit) { if (S.pick >= 0) selectSticker(-1); return; }
      stop(e); snapshot();
      selectSticker(hit.i); st.pickEl = hit.el; placePick(st);
      var s = S.theme.stickers[hit.i];
      drag = { s: s, el: hit.el, r: stickerRect(s, hit.el), x: e.clientX, y: e.clientY, sizing: sizing, w: s.w };
      doc.documentElement.setPointerCapture(e.pointerId);
    }, true);
    doc.addEventListener('pointermove', function (e) {
      if (S.themeTab !== 'decor') return;
      if (!drag) { doc.documentElement.classList.toggle('bss-over', e.pointerType === 'mouse' && !!stickerAt(doc, e.clientX, e.clientY)); return; }
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y, s = drag.s;
      if (drag.sizing) {
        s.w = Math.round(clampN(drag.w * (1 + Math.max(dx / drag.r.w, dy / drag.r.h)), 8, 900));
        var box = turnedBox(s.w, srcRatio(s.src), s.rot); dropAt(s, { x: drag.r.x, y: drag.r.y, w: isTile(s) ? drag.r.w : box.w, h: box.h }, drag.el);
      } else dropAt(s, { x: drag.r.x + dx, y: drag.r.y + dy, w: drag.r.w, h: drag.r.h }, drag.el);
      cancelAnimationFrame(st.dragFrame); st.dragFrame = requestAnimationFrame(applyAllStages);
    });
    var end = function () { if (!drag) return; drag = null; updateTheme(); };
    doc.addEventListener('pointerup', end); doc.addEventListener('pointercancel', end);
    doc.addEventListener('touchmove', function (e) { if (drag) e.preventDefault(); }, { passive: false });
    doc.addEventListener('scroll', function () { placePick(st); }, true);
    // 样例里拖的是贴图，别触发点击
    doc.addEventListener('click', function (e) { if (S.themeTab === 'decor' && stickerAt(doc, e.clientX, e.clientY)) stop(e); }, true);
    doc.addEventListener('keydown', function (e) { if (S.themeTab === 'decor' && S.pick >= 0 && /^(Delete|Backspace)$/.test(e.key) && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) removeSticker(S.pick); });
    doc.documentElement.dataset.tab = S.themeTab;
  }
  function placePick(st) {
    var doc = st.fr.contentDocument, pick = doc.getElementById('bss-pick'), s = S.themeTab === 'decor' && S.theme.stickers[S.pick]; if (!pick) return;
    pick.hidden = !s; if (!s) return;
    var high = doc.documentElement.clientHeight, seen = function (e) { var r = stickerRect(s, e); return r.y > 20 && r.y + r.h < high - 40; };
    var els = hostEls(doc, s.host), el = els.indexOf(st.pickEl) >= 0 ? st.pickEl : els.filter(seen)[0] || els[0];
    if (!el) { pick.hidden = true; return; }
    st.pickEl = el;
    var r = stickerRect(s, el); pick.style.cssText = 'left:' + (r.x - 3) + 'px;top:' + (r.y - 3) + 'px;width:' + (r.w + 6) + 'px;height:' + (r.h + 6) + 'px';
  }
  function pickIconAt(target) {
    if (S.themeTab !== 'icons' || !target.closest) return false;
    var slot = ICON_SLOTS.filter(function (x) { return target.closest(x[2].replace(/ > i$/, '')); })[0];
    if (slot) selectSlot(slot[0]);
    return !!slot;
  }
