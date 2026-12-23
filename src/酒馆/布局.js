  /* ---------------- 布局：楼层排版、顶栏位置、输入框造型、名字和对话的样子 ---------------- */
  var LAYOUTS = {
    mes: [['letter', '信头', '头像、名字和楼层信息排在正文上面'], ['chat', '聊天软件', '头像在边上，我的在右边'], ['banner', '立绘', '头像铺成一条横幅，正文接在下面'], ['book', '书页', '头像和名字居中'], ['text', '只看字', '不放头像，名字一行带过']],
    top: [['bar', '贴顶'], ['pill', '悬浮胶囊'], ['bottom', '放到底部'], ['side', '竖在左边']],
    send: [['bar', '贴底'], ['float', '悬浮卡片'], ['pill', '胶囊'], ['line', '只留一条线']]
  };
  // 正在编辑的楼层要放下一整排按钮，回到原来的排版
  var MES = 'body.bubblechat #chat > .mes:not(.smallSysMes, [ch_name="SillyTavern System"], :has(> .mes_block > .mes_text > .edit_textarea))';

  function mesLayoutCss(t) {
    var kind = t.layout.mes, avatar = THEME_AVATARS[t.avatar], size = 3.75 * t.avatarSize / 100;
    if (kind === 'letter') return '';
    var css = MES + ' :is(.mesIDDisplay, .tokenCounterDisplay, .mes_timer) { display: none; }\n' +
      // 点开「…」的一排按钮改成浮层，不把排版顶乱
      MES + ' .ch_name:has(.extraMesButtons.visible) {\n  position: absolute;\n  margin: 0;\n  flex-direction: row;\n  align-items: flex-start;\n}\n' +
      MES + ' .ch_name:has(.extraMesButtons.visible) .mes_buttons {\n  position: absolute;\n  inset-block-start: 0;\n  inset-inline-end: 0;\n  z-index: 20;\n  inline-size: min(100%, 340px);\n  padding: 6px 8px;\n  border: 1px solid var(--hm-control-border);\n  border-radius: var(--hm-card-radius);\n  background: var(--hm-surface);\n}\n' +
      MES + ' .ch_name:has(.extraMesButtons.visible) > .flex-container.flex1 { position: static; block-size: auto; }\n';

    if (kind === 'text') return css + MES + ' {\n  --hm-message-header-space: calc(var(--hm-name-line) + 8px);\n}\n' +
      MES + ' .mesAvatarWrapper { display: none; }\n' +
      MES + ' .ch_name { inset-block-start: var(--hm-message-padding); inset-inline-start: var(--hm-reading-inset); min-block-size: 0; }\n' +
      MES + ' .ch_name .alignItemsBaseline { flex-wrap: nowrap; gap: 10px; }\n' +
      MES + ' .name_text { flex: 0 1 auto; }\n' +
      MES + ' .timestamp { position: static; width: auto; opacity: .75; }\n';

    if (kind === 'book') return css + MES + ' {\n  --bss-face: calc(var(--mainFontSize) * ' + (size * 1.25) + ');\n  --hm-message-header-space: calc(var(--hm-avatar-offset) + var(--bss-face) * ' + avatar.ratio + ' + var(--hm-name-line) + var(--hm-meta-line) + 34px);\n}\n' +
      MES + ' .mesAvatarWrapper { display: flex; flex-direction: row; justify-content: center; inset-inline: var(--hm-reading-inset); inline-size: auto; min-block-size: 0; }\n' +
      MES + ' .avatar, ' + MES + ' .avatar img { inline-size: var(--bss-face); flex: none; block-size: calc(var(--bss-face) * ' + avatar.ratio + '); }\n' +
      MES + ' .ch_name { inset-block-start: calc(var(--hm-avatar-block-start) + var(--bss-face) * ' + avatar.ratio + ' + 8px); inset-inline-start: var(--hm-reading-inset); min-block-size: 0; justify-content: center; }\n' +
      MES + ' .ch_name .alignItemsBaseline { flex-direction: column; gap: 0; }\n' +
      MES + ' .ch_name .alignItemsBaseline > * { align-self: center; }\n' +
      MES + ' .name_text { flex: none; max-width: 100%; font-size: calc(var(--mainFontSize) * 1.15); letter-spacing: .12em; text-indent: .12em; }\n' +
      MES + ' .timestamp { position: static; width: auto; }\n' +
      MES + ' .mes_buttons { position: absolute; inset-inline-end: 0; inset-block-start: calc(-8px - var(--bss-face) * ' + avatar.ratio + '); }\n' +
      MES + ' .mes_block::before {\n  content: "";\n  position: absolute;\n  inset-block-start: calc(var(--hm-message-padding) + var(--hm-message-header-space) - 16px);\n  inset-inline: 50% auto;\n  inline-size: 84px;\n  block-size: 7px;\n  transform: translateX(-50%);\n  background: linear-gradient(var(--hm-ui-accent) 0 0) 0 50% / 34px 1px no-repeat, linear-gradient(var(--hm-ui-accent) 0 0) 100% 50% / 34px 1px no-repeat, conic-gradient(from 45deg, var(--hm-ui-accent) 0 0) 50% / 5px 5px no-repeat;\n  opacity: .55;\n}\n';

    if (kind === 'banner') {
      css += MES + ' {\n  --bss-banner: ' + Math.round(190 * t.avatarSize / 100) + 'px;\n  padding-block-start: 0;\n  --hm-message-header-space: calc(var(--bss-banner) + 12px);\n}\n' +
        MES + '[is_user="true"] { --bss-banner: ' + Math.round(96 * t.avatarSize / 100) + 'px; }\n' +
        MES + ' .mesAvatarWrapper { inset: 0 0 auto; display: block; block-size: var(--bss-banner); min-block-size: 0; border-radius: inherit; overflow: hidden; z-index: 1; }\n' +
        MES + ' .avatar, ' + MES + ' .avatar img { inline-size: 100%; block-size: 100%; border-radius: 0; box-shadow: none; }\n' +
        MES + ' .avatar { background: center 25% / cover no-repeat; -webkit-mask-image: linear-gradient(#000 40%, transparent); mask-image: linear-gradient(#000 40%, transparent); }\n' +
        MES + ' .avatar img { object-fit: cover; object-position: 50% 25%; }\n' +
        MES + ' .ch_name { inset-block-start: calc(var(--bss-banner) - var(--hm-name-line) * 1.5 - var(--hm-meta-line)); inset-inline-start: var(--hm-reading-inset); min-block-size: 0; align-items: flex-end; }\n' +
        MES + ' .ch_name .alignItemsBaseline { flex-direction: column; align-items: flex-start; gap: 0; }\n' +
        MES + ' .name_text { flex: none; max-width: 100%; font-size: calc(var(--mainFontSize) * 1.5); line-height: 1.35; letter-spacing: .04em; }\n' +
        MES + ' .timestamp { position: static; width: auto; }\n';
      // 酒馆的头像是小缩略图，放大会糊，所以横幅可以另外配图
      [['bot', 'false'], ['user', 'true']].forEach(function (p) {
        if (t.banner[p[0]]) css += MES + '[is_user="' + p[1] + '"] .avatar { background-image: ' + imageCss(t, t.banner[p[0]]) + '; }\n' + MES + '[is_user="' + p[1] + '"] .avatar img { opacity: 0; }\n';
      });
      return css;
    }

    // chat：气泡只包住正文
    var face = 'calc(var(--mainFontSize) * ' + size * .74 + ')', user = MES + '[is_user="true"]';
    return css + MES + ' {\n  --bss-face: ' + face + ';\n  --hm-reading-inset: clamp(8px, 2cqi, 16px);\n  --hm-message-header-space: calc(var(--hm-name-line) + 6px);\n}\n' +
      MES + '::before { display: none !important; }\n' +
      MES + ' .mesAvatarWrapper { display: block; inset-block-start: var(--hm-message-padding); inset-inline: var(--hm-reading-inset) auto; inline-size: var(--bss-face); min-block-size: 0; }\n' +
      MES + ' .avatar, ' + MES + ' .avatar img { inline-size: var(--bss-face); block-size: calc(var(--bss-face) * ' + avatar.ratio + '); }\n' +
      MES + ' .mes_block { padding-inline: calc(var(--hm-reading-inset) + var(--bss-face) + 10px) calc(var(--hm-reading-inset) + 10px); }\n' +
      MES + ' .ch_name { inset-block-start: var(--hm-message-padding); inset-inline: calc(var(--hm-reading-inset) + var(--bss-face) + 12px) calc(var(--hm-reading-inset) + 10px); min-block-size: 0; }\n' +
      MES + ' .ch_name .alignItemsBaseline { flex-wrap: nowrap; gap: 8px; }\n' +
      MES + ' .name_text { flex: 0 1 auto; font-size: calc(var(--mainFontSize) * .9); }\n' +
      MES + ' .timestamp { position: static; width: auto; font-size: calc(var(--mainFontSize) * .72); }\n' +
      MES + ' .mes_text {\n  inline-size: fit-content;\n  max-inline-size: 100%;\n  padding: .6em .95em;\n  border: 1px solid var(--hm-ui-border);\n  border-radius: calc(var(--hm-card-radius) * 1.5);\n  border-start-start-radius: 4px;\n  background-color: var(--bss-bot);\n}\n' +
      user + ' .mesAvatarWrapper { inset-inline: auto var(--hm-reading-inset); }\n' +
      user + ' .mes_block { padding-inline: calc(var(--hm-reading-inset) + 34px) calc(var(--hm-reading-inset) + var(--bss-face) + 10px); }\n' +
      user + ' .ch_name { inset-inline: calc(var(--hm-reading-inset) + 34px) calc(var(--hm-reading-inset) + var(--bss-face) + 12px); flex-direction: row-reverse; }\n' +
      user + ' .ch_name .alignItemsBaseline { flex-direction: row-reverse; }\n' +
      user + ' .mes_text { margin-inline-start: auto; border-radius: calc(var(--hm-card-radius) * 1.5); border-start-end-radius: 4px; background-color: var(--bss-user); }\n';
  }

  function barLayoutCss(t) {
    var top = t.layout.top, send = t.layout.send, css = '', bar = ':is(#top-bar, #top-settings-holder)', full = '100dvh';
    // 胶囊浮在聊天上面，楼层从它底下滚过去
    if (top === 'pill') css += 'body { --bss-room-bar: calc(var(--topBarBlockSize) + 14px); --bss-bar-width: min(calc(var(--sheldWidth) - 16px), calc(100dvw - 16px)); }\n@media (max-width: 1000px) { body { --bss-bar-width: calc(100dvw - 16px); } }\n' +
      'body ' + bar + ' {\n  position: fixed;\n  inset: 8px 0 auto;\n  margin-inline: auto;\n  width: var(--bss-bar-width);\n}\n' +
      'body #top-bar { border: 1px solid var(--hm-control-border); border-radius: 999px; box-shadow: var(--hm-shadow-panel); }\n' +
      'body #top-settings-holder { padding-inline: 12px; box-sizing: border-box; }\n' +
      'body #sheld { top: 0; height: ' + full + '; max-height: ' + full + '; }\n' +
      'body #top-settings-holder .drawer-content { position: fixed; top: var(--bss-room-bar); max-height: calc(' + full + ' - var(--bss-room-bar) - 6px); }\n';
    if (top === 'bottom') css += 'body {\n  --bss-dock: calc(var(--topBarBlockSize) + env(safe-area-inset-bottom, 0px));\n}\nbody ' + bar + ' { position: fixed; inset: calc(100dvh - var(--bss-dock)) 0 auto; margin-inline: auto; }\n' +
      'body #top-bar { height: var(--bss-dock); border-block-start: 1px solid var(--hm-ui-border); }\nbody #top-settings-holder { height: var(--bss-dock); align-items: flex-start; }\n' +
      'body #sheld { top: 0; height: calc(' + full + ' - var(--bss-dock)); max-height: calc(' + full + ' - var(--bss-dock)); padding-top: env(safe-area-inset-top, 0px); }\n' +
      'body #top-settings-holder .drawer-content { position: fixed; top: 0; margin-top: 0; max-height: calc(' + full + ' - var(--bss-dock)); }\n';
    // 窄屏放不下竖栏，自动回到贴顶
    if (top === 'side') css += '@media (min-width: 1001px) {\n  body { --bss-side: calc(var(--topBarBlockSize) + 12px); }\n' +
      '  body ' + bar + ' { position: fixed; inset: 0 auto 0 calc((100dvw - var(--sheldWidth)) / 2); margin: 0; width: var(--bss-side); height: ' + full + '; }\n' +
      '  body #top-bar { border-inline-end: 1px solid var(--hm-ui-border); }\n' +
      '  body #top-settings-holder { flex-direction: column; align-items: center; gap: 10px; padding-block: 14px; box-sizing: border-box; }\n  body #top-settings-holder .drawer { flex: none; }\n' +
      '  body #sheld { top: 0; height: ' + full + '; max-height: ' + full + '; padding-inline-start: var(--bss-side); box-sizing: border-box; }\n' +
      '  body #top-settings-holder .drawer-content { position: fixed; top: 0; max-height: ' + full + '; }\n' +
      '  body #top-settings-holder .drawer-content:not(.fillLeft, .fillRight) { inset-inline: calc((100dvw - var(--sheldWidth)) / 2 + var(--bss-side)) auto; margin: 0; width: calc(var(--sheldWidth) - var(--bss-side)); }\n}\n';

    if (top !== 'bar') css += 'body #chat { max-height: none; }\n';
    // 手机上左右两块面板是写死贴着顶栏的
    if (top === 'pill' || top === 'bottom') css += '@media (max-width: 1000px) { body #top-settings-holder .drawer-content:is(.fillLeft, .fillRight) { top: ' + (top === 'pill' ? 'var(--bss-room-bar)' : '0') + ' !important; height: calc(' + full + ' - ' + (top === 'pill' ? 'var(--bss-room-bar) - 6px' : 'var(--bss-dock)') + ') !important; max-height: none !important; min-height: 0 !important; } }\n';

    if (send === 'float' || send === 'pill') css += 'body #form_sheld { background-color: var(--SmartThemeChatTintColor); box-sizing: border-box; padding: 6px 10px 10px; }\nbody #send_form { border: 1px solid var(--hm-control-border); border-radius: ' + (send === 'pill' ? '28px' : 'calc(var(--hm-card-radius) * 1.8)') + '; box-shadow: var(--hm-shadow-panel); padding: ' + (send === 'pill' ? '2px 10px' : '6px 8px') + '; }\nbody #send_form #send_textarea { background-color: transparent; }\n';
    if (send === 'line') css += 'body #form_sheld { background-color: var(--SmartThemeChatTintColor); }\nhtml body #send_form#send_form { border-width: 1px 0 0; border-color: var(--hm-control-border); border-radius: 0; background-color: transparent !important; }\nbody #send_form #send_textarea { background-color: transparent; }\n';
    if (t.layout.sendFill) css += 'body #send_form #send_but { align-self: center; inline-size: 1.7em; block-size: 1.7em; margin-inline: 4px 2px; border-radius: 50%; background: var(--hm-ui-accent); color: var(--hm-checkbox-tick); font-size: calc(var(--bottomFormIconSize) * .72); display: inline-flex; align-items: center; justify-content: center; }\nbody #send_form #send_but.displayNone { display: none; }\n';
    return css;
  }

  function wordStyleCss(t) {
    var name = { accent: 'color: var(--hm-ui-accent);', tag: 'padding: 0 .7em; border-radius: 999px; background: var(--hm-ui-accent); color: var(--hm-checkbox-tick); font-size: calc(var(--mainFontSize) * .9);', under: 'background: linear-gradient(color-mix(in srgb, var(--hm-ui-accent) 38%, transparent) 0 0) 0 88% / 100% .42em no-repeat;' }[t.layout.name];
    var quote = { mark: 'padding: .05em .15em; border-radius: .25em; background: color-mix(in srgb, var(--hm-dialogue) 16%, transparent);', dash: 'text-decoration: underline dashed 1px color-mix(in srgb, var(--hm-dialogue) 60%, transparent); text-underline-offset: .3em;', bold: 'font-weight: 600;' }[t.layout.quote];
    return (name ? 'body #chat .mes .name_text { flex: 0 1 auto; width: fit-content; ' + name + ' }\n' : '') + (quote ? 'body #chat .mes_text q { ' + quote + ' -webkit-box-decoration-break: clone; box-decoration-break: clone; }\n' : '');
  }
  function layoutCss(t) { return mesLayoutCss(t) + barLayoutCss(t) + wordStyleCss(t); }
