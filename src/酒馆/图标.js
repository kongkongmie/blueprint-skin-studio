  /* ---------------- 换图标：每个位置能从图标库里挑，也能用自己的图 ---------------- */
  var ICON_STYLES = [['', '原样'], ['thin', '细线'], ['regular', '线条'], ['duotone', '双色'], ['fill', '实心'], ['pixel', '像素']];
  var ICON_LIB = JSON.parse(ICON_LIBRARY);
  // [键, 名字, 选择器, 图标库里默认配哪个, 酒馆原来的 FontAwesome 字符]
  var ICON_SLOTS = [
    ['ai', '参数', '#ai-config-button .drawer-icon', 'sliders-horizontal', 'f1de'], ['api', '接口', '#sys-settings-button .drawer-icon', 'plugs-connected', 'f1e6'], ['format', '格式', '#advanced-formatting-button .drawer-icon', 'text-aa', 'f031'],
    ['world', '世界书', '#WI-SP-button .drawer-icon', 'book-open', 'f558'], ['user', '设置', '#user-settings-button .drawer-icon', 'user-gear', 'f4fe'], ['bg', '背景', '#backgrounds-button .drawer-icon', 'image', 'e209'],
    ['ext', '扩展', '#extensions-settings-button .drawer-icon', 'puzzle-piece', 'f1b3'], ['persona', '人设', '#persona-management-button .drawer-icon', 'smiley', 'f118'], ['char', '角色', '#rightNavHolder .drawer-icon', 'address-book', 'f2bb'],
    ['menu', '菜单', '#options_button', 'list', 'f0c9'], ['wand', '魔棒', '#extensionsMenuButton', 'magic-wand', 'e2ca'], ['send', '发送', '#send_but', 'paper-plane-tilt', 'f1d8'], ['stop', '停止', '#mes_stop > i', 'stop-circle', 'f28d'],
    ['edit', '编辑', '#chat .mes .mes_edit', 'pencil-simple', 'f303'], ['more', '更多', '#chat .mes .extraMesButtonsHint', 'dots-three', 'f141'], ['prev', '上一条', '#chat .mes .swipe_left', 'caret-left', 'f053'], ['next', '下一条', '#chat .mes .swipe_right', 'caret-right', 'f054']
  ];
  var TOP_ICON = 'body #top-settings-holder .drawer-icon';

  // 细线的三个点几乎看不见，双色的箭头会变成实心三角，这几个用普通线条
  function styleSrc(style, slot) { return { type: 'lib', style: /^(more|menu|prev|next)$/.test(slot[0]) && /^(thin|duotone)$/.test(style) ? 'regular' : style, name: slot[3] }; }
  function slotSrc(t, slot) {
    if (t.icons.slots[slot[0]]) return t.icons.slots[slot[0]];
    return t.icons.style ? styleSrc(t.icons.style, slot) : null;
  }
  function iconCss(t) {
    var css = '', size = t.icons.size / 100;
    ICON_SLOTS.forEach(function (slot) {
      var src = slotSrc(t, slot); if (!src) return;
      var mono = src.type === 'lib' || src.tint, img = src.type === 'lib' ? 'url("' + svgUrl(24, 24, paint(libBody(src), '#000'), libBox(src)) + '")' : imageCss(t, src);
      // 单色图标当蒙版用，颜色还是跟着酒馆的状态变（悬停、打开、没连上）
      css += 'body ' + slot[2] + '::before { content: ""; display: inline-block; flex: none; inline-size: 1em; block-size: 1em; vertical-align: -.125em; ' +
        (mono ? 'background: currentColor; -webkit-mask: ' + img + ' center / contain no-repeat; mask: ' + img + ' center / contain no-repeat;' : 'background: ' + img + ' center / contain no-repeat;') + ' }\n';
    });
    if (size !== 1) css += 'body :is(#top-settings-holder .drawer-icon, #send_form :is(#options_button, #extensionsMenuButton, #send_but))::before { zoom: ' + size + '; }\n';
    if (t.icons.chip !== 'none') css += TOP_ICON + ' {\n  inline-size: min(calc(var(--topBarBlockSize) - 6px), 9.4vw);\n  block-size: min(calc(var(--topBarBlockSize) - 6px), 9.4vw);\n  margin: auto;\n  padding: 0;\n  box-sizing: border-box;\n  font-size: calc(var(--topBarIconSize) * .74);\n  border-radius: ' + (t.icons.chip === 'soft' ? '30%' : '50%') + ';\n  ' +
      (t.icons.chip === 'line' ? 'border: 1px solid var(--hm-control-border, currentColor);' : 'background-color: var(--hm-button-bg, rgba(128, 128, 128, .18)); box-shadow: 0 1px 3px var(--SmartThemeShadowColor);') + '\n}\n#top-settings-holder .drawer-toggle { display: flex; align-items: center; block-size: 100%; }\n';
    if (t.icons.labels) {
      css += 'body { --topBarBlockSize: calc(var(--hm-bar-size-base, 2.1em) + var(--topBarBlockPadding) + 13px); }\n' + TOP_ICON + ' { flex-direction: column; justify-content: center; gap: 1px; ' + (t.icons.chip === 'none' ? '' : 'inline-size: 9.6vw; max-inline-size: 48px; block-size: calc(var(--topBarBlockSize) - 4px); border-radius: 10px;') + ' font-size: calc(var(--topBarIconSize) * .82); }\n';
      ICON_SLOTS.slice(0, 9).forEach(function (slot) { css += 'body ' + slot[2] + '::after { content: "' + (t.icons.names[slot[0]] === undefined ? slot[1] : String(t.icons.names[slot[0]]).replace(/["\\\n<]/g, '')) + '"; font: 500 10px/1.2 var(--mainFontFamily); white-space: nowrap; }\n'; });
    }
    return css;
  }
