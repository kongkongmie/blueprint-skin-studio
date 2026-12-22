  // 与蓝图主脑 V1.6.6 syncSkinCredit 同源：头部右下角色卡胶囊（三色圆点 + 皮肤名），样式用主脑自带的（REAL_HOST_CSS 里）
  var STAGE_CREDIT_CSS = '#fruit-heart-v6 .fh-credit-pop .fh-credit-k{margin-top:8px}#fruit-heart-v6 .fh-credit-pop .fh-credit-line{list-style:none;margin:2px 0 0;padding:0 0 0 16px;max-height:168px;overflow:auto;background:repeating-linear-gradient(var(--k-line,var(--line,#0003)) 0 3px,#0000 3px 6px) 4px 7px/1.5px calc(100% - 14px) no-repeat;display:grid;gap:5px}#fruit-heart-v6 .fh-credit-pop .fh-credit-line li{position:relative;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 5px;font-size:11.5px;line-height:1.35}#fruit-heart-v6 .fh-credit-pop .fh-credit-line li::before{content:"";position:absolute;left:-15px;top:5px;width:7px;height:7px;border-radius:50%;background:var(--k-surface,var(--card,#fff));box-shadow:0 0 0 1.5px var(--k-line,var(--line,#0003))}#fruit-heart-v6 .fh-credit-pop .fh-credit-line li.now::before{background:var(--k-acc,var(--acc,#c55));box-shadow:none}#fruit-heart-v6 .fh-credit-pop .fh-credit-line b{font-size:12px}#fruit-heart-v6 .fh-credit-pop .fh-credit-line i{font-style:normal;opacity:.68;overflow-wrap:anywhere}#fruit-heart-v6 .fh-credit-pop .fh-credit-line li.now i{opacity:1;color:var(--k-acc,var(--acc,#c55))}';
  function stageCreditPop(head, c) {
    var doc = head.ownerDocument, pop = doc.createElement('div'); pop.className = 'fh-credit-pop'; pop.setAttribute('role', 'dialog');
    var desc = String(c.desc || '').trim();
    [['small', '当前皮肤'], ['b', c.name], ['span', c.author ? '由 @' + c.author + ' 制作' : ''], ['p', desc.length > 90 ? desc.slice(0, 89) + '…' : desc]].forEach(function (x) {
      if (!x[1]) return; var n = doc.createElement(x[0]); n.textContent = x[1]; pop.appendChild(n);
    });
    if (c.credits.length) {
      var k = doc.createElement('small'); k.className = 'fh-credit-k'; k.textContent = '传承 · 第 ' + (c.credits.length + 1) + ' 代'; pop.appendChild(k);
      var ol = doc.createElement('ol'); ol.className = 'fh-credit-line';
      c.credits.concat([{ name: c.name, author: c.author || '（待署名）', now: true }]).forEach(function (x) {
        var li = doc.createElement('li'); if (x.now) li.className = 'now';
        var b = doc.createElement('b'); b.textContent = x.name; var i = doc.createElement('i'); i.textContent = '@' + x.author + (x.now ? '（这一版）' : '');
        li.appendChild(b); li.appendChild(i); ol.appendChild(li);
      });
      pop.appendChild(ol);
    }
    head.appendChild(pop);
  }
  function syncStageCredit(doc, name, author, credits, desc) {
    var head = doc.querySelector('#fruit-heart-v6 .fh-header'); if (!head) return;
    if (!doc.getElementById('bp-skin-credit-css')) {
      var cs = doc.createElement('style'); cs.id = 'bp-skin-credit-css'; cs.textContent = STAGE_CREDIT_CSS;
      (doc.head || doc.documentElement).appendChild(cs);
    }
    var el = head.querySelector(':scope>.fh-skin-credit');
    if (!el) {
      el = doc.createElement('span'); el.className = 'fh-skin-credit';
      el.appendChild(doc.createElement('i')); el.appendChild(doc.createElement('b')); el.appendChild(doc.createElement('span'));
      head.appendChild(el);
    }
    if (doc.defaultView.getComputedStyle(head).position === 'static') head.style.position = 'relative';
    el.children[1].textContent = name;
    el.children[2].textContent = author ? '@' + author : '@（待署名）';
    // V1.7.8 和主脑 V1.6.9.2 一样：点胶囊弹出作者卡，有传承就一代代列出来
    el._credit = { name: name, author: author, credits: credits || [], desc: desc || '' };
    var old = head.querySelector(':scope>.fh-credit-pop'); if (old) { old.remove(); stageCreditPop(head, el._credit); }
    if (!el._wired) {
      el._wired = true; el.style.cursor = 'pointer';
      el.addEventListener('click', function (e) { e.stopPropagation(); var pop = head.querySelector(':scope>.fh-credit-pop'); if (pop) pop.remove(); else stageCreditPop(head, el._credit); });
      doc.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.fh-credit-pop,.fh-skin-credit')) { var pop = head.querySelector(':scope>.fh-credit-pop'); if (pop) pop.remove(); } });
    }
    el.title = author ? '当前皮肤「' + name + '」由 @' + author + ' 制作' : '当前皮肤「' + name + '」';
    [['display', 'inline-flex'], ['visibility', 'visible'], ['opacity', '1'], ['position', 'absolute'], ['transform', 'none'], ['clip-path', 'none']].forEach(function (kv) { el.style.setProperty(kv[0], kv[1], 'important'); });
  }
  function applyAllStages() { applyStage(STAGES.day); applyStage(STAGES.night); }
