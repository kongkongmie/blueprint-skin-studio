  /* ---------------- 简单调：把左栏的选择写成 CSS，接在底子后面 ---------------- */
  var THEME_FONTS = [
    ['', '跟着底子'], ['"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif', '黑体'], ['"Noto Serif SC","Source Han Serif SC","Songti SC",SimSun,serif', '宋体'],
    ['"LXGW WenKai","Kaiti SC",KaiTi,STKaiti,serif', '楷体'], ['"Yuanti SC","YouYuan","Hiragino Maru Gothic ProN",sans-serif', '圆体'], ['FangSong,STFangsong,serif', '仿宋']
  ];
  // 头像形状 → 酒馆自己的头像字段、宽高比、圆角
  var THEME_AVATARS = { tall: { label: '长方', style: 1, ratio: 1.5 }, round: { label: '圆', style: 0, ratio: 1, radius: '50%' }, square: { label: '方', style: 2, ratio: 1, radius: '0' }, soft: { label: '圆角方', style: 3, ratio: 1, radius: '24%' } };

  function newTheme() {
    return { base: 'huiming', name: '', author: '', lineage: [], colors: { day: {}, night: {} }, look: 'auto', wall: { day: '', night: '', blur: 0 }, chatAlpha: 100, uiFont: '', readFont: '', fontUrl: '',
      readSize: 100, lineHeight: 0, radius: 100, bubble: 'flat', avatar: 'tall', avatarSize: 100, width: HM_FIELDS.chat_width, css: '',
      layout: { mes: 'letter', top: 'bar', send: 'bar', sendFill: false, name: '', quote: '', info: { id: true, token: true, timer: true, time: true } }, banner: { bot: null, user: null },
      icons: { style: '', chip: 'none', size: 100, labels: false, names: {}, slots: {} }, stickers: [], frames: { bot: null, user: null }, textures: {} };
  }
  function themeColor(t, mode, key) {
    return t.colors[mode][key] || THEME_COLORS.filter(function (c) { return c.key === key; })[0][mode];
  }
  function bothModes(day, night) { return 'var(--hm-light-value, ' + day + ') var(--hm-dark-value, ' + night + ')'; }

  function colorCss(t) {
    var out = [];
    THEME_COLORS.forEach(function (c) {
      var day = t.colors.day[c.key], night = t.colors.night[c.key];
      if (!c.vars || (!day && !night)) return;
      c.vars.forEach(function (name) {
        var base = HM_VARS[name];
        var side = function (mode, to) {
          var was = to && readColor(base[mode]);
          if (!was) return base[mode];
          var hex = c.same ? to : shiftColor(was.hex, c[mode], to);
          return was.a < 1 ? rgbaText(hex, was.a) : hex;
        };
        out.push(name + ': ' + bothModes(side('day', day), side('night', night)) + base.bang + ';');
      });
      if (c.key !== 'accent') return;
      // 勾选框的底色是拆成 R G B 三个变量的，勾的颜色按底色深浅选
      ['R', 'G', 'B'].forEach(function (ch, i) {
        var base = HM_VARS['--SmartThemeCheckboxBgColor' + ch];
        out.push('--SmartThemeCheckboxBgColor' + ch + ': ' + bothModes(day ? hexRgb(day)[i] : base.day, night ? hexRgb(night)[i] : base.night) + ' !important;');
      });
      var tick = function (hex) { return toLab(hex)[0] > 0.68 ? '#252525' : '#ffffff'; };
      out.push('--hm-checkbox-tick: ' + bothModes(tick(day || c.day), tick(night || c.night)) + ';');
    });
    return out.length ? ':root {\n  ' + out.join('\n  ') + '\n}\n' : '';
  }

  function wallCss(t) {
    var day = t.wall.day || t.wall.night, night = t.wall.night || t.wall.day, css = '';
    if (day) {
      css += ':root {\n  --bss-wall-day: url("' + day + '");\n  --bss-wall-night: url("' + night + '");\n  --bss-wall: ' + bothModes('var(--bss-wall-day)', 'var(--bss-wall-night)') + ';\n}\n' +
        ':is(#bg1, #bg_custom) {\n  background-image: var(--bss-wall) !important;\n  background-size: cover !important;\n  background-position: center !important;' +
        (t.wall.blur ? '\n  filter: blur(' + t.wall.blur + 'px) !important;\n  transform: scale(1.06);' : '') + '\n}\n';
    }
    if (t.chatAlpha < 100) {
      css += ':root { --SmartThemeChatTintColor: color-mix(in srgb, var(--hm-canvas) ' + t.chatAlpha + '%, transparent) !important; }\n' +
        // 酒馆关掉模糊时会给顶栏和输入框强制上底色，选择器要更重才压得住
        'html body:is(.bubblechat, .no-blur) :is(#top-bar, #send_form) { background-color: color-mix(in srgb, var(--hm-reading-overlay-bg) ' + Math.round(50 + t.chatAlpha / 2) + '%, transparent) !important; }\n';
    }
    return css;
  }

  function fontCss(t) {
    var own = t.fontUrl ? '"bss-font", ' : '', css = '';
    if (t.fontUrl) css += '@font-face { font-family: "bss-font"; src: url("' + t.fontUrl + '"); font-display: swap; }\n';
    if (t.uiFont) css += ':root { --mainFontFamily: ' + t.uiFont + '; }\n';
    if (t.readFont || own) css += ':is(#chat .mes_text, #chat .mes_reasoning, #send_textarea) { font-family: ' + own + (t.readFont || 'var(--mainFontFamily)') + '; }\n';
    if (t.readSize !== 100) css += ':root { --hm-reading-size: calc(var(--fontScale) * clamp(17px, 16px + 0.13vw, 18px) * ' + t.readSize / 100 + '); }\n';
    if (t.lineHeight) css += ':root, body.bubblechat #chat .mes .mes_block { --hm-reading-line: ' + t.lineHeight + ' !important; }\n';
    return css;
  }

  function shapeCss(t) {
    var css = '', r = t.radius / 100, avatar = THEME_AVATARS[t.avatar], size = t.avatarSize / 100;
    if (r !== 1) css += ':root {\n  --hm-control-radius: ' + 6 * r + 'px;\n  --hm-textarea-radius: ' + 8 * r + 'px;\n  --hm-card-radius: ' + 10 * r + 'px;\n  --hm-popup-radius: ' + 12 * r + 'px;\n}\n';
    if (t.avatar !== 'tall' || size !== 1) {
      // 头像右边有名字和三行小字，头像再矮也要给它们留够高度，不然会压到正文
      css += ':root {\n  --hm-avatar-width: calc(var(--mainFontSize) * ' + 3.75 * size + ');\n  --hm-avatar-height: calc(var(--mainFontSize) * ' + 3.75 * avatar.ratio * size + ');\n' +
        '  --bss-head: max(var(--hm-avatar-height), calc(var(--hm-name-line) + 3 * var(--hm-meta-line)));\n' +
        '  --hm-message-header-space: calc(var(--hm-avatar-offset) + var(--bss-head) + var(--hm-header-gap));\n}\n' +
        'body #chat .mes:not(.smallSysMes, [ch_name="SillyTavern System"]) :is(.mesAvatarWrapper, .ch_name) { min-block-size: var(--bss-head); }\n';
      if (avatar.radius) css += 'body #chat .mes .avatar, body #chat .mes .avatar img { border-radius: ' + avatar.radius + '; }\n';
    }
    if (t.bubble === 'card' || t.layout.mes === 'chat') css += ':root {\n  --bss-bot: ' + bothModes(themeColor(t, 'day', 'botBubble'), themeColor(t, 'night', 'botBubble')) + ';\n  --bss-user: ' + bothModes(themeColor(t, 'day', 'userBubble'), themeColor(t, 'night', 'userBubble')) + ';\n}\n';
    if (t.bubble === 'card' && t.layout.mes !== 'chat') {
      var mes = 'body.bubblechat #chat > .mes:not(.smallSysMes, [is_system="true"], [ch_name="SillyTavern System"])';
      css += mes + ' {\n  --bss-gap: clamp(6px, 2cqi, 14px);\n  width: calc(100% - 2 * var(--bss-gap));\n  margin: 10px var(--bss-gap) 0;\n  box-sizing: border-box;\n  border: 1px solid var(--hm-ui-border);\n  border-radius: calc(var(--hm-card-radius) * 1.4);\n  background-color: var(--bss-bot);\n}\n' +
        mes + '[is_user="true"] { background-color: var(--bss-user); }\n' +
        mes + '::before { display: none !important; }\n';
    }
    return css;
  }
  // 晦明默认跟着系统日夜走；也能锁成一套
  function lookCss(t) {
    if (t.look === 'auto') return '';
    var day = t.look === 'day';
    return ':root:root {\n  color-scheme: only ' + (day ? 'light' : 'dark') + ' !important;\n  --hm-light-value: ' + (day ? 'initial' : '') + ';\n  --hm-dark-value: ' + (day ? '' : 'initial') + ';\n}\n';
  }
  function tuneCss(t) { return lookCss(t) + colorCss(t) + wallCss(t) + fontCss(t) + shapeCss(t) + layoutCss(t); }

  function themeContrast(t) {
    var out = [];
    [['day', '日间'], ['night', '夜间']].forEach(function (m) {
      if (t.look !== 'auto' && t.look !== m[0]) return;
      var bubble = t.bubble === 'card' || t.layout.mes === 'chat';
      [['reading', bubble ? 'botBubble' : 'canvas'], ['dialogue', bubble ? 'botBubble' : 'canvas'], ['italic', bubble ? 'botBubble' : 'canvas'], ['reading', bubble ? 'userBubble' : ''], ['text', 'surface']].forEach(function (pair) {
        if (!pair[1]) return;
        var ratio = Core.contrast(themeColor(t, m[0], pair[0]), themeColor(t, m[0], pair[1]));
        var label = function (key) { return THEME_COLORS.filter(function (c) { return c.key === key; })[0].label; };
        if (ratio < 4) out.push(m[1] + '「' + label(pair[0]) + '」放在「' + label(pair[1]) + '」上有点看不清（' + ratio.toFixed(1) + '，建议 4.5 以上）');
      });
    });
    return out;
  }
