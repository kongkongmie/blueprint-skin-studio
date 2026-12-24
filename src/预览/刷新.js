  function wireFrame(st, f) {
    var d = f.contentDocument; if (!d || !d.body) return;
    if (!f._wired) {
      f._wired = true;
      d.addEventListener('click', function (e) {
        var o = e.target.closest('.clickable-text');
        if (o) Array.prototype.forEach.call(d.querySelectorAll('.clickable-text'), function (x) { x.classList.toggle('picked', x === o); });
      });
      try {
        var RO = f.contentWindow.ResizeObserver;
        if (RO) new RO(function () { fitFrame(f); }).observe(d.body);
      } catch (e) { /* 旧浏览器：靠 applyStage 时量一次 */ }
    }
    applyFrame(st, f);
  }
  function fitFrame(f) {
    try {
      var d = f.contentDocument; if (!d || !d.body) return;
      var cs = d.defaultView.getComputedStyle(d.body);
      var mt = parseFloat(cs.marginTop) || 0, mb = parseFloat(cs.marginBottom) || 0;
      var h = Math.max(Math.ceil(d.body.getBoundingClientRect().height + mt + mb), Math.ceil(d.body.scrollHeight + mt + mb));
      if (h > 0 && Math.abs(h - f.offsetHeight) > 1) f.style.height = h + 'px';
    } catch (e) { /* 忽略 */ }
  }
  function setFrameStyle(d, id, css) {
    var el = d.getElementById(id);
    if (!el) { el = d.createElement('style'); el.id = id; (d.head || d.documentElement).appendChild(el); }
    if (el.textContent !== css) el.textContent = css;
  }
  function applyFrame(st, f) {
    var d = f.contentDocument, c = S.compiled; if (!d || !d.documentElement || !c) return;
    var h = d.documentElement, tid = f.getAttribute('data-tid'), opts = st.shareOpts || null;
    var lite = opts && opts.lite !== undefined ? !!opts.lite : S.lite;
    h.setAttribute('data-bp-skin', 'kongming'); h.setAttribute('data-bp-tone', c.tone); h.setAttribute('data-bp-mode', st.mode);
    if (lite) h.setAttribute('data-bp-lite', '1'); else h.removeAttribute('data-bp-lite');
    Array.prototype.forEach.call(d.querySelectorAll('[data-bp-skin-target]'), function (el) {
      el.setAttribute('data-bp-skin', 'kongming'); el.setAttribute('data-bp-tone', c.tone); el.setAttribute('data-bp-mode', st.mode);
    });
    var pair = Core.cssFor(tid, 'kongming', c.tone);
    setFrameStyle(d, 'bp-skin-css', pair.base || '');
    setFrameStyle(d, 'bp-tone-css', c.iframeCss[tid] || '');
    setFrameStyle(d, 'bpx-polish', Core.polishCss || '');
    if (!f.__polRan && Core.polishJs && d.body) {
      f.__polRan = true;
      try { d.defaultView.Function(Core.polishJs)(); } catch (_) {}
    }
    fitFrame(f);
    if (!opts) setTimeout(function () { fitFrame(f); }, 80);
  }
  function applyStage(st) {
    if (S.kind === 'theme' && !st.shareOpts) { applyTheme(st); return; }   // 出蓝图长图时，人可能正停在酒馆那边
    if (!st.ready || !S.compiled) return;
    var doc = st.fr.contentDocument, c = S.compiled, p = c.pack, h = doc.documentElement, opts = st.shareOpts || null;
    var bg = (opts && opts.bg) || stageBg(st.mode);
    var lite = opts && opts.lite !== undefined ? !!opts.lite : S.lite;
    doc.getElementById('tavern').textContent = S.scene === 'tavern' && !opts ? sampleCss(bg) : tavernCss(bg);
    h.setAttribute('data-bp-skin', 'kongming'); h.setAttribute('data-bp-tone', c.tone); h.setAttribute('data-bp-mode', st.mode);
    if (lite) h.setAttribute('data-bp-lite', '1'); else h.removeAttribute('data-bp-lite');
    var stMods = opts && opts.full ? null : packMods();
    if (stMods) { h.setAttribute('data-mod-only', '1'); h.setAttribute('data-mod-show', stMods.join(' ')); }
    else { h.removeAttribute('data-mod-only'); h.removeAttribute('data-mod-show'); }
    var chatLab = doc.getElementById('stg-chat-lab');
    if (chatLab) chatLab.textContent = stMods ? '只做一块 · 预览只留：' + modLabel(stMods) + '（主脑面板和其他卡片照旧，不受影响）' : STG_CHAT_LAB;
    if (!opts) applySceneView(st);
    var hostStyle = doc.getElementById('bp-custom-skin-host');
    if (hostStyle.textContent !== c.hostCss) hostStyle.textContent = c.hostCss;
    var raw = S.pack;
    var dispName = String(raw.name || '').trim() || '未命名皮肤';
    var a = String(raw.author || '').replace(/^@+/, '').trim();
    var dispAuthor = a ? '@' + a : '@（待署名）';
    var uiswSet = doc.querySelector('.fh-uisw-set');
    if (uiswSet) {
      Array.prototype.forEach.call(uiswSet.querySelectorAll('.fh-uisw:not([data-custom-preview])'), function (b) {
        b.classList.remove('on'); b.setAttribute('aria-checked', 'false');
      });
      var swStyle = ['day', 'night'].map(function (md) {
        var tk = p.tokens[md];
        return '--bp-swatch-' + md + ':linear-gradient(115deg,' + tk.surface + ' 0 42%,' + tk.accent + ' 42% 72%,' + tk.highlight + ' 72%)';
      }).join(';');
      var cb = uiswSet.querySelector('[data-custom-preview]');
      if (!cb) {
        cb = doc.createElement('button');
        cb.type = 'button'; cb.className = 'fh-uisw on'; cb.setAttribute('data-custom-preview', '1');
        cb.setAttribute('role', 'radio'); cb.setAttribute('aria-checked', 'true');
        cb.innerHTML = '<i class="fh-uisw-i fh-custom-swatch" aria-hidden="true"></i><span></span>';
        uiswSet.appendChild(cb);
      }
      cb.classList.add('on');
      cb.title = dispName + ' ' + dispAuthor + (raw.description ? ' · ' + raw.description : '');
      cb.querySelector('i').setAttribute('style', swStyle);
      cb.querySelector('span').textContent = dispName;
    }
    var stgMeta = doc.getElementById('stg-skin-meta');
    if (stgMeta) stgMeta.textContent = '· 当前预览：' + dispName + ' ' + dispAuthor + (raw.description ? ' — ' + raw.description : '');
    syncStageCredit(doc, dispName, a, p.credits, p.description);
    var mb = doc.querySelector('.fh-theme,[data-act="mode"]'); if (mb) mb.title = st.mode === 'night' ? '切换日间' : '切换夜间';
    doc.getElementById('fruit-heart-v6').setAttribute('data-theme', st.mode);
    doc.querySelector('.bpa-round').setAttribute('data-bpa-theme', st.mode);
    doc.querySelector('.btl').setAttribute('data-btl-theme', st.mode);
    // 段评：模拟 bff6 的 C()——跟随全局 + kongming 时用 dpPalette 生成 --hc-* 内联变量
    var dp = c.dp[st.mode];
    Array.prototype.forEach.call(doc.querySelectorAll('.hc-bubble,.hc-layer'), function (el) {
      Object.keys(dp).forEach(function (k) { el.style.setProperty('--hc-' + k, dp[k]); });
    });
    if (!opts || !opts.skipFrames) Array.prototype.forEach.call(doc.querySelectorAll('iframe[data-tid]'), function (f) { applyFrame(st, f); });
    renderStageStickers(st, opts && opts.skipEditMode);
    if (!opts || !opts.skipSentinel) checkSentinel();
  }
