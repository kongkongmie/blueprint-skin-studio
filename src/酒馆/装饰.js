  /* ---------------- 装饰：贴图、花边、头像框、底纹 → CSS ---------------- */
  // 酒馆主题不能加新元素，所以贴图都画在 ::after（花边在 ::before）的背景里，一处能叠很多张
  var MES_ANY = '#chat > .mes:not(.smallSysMes, [ch_name="SillyTavern System"])';
  var HOSTS = {
    bot: { label: '每条角色楼层', el: MES_ANY + '[is_user="false"]', z: 6, floor: true }, user: { label: '每条我的楼层', el: MES_ANY + '[is_user="true"]', z: 6, floor: true },
    top: { label: '顶栏', el: '#top-bar', z: 1 }, send: { label: '输入框', el: '#send_form', z: 3, rel: true }, chat: { label: '聊天区背景', el: '#chat', backOnly: true }, screen: { label: '整个屏幕', el: 'body', z: 3004, fixed: true }
  };
  var SURFACES = { chat: '聊天区', bot: '角色气泡', user: '我的气泡', top: '顶栏', send: '输入框', panel: '面板' };
  var TOPMOST = 'html body:not(#_)';   // 底子里有些规则很重，借一个不存在的 id 压过它们
  // 自己传的图放在这里，主题里只记编号；同一张图用几次都只存一份
  var THEME_IMAGES = {};

  function libBody(src) { return ICON_LIB[src.style].icons[src.name] || ICON_LIB.regular.icons[src.name] || ''; }
  function libBox(src) { var box = ICON_LIB[src.style].icons[src.name] ? ICON_LIB[src.style].box : 256; return '0 0 ' + box + ' ' + box; }
  function dual(day, night) { return day === night ? day : bothModes(day, night); }
  function accentHex(t, mode) { return t.base === 'import' ? readCssColor(t.fields.quote_text_color).hex : themeColor(t, mode, 'accent'); }
  function eachMode(t, color, make) {
    if (color) return make(color);
    return dual(make(accentHex(t, 'day')), t.base === 'import' ? make(accentHex(t, 'day')) : make(accentHex(t, 'night')));
  }
  // 宽高比：高 / 宽
  function srcRatio(src) { return src.type === 'deco' ? DECO[src.name].h / DECO[src.name].w : src.type === 'lib' ? 1 : src.ratio || 1; }
  // turn = { rot, flip, flipY, alpha }：直接画进 SVG，背景图本身不能旋转
  function imageCss(t, src, turn) {
    turn = turn || {};
    var plain = !turn.rot && !turn.flip && !turn.flipY && (turn.alpha === undefined || turn.alpha === 100);
    if (src.type === 'url') return 'url("' + src.url + '")';   // 外链图不能包进 SVG，转不了
    if (src.type === 'img' && plain) return 'var(--bss-img-' + src.id + ')';
    var ratio = srcRatio(src), w = 100, h = 100 * ratio, box = turnedBox(100, ratio, turn.rot);
    var wrap = function (inner) {
      return 'url("' + svgUrl(+box.w.toFixed(2), +box.h.toFixed(2), '<g opacity="' + (turn.alpha === undefined ? 1 : turn.alpha / 100) + '" transform="translate(' + (box.w / 2).toFixed(2) + ' ' + (box.h / 2).toFixed(2) + ') rotate(' + (turn.rot || 0) + ') scale(' + (turn.flip ? -1 : 1) + ' ' + (turn.flipY ? -1 : 1) + ') translate(' + -w / 2 + ' ' + (-h / 2).toFixed(2) + ')">' + inner + '</g>') + '")';
    };
    if (src.type === 'img') return wrap('<image width="' + w + '" height="' + h.toFixed(2) + '" preserveAspectRatio="none" href="' + (THEME_IMAGES[src.id] || '') + '"/>');
    var body = src.type === 'deco' ? DECO[src.name].svg : libBody(src), view = src.type === 'deco' ? '0 0 ' + DECO[src.name].w + ' ' + DECO[src.name].h : libBox(src);
    return eachMode(t, src.color, function (color) { return wrap('<svg width="' + w + '" height="' + h.toFixed(2) + '" viewBox="' + view + '">' + paint(body, color) + '</svg>'); });
  }
  function turnedBox(w, ratio, rot) {
    var h = w * ratio, r = (rot || 0) * Math.PI / 180, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
    return { w: w * c + h * s, h: w * s + h * c };
  }
  function isBehind(s) { return HOSTS[s.host].backOnly || (s.back && !HOSTS[s.host].fixed); }
  function isTile(s) { return s.src.type === 'deco' && !!DECO[s.src.name].tile; }

  // 位置从最近的边算起：楼层有长有短，手机电脑宽度也不同，这样贴在角上的还在角上
  function stickerLayer(t, s, pad) {
    var box = turnedBox(s.w, srcRatio(s.src), s.rot), px = function (n) { return +n.toFixed(1) + 'px'; };
    var axis = function (side, near, far, off, a, b) { return side === near ? px(a + off) : side === far ? 'calc(100% - ' + px(b + off) + ')' : 'calc(50% + ' + px(off + (a - b) / 2) + ')'; };
    var img = imageCss(t, s.src, s);
    var y = axis(s.ay, 'top', 'bottom', s.y, pad.t, pad.b);
    if (isTile(s)) return { img: img, at: '0 ' + y, size: px(s.w) + ' ' + px(box.h), repeat: 'repeat-x' };
    return { img: img, at: axis(s.ax, 'left', 'right', s.x, pad.l, pad.r) + ' ' + y, size: px(box.w) + ' ' + px(box.h), repeat: 'no-repeat' };
  }
  function padFor(list) {
    var pad = { t: 0, r: 0, b: 0, l: 0 };
    list.forEach(function (s) {
      var out = Math.ceil(Math.max(0, -s.y)); if (s.ay === 'top') pad.t = Math.max(pad.t, out); else if (s.ay === 'bottom') pad.b = Math.max(pad.b, out);
      if (isTile(s)) return;
      out = Math.ceil(Math.max(0, -s.x)); if (s.ax === 'left') pad.l = Math.max(pad.l, out); else if (s.ax === 'right') pad.r = Math.max(pad.r, out);
    });
    return pad;
  }

  function textureLayer(t, x) {
    if (!x || !x.name) return null;
    if (x.src) return { img: imageCss(t, x.src, { alpha: x.strength }), at: x.fit === 'cover' ? 'center' : '0 0', size: x.fit === 'cover' ? 'cover' : Math.round(1.2 * x.scale) + 'px auto', repeat: x.fit === 'cover' ? 'no-repeat' : 'repeat' };
    var d = TEXTURES[x.name], k = x.scale / 100;
    return { img: eachMode(t, x.color, function (color) { return 'url("' + svgUrl(d.w, d.h, '<g opacity="' + x.strength / 100 + '">' + paint(d.svg, color) + '</g>') + '")'; }), at: '0 0', size: +(d.w * k).toFixed(1) + 'px ' + +(d.h * k).toFixed(1) + 'px', repeat: 'repeat' };
  }

  function decorCss(t) {
    var css = '', none = { t: 0, r: 0, b: 0, l: 0 }, room = 0;
    Object.keys(HOSTS).forEach(function (key) {
      var host = HOSTS[key], mine = t.stickers.filter(function (s) { return s.host === key; }), behind = function (s) { return isBehind(s); };
      // 垫在文字后面的，和底纹一起画在自己的背景上
      var back = mine.filter(behind).map(function (s) { return stickerLayer(t, s, none); }), texture = textureLayer(t, t.textures[key]);
      // 聊天软件排版里，气泡是正文那一块
      var bubble = (key === 'bot' || key === 'user') && t.base !== 'import' && t.layout.mes === 'chat';
      if (texture && bubble) css += 'body ' + host.el + ' .mes_text {\n' + layersCss([texture]) + '}\n'; else if (texture) back.push(texture);
      if (back.length) css += TOPMOST + (host.fixed ? '' : ' ' + host.el) + ' {\n' + layersCss(back) + '}\n';
      [['::after', function (s) { return !behind(s) && !isTile(s); }], ['::before', function (s) { return !behind(s) && isTile(s); }]].forEach(function (p) {
        var list = mine.filter(p[1]); if (!list.length) return;
        var pad = padFor(list);
        css += TOPMOST + (host.fixed ? '' : ' ' + host.el) + p[0] + ' {\n  content: "";\n  display: block !important;\n  position: ' + (host.fixed ? 'fixed' : 'absolute') + ';\n  inset: ' + [pad.t, pad.r, pad.b, pad.l].map(function (n) { return -n + 'px'; }).join(' ') +
          ';\n  inline-size: ' + (host.fixed ? 'calc(100dvw + ' + (pad.l + pad.r) + 'px)' : 'auto') + ';\n  block-size: ' + (host.fixed ? 'calc(100dvh + ' + (pad.t + pad.b) + 'px)' : 'auto') + ';\n  z-index: ' + host.z + ';\n  pointer-events: none;\n' + layersCss(list.map(function (s) { return stickerLayer(t, s, pad); })) + '}\n';
        if (pad.t && host.floor) room = Math.max(room, pad.t);
        if (host.rel) css += 'body ' + host.el + ' { position: relative; }\n';
      });
    });
    var top = t.base === 'import' ? 'bar' : t.layout.top;
    if (top === 'bar' || top === 'pill') t.stickers.forEach(function (s) { if (s.host === 'top' && isTile(s) && s.ay === 'bottom') room = Math.max(room, -s.y + 2); });   // 顶栏垂下来的花边
    if (room || top === 'pill') css += TOPMOST + ' #chat { padding-block-start: calc(var(--bss-room-bar, 0px) + ' + room + 'px); }\n';   // 第一条楼层探出去的贴图别被顶栏切掉
    var panel = textureLayer(t, t.textures.panel);
    if (panel) css += 'html body #top-settings-holder .drawer-content {\n' + layersCss([panel]) + '}\n';
    ['bot', 'user'].forEach(function (who) {
      var f = t.frames[who]; if (!f) return;
      var el = TOPMOST + ' ' + HOSTS[who].el + ' .avatar';
      if (t.base !== 'import' && (t.layout.mes === 'banner' || t.layout.mes === 'text')) return;   // 这两种排版没有小头像
      css += el + ' { position: relative; overflow: visible; }\n' + el + '::after { content: ""; position: absolute; inset: ' + (100 - f.size) / 2 + '%; z-index: 2; pointer-events: none; background: ' + imageCss(t, f.src) + ' center / 100% 100% no-repeat; }\n';
    });
    return css;
  }
  // 拆成几条属性写，不动元素原来的底色
  function layersCss(layers) {
    return [['image', 'img'], ['position', 'at'], ['size', 'size'], ['repeat', 'repeat']].map(function (p) { return '  background-' + p[0] + ': ' + layers.map(function (l) { return l[p[1]]; }).join(',\n    ') + ';\n'; }).join('');
  }

  function eachSrc(t, fn) {
    t.stickers.forEach(function (s) { fn(s.src); });
    [t.frames.bot, t.frames.user].forEach(function (f) { if (f) fn(f.src); });
    [t.banner.bot, t.banner.user].forEach(function (s) { if (s) fn(s); });
    Object.keys(t.textures).forEach(function (k) { if (t.textures[k] && t.textures[k].src) fn(t.textures[k].src); });
    Object.keys(t.icons.slots).forEach(function (k) { fn(t.icons.slots[k]); });
  }
  function usedImages(t) { var ids = {}; eachSrc(t, function (s) { if (s.type === 'img') ids[s.id] = THEME_IMAGES[s.id]; }); return ids; }
  // 图标和装饰对任何主题都能用；布局只认晦明底子
  function extraCss(t) {
    var css = iconCss(t) + decorCss(t), images = usedImages(t), vars = Object.keys(images).map(function (id) { return '  --bss-img-' + id + ': url("' + images[id] + '");\n'; }).join('');
    var packs = {}; eachSrc(t, function (s) { if (s.type === 'lib') packs[s.style === 'pixel' ? 'pixelarticons' : 'Phosphor Icons'] = 1; });
    if (t.icons.style) packs[t.icons.style === 'pixel' ? 'pixelarticons' : 'Phosphor Icons'] = 1;
    if (Object.keys(packs).length) css = '/* 图标：' + Object.keys(packs).join('、') + '，MIT 许可 */\n' + css;
    return vars ? ':root {\n' + vars + '}\n' + css : css;
  }
