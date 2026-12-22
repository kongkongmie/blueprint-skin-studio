  function loadPack(raw, opts) {
    opts = opts || {};
    var warns = [];
    if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch (e) { throw new Error('不是合法的 JSON：' + e.message); } }
    var p = Core.normalizeSkinPack(raw, warns);
    // 工坊里允许暂时不署名：原包没写 author 就保持空，导出时再强校验
    if (raw && !String(raw.author == null ? '' : raw.author).replace(/^@+/, '').trim()) {
      p.author = ''; warns = warns.filter(function (w) { return w.indexOf('author') < 0; });
    }
    // V1.7.8 署名传承：载入一套有署名的皮肤，就把它这一代记进 credits 末尾（导出时作者没换就去掉，自己改自己的不算一代）
    var pa = String(p.author || '').replace(/^@+/, '').trim();
    if (pa && !opts.blankAuthor) {
      var cr = p.credits || [], last = cr[cr.length - 1];
      if (!last || last.author !== pa || last.name !== p.name) p.credits = cr.concat([{ name: p.name, author: pa, id: p.id }]).slice(-16);
    }
    if (opts.blankId) p.id = '';
    if (opts.blankAuthor) p.author = '';
    if (opts.snapshot !== false) snapshot();
    S.pack = p; S.idAuto = !!opts.blankId;
    if (S.idAuto) S.pack.id = autoIdFor(p);
    fillForm(); update();
    return warns;
  }
  // V1.7.8 传承结算：最后一代就是自己（作者没换）→ 去掉；换了作者还用着上一代的 id → 换一个，免得导回主脑顶掉原作
  function settleCredits(p, keepId) {
    var cr = (p.credits || []).slice(), me = String(p.author || '').replace(/^@+/, '').trim(), last = cr[cr.length - 1];
    if (last && last.author === me) cr.pop();
    else if (last && !keepId && last.id && p.id === last.id) p.id = (last.id.slice(0, 32) + '-' + Core.autoId(me).replace(/^skin-/, '')).slice(0, 40);
    if (cr.length) p.credits = cr; else delete p.credits;
    return p;
  }
  function lineageText(p) {
    var cr = settleCredits(clone(p), true).credits || [];
    return cr.map(function (c) { return c.name + ' @' + c.author; });
  }
  // 编辑中的包允许 name / author 暂时为空；编译预览时用占位，导出时再强校验
  function previewPack() {
    var p = settleCredits(clone(S.pack), true);
    if (!String(p.name || '').trim()) p.name = '未命名皮肤';
    if (!String(p.author || '').replace(/^@+/, '').trim()) p.author = '（待署名）';
    return p;
  }

