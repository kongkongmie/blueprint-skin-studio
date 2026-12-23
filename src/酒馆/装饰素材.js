  /* ---------------- 自带的装饰：花边、角花、头像框、底纹。都是手画的 SVG，A 会换成选的颜色 ---------------- */
  // tile：横着一直铺过去的花边；kind：在素材面板里归到哪一组
  var DECO = (function () {
    var petal = function (x, y, r, turn) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + turn + ') scale(' + r + ')"><path d="M0 0C-9-6-9-17 0-22 9-17 9-6 0 0Z" fill="A" fill-opacity=".22" stroke="A" stroke-width="1.1"/><path d="M0-3V-15" stroke="A" stroke-width=".8"/></g>'; };
    var flower = function (x, y, r) { return [0, 72, 144, 216, 288].map(function (d) { return petal(x, y, r, d); }).join('') + '<circle cx="' + x + '" cy="' + y + '" r="' + 3.4 * r + '" fill="A"/>'; };
    var leaf = function (x, y, turn, r) { return '<path transform="translate(' + x + ' ' + y + ') rotate(' + turn + ') scale(' + (r || 1) + ')" d="M0 0C5-8 15-9 23-3 16 5 7 6 0 0ZM2 0 17-3" fill="A" fill-opacity=".16" stroke="A" stroke-width="1"/>'; };
    var star = function (x, y, r, solid) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + r + ')" d="M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10Z" fill="A"' + (solid ? '' : ' fill-opacity=".3" stroke="A" stroke-width="1"') + '/>'; };
    var line = function (d, w) { return '<path d="' + d + '" fill="none" stroke="A" stroke-width="' + (w || 1.3) + '" stroke-linecap="round" stroke-linejoin="round"/>'; };
    var ring = function (n, draw) { var s = ''; for (var i = 0; i < n; i++) s += '<g transform="rotate(' + 360 / n * i + ' 60 60)">' + draw(i) + '</g>'; return s; };
    var torn = function (inner) { return '<path d="M4 3 0 7l4 4-4 4 4 4-4 4 4 4-4 4 3 3H137l3-4-4-4 4-4-4-4 4-4-4-4 4-4-3-3Z" fill="A" fill-opacity=".42"/>' + inner; };
    var stripes = ''; for (var i = 0; i < 9; i++) stripes += '<path d="M' + (8 + i * 15) + ' 34 ' + (18 + i * 15) + ' 3" stroke="#fff" stroke-opacity=".45" stroke-width="5"/>';
    var dots = ''; for (var j = 0; j < 22; j++) dots += '<circle cx="' + (13 + (j % 11) * 11.5) + '" cy="' + (j < 11 ? 12 : 25) + '" r="2" fill="#fff" fill-opacity=".7"/>';
    var moon = function (x, lit) { return '<circle cx="' + x + '" cy="16" r="9" fill="A" fill-opacity=".14" stroke="A" stroke-width="1"/>' + (lit === 2 ? '<circle cx="' + x + '" cy="16" r="9" fill="A"/>' : lit ? '<path d="M' + x + ' 7a9 9 0 0 ' + (lit > 0 ? 1 : 0) + ' 0 18' + (Math.abs(lit) === 1 ? ' 14 14 0 0 ' + (lit > 0 ? 0 : 1) + ' 0-18' : '') + 'Z" fill="A"/>' : ''); };

    return {
      branch: { label: '花枝', kind: 'deco', w: 150, h: 96, svg: line('M4 88C34 78 62 66 84 46 98 33 112 22 142 14') + leaf(28, 80, -62) + leaf(44, 72, 18) + leaf(60, 62, -70, .9) + leaf(98, 34, 30, .9) + leaf(118, 23, -52, .8) + flower(82, 44, .95) + flower(138, 17, .55) + '<circle cx="22" cy="68" r="2.4" fill="A"/><circle cx="106" cy="12" r="2" fill="A"/>' },
      sprig: { label: '小枝叶', kind: 'deco', w: 60, h: 120, svg: line('M30 116C28 84 34 44 30 8') + [[30, 96, -28], [30, 96, 208], [31, 74, -32], [31, 74, 212], [32, 52, -38], [32, 52, 218], [31, 32, -48], [31, 32, 228]].map(function (p) { return leaf(p[0], p[1], p[2], 1.05); }).join('') + leaf(30, 14, -90, .8) },
      bloom: { label: '单朵花', kind: 'deco', w: 64, h: 64, svg: flower(32, 33, 1.3) },
      stars: { label: '星光', kind: 'deco', w: 74, h: 60, svg: star(30, 32, 2.3, 1) + star(60, 14, 1, 1) + star(62, 46, .7) + star(8, 10, .6, 1) },
      hang: { label: '垂星', kind: 'deco', w: 132, h: 92, svg: [[14, 44, .7], [40, 70, 1.1], [68, 34, .8], [94, 60, 1], [118, 26, .6]].map(function (p, n) { return line('M' + p[0] + ' 0V' + (p[1] - 10 * p[2]), .8) + star(p[0], p[1], p[2], n % 2 === 0); }).join('') },
      moons: { label: '月相', kind: 'deco', w: 164, h: 32, svg: moon(16, 1) + moon(49, .5) + moon(82, 2) + moon(115, -.5) + moon(148, -1) },
      cat: { label: '猫耳', kind: 'deco', w: 112, h: 30, svg: '<path d="M6 30C6 17 9 6 14 2c7 3 17 13 22 28ZM106 30C106 17 103 6 98 2c-7 3-17 13-22 28Z" fill="A" fill-opacity=".85"/><path d="M13 30c0-9 1-15 3-19 5 4 9 11 12 19ZM99 30c0-9-1-15-3-19-5 4-9 11-12 19Z" fill="#fff" fill-opacity=".38"/>' },
      tape: { label: '斜纹胶带', kind: 'deco', w: 140, h: 37, svg: torn(stripes) },
      tape2: { label: '圆点胶带', kind: 'deco', w: 140, h: 37, svg: torn(dots) },
      stamp: { label: '邮戳', kind: 'deco', w: 118, h: 72, svg: '<circle cx="36" cy="36" r="32" fill="none" stroke="A" stroke-width="1.6"/><circle cx="36" cy="36" r="24" fill="none" stroke="A" stroke-width=".9"/>' + line('M16 31H56M16 41H56', 1) + '<text x="36" y="39.5" font-family="serif" font-size="9" letter-spacing="1.5" text-anchor="middle" fill="A">1873</text>' + [18, 28, 38, 48].map(function (y) { return line('M70 ' + y + 'c8-6 12 6 20 0s12 6 20 0', 1.3); }).join('') },
      corner: { label: '卷草角花', kind: 'deco', w: 84, h: 84, svg: line('M3 81V24C3 12 12 3 24 3H81', 1.4) + line('M10 70V30C10 18 18 10 30 10H70', .8) + line('M10 44C24 44 34 38 32 28 31 21 21 21 21 28 21 33 27 34 28 30M44 10C44 24 38 34 28 32 21 31 21 21 28 21 33 21 34 27 30 28') + leaf(38, 38, 45, .9) + '<circle cx="81" cy="3" r="2.4" fill="A"/><circle cx="3" cy="81" r="2.4" fill="A"/>' },
      divider: { label: '花饰分隔', kind: 'deco', w: 220, h: 20, svg: line('M4 10H84M136 10H216', 1) + star(110, 10, .9, 1) + '<circle cx="94" cy="10" r="2" fill="A"/><circle cx="126" cy="10" r="2" fill="A"/><path d="m84 10 4-3 4 3-4 3ZM136 10l-4-3-4 3 4 3Z" fill="A" fill-opacity=".5"/>' },

      lace: { label: '蕾丝', kind: 'edge', tile: true, w: 24, h: 18, svg: '<path d="M0 0H24V5A12 12 0 0 1 0 5Z" fill="A" fill-opacity=".85"/><circle cx="12" cy="9.5" r="2.6" fill="#fff" fill-opacity=".85"/><circle cx="5" cy="5" r="1.3" fill="#fff" fill-opacity=".85"/><circle cx="19" cy="5" r="1.3" fill="#fff" fill-opacity=".85"/><path d="M0 5a12 12 0 0 0 24 0" fill="none" stroke="A"/>' },
      scallop: { label: '波浪', kind: 'edge', tile: true, w: 20, h: 10, svg: '<path d="M0 0H20C20 6 15.500 10 10 10S0 6 0 0Z" fill="A" fill-opacity=".75"/>' },
      pearls: { label: '珠链', kind: 'edge', tile: true, w: 14, h: 12, svg: '<path d="M0 6H14" stroke="A" stroke-width=".8"/><circle cx="7" cy="6" r="4.2" fill="A" fill-opacity=".8"/><circle cx="5.600" cy="4.500" r="1.300" fill="#fff" fill-opacity=".8"/>' },
      stitch: { label: '缝线', kind: 'edge', tile: true, w: 14, h: 6, svg: '<path d="M2 3H10" stroke="A" stroke-width="1.6" stroke-linecap="round"/>' },
      vine: { label: '藤蔓', kind: 'edge', tile: true, w: 60, h: 20, svg: line('M0 10C10 2 20 2 30 10S50 18 60 10', 1.1) + leaf(12, 4.500, 38, .5) + leaf(42, 15.500, -38, .5) },
      zig: { label: '锯齿', kind: 'edge', tile: true, w: 12, h: 8, svg: '<path d="M0 0H12L6 8Z" fill="A" fill-opacity=".8"/>' },

      ring: { label: '双线圈', kind: 'frame', w: 120, h: 120, svg: '<circle cx="60" cy="60" r="50" fill="none" stroke="A" stroke-width="2.4"/><circle cx="60" cy="60" r="55" fill="none" stroke="A" stroke-width=".9"/>' + [0, 90, 180, 270].map(function (d) { return '<g transform="rotate(' + d + ' 60 60)">' + star(60, 5, .55, 1) + '</g>'; }).join('') },
      wreath: { label: '叶环', kind: 'frame', w: 120, h: 120, svg: '<circle cx="60" cy="60" r="50" fill="none" stroke="A" stroke-width="1"/>' + ring(18, function (n) { return leaf(60, 10, n % 2 ? 28 : -24, .62); }) },
      petals: { label: '花环', kind: 'frame', w: 120, h: 120, svg: '<circle cx="60" cy="60" r="50" fill="none" stroke="A" stroke-width="1.4"/>' + flower(22, 92, .62) + flower(38, 105, .42) + flower(100, 26, .5) + leaf(48, 109, 8, .7) + leaf(12, 78, -80, .7) + leaf(106, 40, 70, .6) },
      dotring: { label: '珠环', kind: 'frame', w: 120, h: 120, svg: ring(30, function () { return '<circle cx="60" cy="7.500" r="3.300" fill="A" fill-opacity=".85"/>'; }) },
      catring: { label: '猫耳圈', kind: 'frame', w: 120, h: 120, svg: '<path d="M17 38C14 22 16 8 21 3c9 3 20 9 26 16M103 38C106 22 104 8 99 3c-9 3-20 9-26 16" fill="A" fill-opacity=".75" stroke="A" stroke-width="2"/><circle cx="60" cy="60" r="50" fill="none" stroke="A" stroke-width="3"/>' },
      bracket: { label: '取景框', kind: 'frame', square: true, w: 120, h: 120, svg: line('M6 30V6H30M90 6H114V30M114 90V114H90M30 114H6V90', 3) },
      double: { label: '双线方框', kind: 'frame', square: true, w: 120, h: 120, svg: '<rect x="4" y="4" width="112" height="112" fill="none" stroke="A" stroke-width="2"/><rect x="9" y="9" width="102" height="102" fill="none" stroke="A" stroke-width=".8"/>' + [[4, 4], [116, 4], [4, 116], [116, 116]].map(function (p) { return '<rect x="' + (p[0] - 4) + '" y="' + (p[1] - 4) + '" width="8" height="8" fill="A"/>'; }).join('') }
    };
  })();

  // 底纹：一小块平铺。a 是画线的颜色
  var TEXTURES = {
    dots: { label: '圆点', w: 18, h: 18, svg: '<circle cx="4.500" cy="4.500" r="1.400" fill="A"/><circle cx="13.500" cy="13.500" r="1.400" fill="A"/>' },
    grid: { label: '方格', w: 22, h: 22, svg: '<path d="M0 .5H22M.5 0V22" stroke="A"/>' },
    lines: { label: '横线', w: 20, h: 28, svg: '<path d="M0 27.500H20" stroke="A"/>' },
    slash: { label: '斜纹', w: 12, h: 12, svg: '<path d="M-3 3 3-3M0 12 12 0M9 15 15 9" stroke="A" stroke-width="1.500"/>' },
    check: { label: '格子布', w: 32, h: 32, svg: '<path d="M0 0H16V32H0ZM0 0H32V16H0Z" fill="A" fill-opacity=".45"/>' },
    stars: { label: '碎星', w: 64, h: 64, svg: '<path d="M16 8c.6 4 2 6 6 7-4 1-5.400 3-6 7-.6-4-2-6-6-7 4-1 5.400-3 6-7ZM48 38c.5 3 1.500 4.500 5 5-3.500.5-4.500 2-5 5-.5-3-1.500-4.500-5-5 3.500-.5 4.500-2 5-5Z" fill="A"/><circle cx="46" cy="14" r="1.200" fill="A"/><circle cx="14" cy="48" r="1.200" fill="A"/>' },
    hearts: { label: '小心', w: 44, h: 44, svg: '<path d="M11 15C5 11 5 6 8.500 6 10 6 11 7.500 11 8.500 11 7.500 12 6 13.500 6 17 6 17 11 11 15ZM33 37c-6-4-6-9-2.500-9 1.500 0 2.500 1.500 2.500 2.500 0-1 1-2.500 2.500-2.500 3.500 0 3.500 5-2.500 9Z" fill="A"/>' },
    paper: { label: '纸纹', w: 160, h: 160, svg: '<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .3 0 0 0 0 .3 0 0 0 0 .3 0 0 0 .9 -.25"/></filter><rect width="160" height="160" filter="url(#n)"/>' }
  };

  function svgUrl(w, h, body, box) {
    return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="' + (box || '0 0 ' + w + ' ' + h) + '">' + body + '</svg>').replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%2F/g, '/').replace(/'/g, '%27');
  }
  function paint(svg, color) { return svg.replace(/"A"/g, '"' + color + '"').replace(/currentColor/g, color); }
