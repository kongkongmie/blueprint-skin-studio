  /* ---------------- 表单 ---------------- */
  function buildPalette() {
    var h = '<div></div><div class="ph col-day">☀️ 日间 day</div><div class="ph col-night">🌙 夜间 night</div>';
    COLOR_META.forEach(function (c) {
      h += '<div class="pk">' + c[1] + '<small>' + c[2] + '</small></div>';
      ['day', 'night'].forEach(function (m) {
        h += '<div class="cc col-' + m + '"><input type="color" data-c="' + m + '.' + c[0] + '" aria-label="' + c[1] + ' ' + m + '"><input class="in" data-h="' + m + '.' + c[0] + '" maxlength="7" spellcheck="false"></div>';
      });
    });
    h += '<div class="pk">卡片不透明度<small>surfaceAlpha</small></div>';
    ['day', 'night'].forEach(function (m) {
      h += '<div class="cc col-' + m + '"><input type="range" min="0.5" max="1" step="0.01" data-a="' + m + '"><output data-ao="' + m + '"></output></div>';
    });
    $('#pal').innerHTML = h;
  }
  function fillForm() {
    var p = S.pack, t = p.tokens;
    $('#f-name').value = p.name; $('#f-author').value = p.author; $('#f-desc').value = p.description;
    $('#f-id').value = p.id; $('#f-idauto').checked = S.idAuto; $('#f-ver').value = p.version;
    $('#f-radius').value = t.radius; $('#f-fdisp').value = t.fontDisplay; $('#f-fbody').value = t.fontBody; $('#f-cfont').value = t.customFontFamily;
    ['day', 'night'].forEach(function (m) {
      Core.COLOR_KEYS.forEach(function (k) {
        $('[data-c="' + m + '.' + k + '"]').value = t[m][k];
        var hx = $('[data-h="' + m + '.' + k + '"]'); hx.value = t[m][k]; hx.classList.remove('bad');
      });
      $('[data-a="' + m + '"]').value = t[m].surfaceAlpha;
    });
    loadSlotText();
    syncFormBits();
  }
  function syncFormBits() {
    var p = S.pack, t = p.tokens;
    $('#c-name').textContent = Array.from(p.name).length + '/24';
    $('#c-author').textContent = Array.from(p.author).length + '/24';
    $('#c-desc').textContent = Array.from(p.description).length + '/80';
    var a = String(p.author || '').replace(/^@+/, '').trim(), badge = $('#sign-badge');
    badge.textContent = a ? '@' + a : '@（还没署名）'; badge.classList.toggle('empty', !a);
    var lin = lineageText(p), lel = $('#f-lineage'); lel.hidden = !lin.length;
    if (lin.length) lel.innerHTML = '<b>传承</b>' + lin.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('<i>→</i>') + '<i>→</i><span class="me">' + esc((p.name || '这一版') + ' @' + (a || '你')) + '</span><small>前几代的署名会一直跟着这套皮肤，导出时自动带上，改不掉也删不掉。</small>';
    $('#o-radius').textContent = t.radius + 'px'; $('#c-radius').textContent = '次级圆角 ' + Math.max(0, Math.round(t.radius * 0.7)) + 'px';
    var mods = packMods(p);
    $$('#part-seg .pick').forEach(function (b) { b.classList.toggle('on', (b.dataset.part === 'module') === !!mods); });
    $('#mod-fld').hidden = !mods;
    $$('#mod-chips .modchip').forEach(function (b) { var on = !!mods && mods.indexOf(b.dataset.mod) >= 0; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.body.classList.toggle('mod-mode', !!mods);
    $('#b-export').textContent = mods ? '⬇ 导出模块包' : '⬇ 导出皮肤包';
    $$('#tpl-cards .pick').forEach(function (b) { b.classList.toggle('on', b.dataset.tpl === p.baseTemplate); });
    $$('#orn-cards .pick').forEach(function (b) { b.classList.toggle('on', b.dataset.orn === t.ornament); });
    $('#cfont-fld').hidden = !(t.fontDisplay === 'custom' || t.fontBody === 'custom');
    $('#f-id').disabled = S.idAuto;
    ['day', 'night'].forEach(function (m) {
      var o = $('[data-ao="' + m + '"]'), v = t[m].surfaceAlpha;
      o.textContent = p.baseTemplate === 'crisp' ? '实色' : Math.round(v * 100) + '%';
      $('[data-a="' + m + '"]').disabled = p.baseTemplate === 'crisp';
    });
  }
  function setColor(path, hex, from) {
    var parts = path.split('.'), m = parts[0], k = parts[1];
    S.pack.tokens[m][k] = hex;
    if (from !== 'color') $('[data-c="' + path + '"]').value = hex;
    if (from !== 'hex') { var hx = $('[data-h="' + path + '"]'); hx.value = hex; hx.classList.remove('bad'); }
  }

