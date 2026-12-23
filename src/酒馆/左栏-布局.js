  /* ---------------- 「布局」页：带小图的选项，和立绘排版的横幅图 ---------------- */
  var LAYOUT_PICS = (function () {
    var r = function (x, y, w, h, o, rx) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx === undefined ? 1.5 : rx) + '" fill="currentColor" opacity="' + o + '"/>'; };
    var lines = function (x, y, w, n) { var s = ''; for (var i = 0; i < n; i++) s += r(x, y + i * 5, i === n - 1 ? w * .6 : w, 2, .3); return s; };
    var chat = lines(12, 15, 36, 4);
    return {
      mes: { letter: r(6, 6, 10, 14, .8) + r(20, 7, 18, 3, .7) + r(20, 13, 12, 2, .3) + lines(6, 25, 48, 4), chat: r(5, 6, 8, 8, .8, 4) + r(16, 6, 30, 16, .28, 4) + r(47, 27, 8, 8, .8, 4) + r(20, 27, 24, 11, .5, 4), banner: r(0, 0, 60, 20, .45, 0) + r(6, 13, 20, 4, .95) + lines(6, 25, 48, 4), book: r(25, 5, 10, 10, .8, 5) + r(20, 18, 20, 3, .6) + lines(8, 26, 44, 4), text: r(6, 7, 14, 3, .8) + r(24, 8, 10, 2, .3) + lines(6, 15, 48, 6) },
      top: { bar: r(0, 0, 60, 7, .7, 0) + chat, pill: r(7, 3, 46, 7, .7, 4) + chat, bottom: lines(12, 6, 36, 4) + r(0, 28, 60, 6, .3, 0) + r(0, 37, 60, 7, .7, 0), side: r(0, 0, 8, 44, .7, 0) + lines(14, 8, 38, 6) },
      send: { bar: lines(8, 6, 44, 4) + r(0, 34, 60, 10, .6, 0), float: lines(8, 6, 44, 4) + r(5, 30, 50, 11, .6, 3), pill: lines(8, 6, 44, 4) + r(5, 31, 50, 9, .6, 5), line: lines(8, 6, 44, 4) + r(0, 32, 60, 1, .7, 0) + r(7, 37, 22, 2, .4) }
    };
  })();
  function bootLayoutTab() {
    $$('#theme-left [data-lay]').forEach(function (box) {
      var kind = box.dataset.lay;
      box.innerHTML = LAYOUTS[kind].map(function (l) { return '<button data-v="' + l[0] + '" title="' + (l[2] || l[1]) + '"><svg viewBox="0 0 60 44" aria-hidden="true">' + LAYOUT_PICS[kind][l[0]] + '</svg>' + l[1] + '</button>'; }).join('');
    });
  }
  function drawLayoutTab() {
    var t = S.theme;
    $$('#theme-left [data-lay]').forEach(function (box) { $$('button', box).forEach(function (b) { b.classList.toggle('on', b.dataset.v === t.layout[box.dataset.lay]); }); });
    redraw($('#theme-banner'), t.layout.mes !== 'banner' ? '' : [['bot', '角色的横幅'], ['user', '我的横幅']].map(function (w) {
      var src = t.banner[w[0]];
      return '<div class="wall"><span>' + w[1] + '</span><button class="pic' + (src ? ' on' : '') + '" data-banner="' + w[0] + '"' + (src ? ' style="background-image:' + thumb(src).replace(/"/g, '&quot;') + '"' : '') + '>选一张图</button>' + (src ? '<div class="acts"><button class="btn sm" data-bannerdel="' + w[0] + '">去掉</button></div>' : '') + '</div>';
    }).join('') + '<p>不选图就用角色头像。酒馆里的头像是小缩略图，铺开会有点糊，配一张大图最好看，但所有角色会共用它。</p>');
  }
  function bindLayoutTab(left) {
    left.addEventListener('click', function (e) {
      var b = e.target.closest('button'), box = b && b.closest('[data-lay]'); if (!b) return;
      if (box) { snapshot(); S.theme.layout[box.dataset.lay] = b.dataset.v; updateTheme(); }
      else if (b.dataset.banner) pickPicture(true, function (src) { snapshot(); S.theme.banner[b.dataset.banner] = src; updateTheme(); });
      else if (b.dataset.bannerdel) { snapshot(); S.theme.banner[b.dataset.bannerdel] = null; updateTheme(); }
    });
  }
