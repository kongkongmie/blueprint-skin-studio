  /* ---------------- DIY 槽位 ---------------- */
  function slotDef(k) { return SLOTS.filter(function (s) { return s.key === k; })[0]; }
  function slotGet(k) { var d = S.pack.diy; return k === 'panel' ? d.panelCss : k === 'chat' ? d.chatCss : d.iframes[k]; }
  function slotSet(k, v) { var d = S.pack.diy; if (k === 'panel') d.panelCss = v; else if (k === 'chat') d.chatCss = v; else d.iframes[k] = v; }
  function loadSlotText() {
    var ta = $('#f-css'), def = slotDef(S.slot);
    ta.value = slotGet(S.slot) || '';
    ta.placeholder = def.kind === 'panel' ? '/* 主脑面板：直接写面板里的类名，会自动锁进 #fruit-heart-v6 */\n.fh-btn.primary{letter-spacing:.08em}\n[data-bp-mode="night"] .fh-brand{text-shadow:0 0 10px var(--k-coral)}'
      : def.kind === 'chat' ? '/* 聊天区：只能写蓝图组件，正文直插的记得带 custom- 前缀 */\n:is(.meow-fm-ghost,.custom-meow-fm-ghost){border-style:double}\n.bpa-round-title{letter-spacing:.1em}'
        : '/* 楼层 iframe ' + def.label + '：独立小窗，里面随便写 */\n.tb-title{letter-spacing:.08em}\n[data-bp-mode="night"] .tb{box-shadow:0 0 24px var(--k-acc-soft)}';
    $('#snips').innerHTML = '<span class="lbl">插入示例：</span>' + SNIPS[def.kind].map(function (s, i) { return '<button class="btn sm ghost" data-snip="' + i + '">' + esc(s[0]) + '</button>'; }).join('');
  }
  function renderSlots() {
    var c = S.compiled;
    $('#slots').innerHTML = SLOTS.map(function (s) {
      var has = String(slotGet(s.key) || '').trim().length > 0;
      var res = !c ? null : s.key === 'panel' ? c.scoped.panel : s.key === 'chat' ? c.scoped.chat : c.scoped.iframes[s.key];
      var n = res ? res.warnings.length : 0;
      return '<button class="slot' + (S.slot === s.key ? ' on' : '') + '" data-slot="' + s.key + '"><span class="dot' + (has ? ' has' : '') + '"></span>' + esc(s.label) + (n ? '<span class="w">' + n + '</span>' : '') + '</button>';
    }).join('');
  }
  function renderRadar() {
    var c = S.compiled, def = slotDef(S.slot);
    var res = S.slot === 'panel' ? c.scoped.panel : S.slot === 'chat' ? c.scoped.chat : c.scoped.iframes[S.slot];
    var all = c.warnings.filter(function (w) { return /^［/.test(w); });
    var radar = $('#radar');
    radar.classList.toggle('has-warn', res.warnings.length > 0);
    $('.r-ic span', radar).textContent = res.warnings.length ? '!' : '✓';
    $('#radar-t').textContent = res.warnings.length
      ? '防串色安检：「' + def.label + '」拦下 ' + res.warnings.length + ' 处，已自动剔除，酒馆界面安全'
      : (String(slotGet(S.slot) || '').trim() ? '防串色安检通过：「' + def.label + '」0 拦截' : '「' + def.label + '」还是空的 · 写了就实时安检') + (all.length ? '（其他槽位共 ' + all.length + ' 处拦截）' : '');
    $('#radar-l').innerHTML = res.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('');
    var out;
    if (S.outView === 'host') out = c.hostCss;
    else if (S.outView === 'iframe') out = c.iframeCss[def.kind === 'iframe' && S.slot !== 'all' ? S.slot : '10'];
    else out = res.css || '/* 这个槽位没有可输出的规则 */';
    $('#out').textContent = out;
    var cntC = $('#cnt-c'); cntC.hidden = !all.length; cntC.textContent = all.length;
  }

