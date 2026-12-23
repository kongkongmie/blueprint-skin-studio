  /* ---------------- 「装饰」页：贴图、头像框、底纹 ---------------- */
  // 贴上去的第一个位置：[贴在哪, 横向, 纵向, x, y, 宽]
  var STICKER_SPOTS = {
    branch: ['bot', 'right', 'top', -6, -14, 118], sprig: ['bot', 'right', 'bottom', 2, 4, 46], bloom: ['bot', 'right', 'top', 10, 10, 40], stars: ['bot', 'right', 'top', 14, 10, 58], hang: ['top', 'right', 'bottom', 24, -80, 116],
    moons: ['bot', 'right', 'top', 16, 14, 118], cat: ['bot', 'left', 'top', 14, -20, 76], tape: ['bot', 'center', 'top', 0, -13, 108], tape2: ['bot', 'center', 'top', 0, -13, 108], stamp: ['bot', 'right', 'bottom', 12, 10, 104],
    corner: ['bot', 'left', 'top', 5, 5, 58], divider: ['bot', 'center', 'bottom', 0, 4, 190]
  };
  function currentSticker() { return S.theme.stickers[S.pick]; }
  function addThemeSticker(src) {
    var tile = src.type === 'deco' && DECO[src.name].tile, spot = src.type === 'deco' && STICKER_SPOTS[src.name], last = currentSticker();
    if (tile) spot = ['top', 'center', 'bottom', 0, -DECO[src.name].h, DECO[src.name].w];
    spot = spot || [last ? last.host : 'bot', 'right', 'top', 12, 12, src.type === 'lib' ? 32 : 96];
    snapshot();
    S.theme.stickers.push({ src: src, host: spot[0], back: false, ax: spot[1], ay: spot[2], x: spot[3], y: spot[4], w: spot[5], rot: 0, flip: false, flipY: false, alpha: 100 });
    S.pick = S.theme.stickers.length - 1; updateTheme();
  }
  function removeSticker(i) { snapshot(); S.theme.stickers.splice(i, 1); S.pick = -1; updateTheme(); }
  function selectSticker(i) { S.pick = i; syncThemeForm(); [STAGES.day, STAGES.night].forEach(function (st) { if (!st.ready) return; st.pickEl = null; placePick(st); }); }

  function drawDecorTab() {
    var t = S.theme, s = currentSticker(), at = 'stickers.' + S.pick + '.';
    $$('#theme-shelf button').forEach(function (b) { b.classList.toggle('on', b.dataset.shelf === S.shelf); });
    redraw($('#theme-shelf-body'), S.shelf === 'lib' ? '<div class="libhead">' + libStyles('data-shelfstyle', S.shelfStyle || 'duotone') + '</div>' + libHtml(S.shelfStyle || 'duotone')
      : S.shelf === 'own' ? '<div class="srow"><button class="btn" data-ownpic>传一张图</button><input class="in" data-ownlink placeholder="或贴图片链接 https://…" inputmode="url" style="flex:1"><button class="btn sm" data-ownlinkgo>贴上</button></div><p class="hint">透明底的 PNG 效果最好。贴链接的图不能旋转和改透明度。</p><div class="shelf">' + Object.keys(THEME_IMAGES).map(function (id) { return '<button data-ownid="' + id + '" title="再贴一次"><i style="background-image:' + thumb({ type: 'img', id: id }) + '"></i></button>'; }).join('') + '</div>'
      : '<div class="shelf">' + Object.keys(DECO).filter(function (n) { return DECO[n].kind === S.shelf; }).map(function (n) { return '<button data-deco="' + n + '"><i' + (DECO[n].tile ? ' class="tile"' : '') + ' style="background-image:' + thumb({ type: 'deco', name: n }) + '"></i>' + DECO[n].label + '</button>'; }).join('') + '</div>');
    redraw($('#theme-stickers'), t.stickers.map(function (x, i) { return '<button data-pick="' + i + '" title="' + HOSTS[x.host].label + '"' + (i === S.pick ? ' class="on"' : '') + ' style="background-image:' + thumb(x.src) + '"></button>'; }).join(''));

    var box = $('#theme-sticker-edit'); box.hidden = !s;
    if (s) redraw(box, '<div class="srow"><label for="stk-host">贴在</label><select class="in" id="stk-host" data-t="' + at + 'host">' + Object.keys(HOSTS).map(function (h) { return '<option value="' + h + '"' + (h === s.host ? ' selected' : '') + '>' + HOSTS[h].label + '</option>'; }).join('') + '</select>' +
        (HOSTS[s.host].backOnly || HOSTS[s.host].fixed ? '' : '<div class="seg" data-tseg="' + at + 'back"><button data-v="false">盖在上面</button><button data-v="true">垫在文字后</button></div>') + '</div>' +
      sliderHtml('大小', at + 'w', isTile(s) ? 6 : 12, isTile(s) ? 160 : 600, 1, 'px') +
      (s.src.type === 'url' ? '' : (isTile(s) ? '' : sliderHtml('旋转', at + 'rot', -180, 180, 1, '°')) + sliderHtml('浓淡', at + 'alpha', 5, 100, 5, '%') +
        '<div class="srow"><button class="btn sm" data-stk="flip">左右翻</button><button class="btn sm" data-stk="flipY">上下翻</button></div>') +
      (s.src.type === 'deco' || s.src.type === 'lib' ? colorHtml(at + 'src.color', s.src.color) : '') +
      '<div class="srow"><button class="btn sm" data-stk="copy">再来一个</button><button class="btn sm" data-stk="up">移到最上层</button><button class="btn sm" data-stk="del">删掉</button></div>');

    var none = t.base !== 'import' && (t.layout.mes === 'banner' || t.layout.mes === 'text');
    redraw($('#theme-frames'), none ? '<p class="hint">现在的楼层排版没有小头像，换成信头、聊天软件或书页就能用。</p>' : [['bot', '角色'], ['user', '我']].map(function (w) {
      var f = t.frames[w[0]], own = f && f.src.type !== 'deco';
      return '<div class="frow"><span>' + w[1] + '</span><div class="opts" data-frame="' + w[0] + '"><button data-v=""' + (f ? '' : ' class="on"') + '>没有</button>' + Object.keys(DECO).filter(function (n) { return DECO[n].kind === 'frame'; }).map(function (n) {
        return '<button data-v="' + n + '" title="' + DECO[n].label + '" aria-label="' + DECO[n].label + '"' + (f && f.src.name === n ? ' class="on"' : '') + ' style="background-image:' + thumb({ type: 'deco', name: n }) + '"></button>';
      }).join('') + '<button data-v="own"' + (own ? ' class="on" style="background-image:' + thumb(f.src) + '"></button>' : '>传图</button>') + '</div>' +
        (f ? '<div class="more">' + sliderHtml('大小', 'frames.' + w[0] + '.size', 90, 220, 2, '%') + (own ? '' : colorHtml('frames.' + w[0] + '.src.color', f.src.color)) + '</div>' : '') + '</div>';
    }).join(''));
    redraw($('#theme-textures'), Object.keys(SURFACES).map(function (k) {
      var x = t.textures[k], path = 'textures.' + k + '.';
      return '<div class="frow"><span>' + SURFACES[k] + '</span><div class="opts" data-tex="' + k + '"><button data-v=""' + (x ? '' : ' class="on"') + '>没有</button>' + Object.keys(TEXTURES).map(function (n) {
        var d = TEXTURES[n];
        return '<button data-v="' + n + '" title="' + d.label + '" aria-label="' + d.label + '"' + (x && x.name === n ? ' class="on"' : '') + ' style="background-repeat:repeat;background-size:' + d.w * .55 + 'px;background-image:url(\'' + svgUrl(d.w, d.h, paint(d.svg, '#777')) + '\')"></button>';
      }).join('') + '<button data-v="own"' + (x && x.src ? ' class="on" style="background-image:' + thumb(x.src) + '"></button>' : '>传图</button>') + '</div>' +
        (x ? '<div class="more">' + (x.src && x.src.type === 'url' ? '' : sliderHtml('浓淡', path + 'strength', 3, 100, 1, '%')) + (x.fit === 'cover' ? '' : sliderHtml('大小', path + 'scale', 30, 400, 5, '%')) +
          (x.src ? '<div class="seg" data-tseg="' + path + 'fit"><button data-v="cover">铺满</button><button data-v="tile">一块块拼</button></div>' : colorHtml(path + 'color', x.color)) + '</div>' : '') + '</div>';
    }).join(''));
  }

  function bindDecorTab(left) {
    var change = function (fn) { snapshot(); fn(S.theme); updateTheme(); };
    left.addEventListener('input', function (e) { var path = e.target.dataset.tpaint; if (path) { markEdit(); setAt(S.theme, path, e.target.value); applyAllStages(); } });
    left.addEventListener('change', function (e) { if (e.target.dataset.tpaint) updateTheme(); });
    left.addEventListener('click', function (e) {
      var b = e.target.closest('button'), d = b && b.dataset, s = currentSticker(); if (!b) return;
      var frame = b.closest('[data-frame]'), tex = b.closest('[data-tex]');
      if (d.shelf) { S.shelf = d.shelf; syncThemeForm(); }
      else if (d.shelfstyle) { S.shelfStyle = d.shelfstyle; syncThemeForm(); }
      else if (d.deco) addThemeSticker({ type: 'deco', name: d.deco });
      else if (d.lib && b.closest('#theme-shelf-body')) addThemeSticker({ type: 'lib', style: S.shelfStyle || 'duotone', name: d.lib });
      else if (d.ownpic !== undefined) pickPicture(false, addThemeSticker);
      else if (d.ownlinkgo !== undefined) takeLink($('[data-ownlink]'), addThemeSticker);
      else if (d.ownid) imageRatio(THEME_IMAGES[d.ownid]).then(function (r) { addThemeSticker({ type: 'img', id: d.ownid, ratio: r }); });
      else if (d.pick) selectSticker(Number(d.pick) === S.pick ? -1 : Number(d.pick));
      else if (d.tpaintoff) change(function (t) { setAt(t, d.tpaintoff, undefined); });
      else if (d.stk === 'del') removeSticker(S.pick);
      else if (d.stk === 'copy') change(function (t) { t.stickers.push(Object.assign(clone(s), { x: s.x + 14, y: s.y + 14 })); S.pick = t.stickers.length - 1; });
      else if (d.stk === 'up') change(function (t) { t.stickers.push(t.stickers.splice(S.pick, 1)[0]); S.pick = t.stickers.length - 1; });
      else if (d.stk) change(function () { s[d.stk] = !s[d.stk]; });
      else if (frame) {
        var who = frame.dataset.frame, old = S.theme.frames[who], put = function (src) { change(function (t) { t.frames[who] = { src: src, size: old ? old.size : 124 }; }); };
        if (d.v === 'own') pickPicture(false, put); else if (d.v) {
          put({ type: 'deco', name: d.v });
          // 圆框套方头像会歪，顺手把头像换成圆的
          if (S.theme.base !== 'import' && !DECO[d.v].square && S.theme.avatar !== 'round') { S.theme.avatar = 'round'; updateTheme(); toast('这是圆框，头像也换成圆的了'); }
        } else change(function (t) { t.frames[who] = null; });
      } else if (tex) {
        var key = tex.dataset.tex, was = S.theme.textures[key];
        if (d.v === 'own') pickPicture(true, function (src) { change(function (t) { t.textures[key] = { name: 'own', src: src, strength: 60, scale: 100, fit: 'cover' }; }); });
        else if (d.v) change(function (t) { t.textures[key] = { name: d.v, strength: was && !was.src ? was.strength : 22, scale: was && !was.src ? was.scale : 100, color: was && was.color }; });
        else change(function (t) { delete t.textures[key]; });
      }
    });
  }
