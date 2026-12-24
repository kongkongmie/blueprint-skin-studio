  /* ---------------- 「图标」页：整套换画风，或单独换一个 ---------------- */
  function slotThumb(slot, style) {
    var src = style === undefined ? slotSrc(S.theme, slot) : style ? styleSrc(style, slot) : null;
    return src ? '<i style="background-image:' + thumb(src) + '"></i>' : '<i>&#x' + slot[4] + ';</i>';
  }
  function slotOf(key) { return ICON_SLOTS.filter(function (s) { return s[0] === key; })[0]; }
  // 「原样」要用酒馆的图标字体，从样例页里借
  function borrowIconFont() {
    if (borrowIconFont.done || !SAMPLE_PAGE) return;
    var m = /font-family:"Font Awesome 6 Free";font-style:normal;font-weight:900;[^}]*?url\(([^)]+)\)/.exec(SAMPLE_PAGE); if (!m) return;
    borrowIconFont.done = true;
    new FontFace('bss-fa', 'url(' + m[1] + ')').load().then(function (f) { document.fonts.add(f); });
  }

  function drawIconTab() {
    var t = S.theme, now = S.iconSlot && t.icons.slots[S.iconSlot], slot = S.iconSlot && slotOf(S.iconSlot);
    redraw($('#theme-istyles'), ICON_STYLES.map(function (s) { return '<button data-istyle="' + s[0] + '"' + (t.icons.style === s[0] ? ' class="on"' : '') + '><span class="row3i">' + ['world', 'char', 'send'].map(function (k) { return slotThumb(slotOf(k), s[0]); }).join('') + '</span>' + s[1] + '</button>'; }).join(''));
    redraw($('#theme-slots'), ICON_SLOTS.map(function (s) { return '<button data-slot="' + s[0] + '" class="' + (s[0] === S.iconSlot ? 'on ' : '') + (t.icons.slots[s[0]] ? 'own' : '') + '">' + slotThumb(s) + s[1] + '</button>'; }).join(''));
    var box = $('#theme-slot-edit'); box.hidden = !slot; if (!slot) return;
    var style = S.slotStyle || (now && now.style) || t.icons.style || 'regular';
    redraw(box, '<div class="srow"><b>换掉「' + slot[1] + '」</b>' + (now ? '<button class="btn sm" data-slotback>恢复</button>' : '') + '<button class="btn sm" data-slotpic>用自己的图</button></div>' +
      libStyles('data-slotstyle', style) + libHtml(style, now && now.style === style ? now.name : '') +
      '<div class="srow"><input class="in" data-slotlink placeholder="或贴图片链接 https://…" inputmode="url" style="flex:1"><button class="btn sm" data-slotlinkgo>用</button></div>' +
      (now && now.type !== 'lib' ? '<label class="chk"><input type="checkbox" data-t="icons.slots.' + S.iconSlot + '.tint"> 当成单色图标，跟着图标颜色走（要透明底的图）</label>' : '') +
      (t.icons.labels && ICON_SLOTS.indexOf(slot) < 9 ? '<label class="srow">下面写的字 <input class="in" maxlength="6" data-t="icons.names.' + S.iconSlot + '" placeholder="' + slot[1] + '" style="width:110px"></label>' : ''));
  }
  function selectSlot(key) {
    S.iconSlot = S.iconSlot === key ? '' : key; S.slotStyle = ''; syncThemeForm();
    if (S.iconSlot) $('#theme-slot-edit').scrollIntoView({ block: 'nearest' });
  }
  function bindIconTab(left) {
    var use = function (src) { snapshot(); S.theme.icons.slots[S.iconSlot] = src; updateTheme(); };
    left.addEventListener('click', function (e) {
      var b = e.target.closest('button'), d = b && b.dataset; if (!b) return;
      if (d.istyle !== undefined) { snapshot(); S.theme.icons.style = d.istyle; S.slotStyle = ''; updateTheme(); }
      else if (d.slot) selectSlot(d.slot);
      else if (d.slotstyle) { S.slotStyle = d.slotstyle; syncThemeForm(); }
      else if (d.lib && b.closest('#theme-slot-edit')) use({ type: 'lib', style: S.slotStyle || (S.theme.icons.slots[S.iconSlot] || {}).style || S.theme.icons.style || 'regular', name: d.lib });
      else if (d.slotback !== undefined) { snapshot(); delete S.theme.icons.slots[S.iconSlot]; updateTheme(); }
      else if (d.slotpic !== undefined) pickPicture(false, use);
      else if (d.slotlinkgo !== undefined) takeLink($('[data-slotlink]'), use);
    });
  }
