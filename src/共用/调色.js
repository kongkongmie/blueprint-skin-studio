  /* ---------------- 对比度 ---------------- */
  function contrastIssues(p) {
    var out = [];
    ['day', 'night'].forEach(function (m) {
      var c = p.tokens[m], L = m === 'day' ? '日间' : '夜间', r;
      if ((r = Core.contrast(c.ink, c.surface)) < 4.5) out.push([m, 'ink', L + '：主墨色和卡片主底对比只有 ' + r.toFixed(2) + ':1，长段文字可能看不清（建议 ≥ 4.5）']);
      if ((r = Core.contrast(c.ink, c.sheet)) < 4) out.push([m, 'ink', L + '：主墨色和次级内衬对比 ' + r.toFixed(2) + ':1，内衬上的字偏淡']);
      if ((r = Core.contrast(c.onAccent, c.accent)) < 3) out.push([m, 'onAccent', L + '：按钮字色压在强调色上只有 ' + r.toFixed(2) + ':1，按钮文字会糊（建议 ≥ 3）']);
      if ((r = Core.contrast(c.accent, c.surface)) < 2.2) out.push([m, 'accent', L + '：强调色和底色太接近（' + r.toFixed(2) + ':1），高亮不显眼']);
      if ((r = Core.contrast(c.gold, c.surface)) < 1.8) out.push([m, 'gold', L + '：印章色几乎融进底色（' + r.toFixed(2) + ':1）']);
    });
    return out;
  }
  function renderContrast() {
    var list = contrastIssues(S.pack);
    $('#contrast').innerHTML = list.length
      ? list.map(function (x) { return '<div class="note warn">' + esc(x[2]) + '</div>'; }).join('') + '<div class="note info">只是温和提醒，不影响导出。可以点「◐ 一键修正对比度」只调亮度、不改色相。</div>'
      : '<div class="note ok">✓ 日夜两态的字色、按钮字、强调色对比都在舒适范围里。</div>';
    var b = $('#cnt-b'); b.hidden = !list.length; b.textContent = list.length;
  }

  /* ---------------- 色彩推算（HSL） ---------------- */
  function toHsl(hex) {
    var c = hex.slice(1).match(/../g).map(function (x) { return parseInt(x, 16) / 255; });
    var r = c[0], g = c[1], b = c[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0;
    if (mx !== mn) {
      var d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
    }
    return [h, s, l];
  }
  function fromHsl(h, s, l) {
    h = ((h % 360) + 360) % 360; s = Math.min(1, Math.max(0, s)); l = Math.min(1, Math.max(0, l));
    var f = function (n) { var k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    return '#' + [f(0), f(8), f(4)].map(function (v) { return ('0' + Math.round(v * 255).toString(16)).slice(-2); }).join('');
  }
  function clampN(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function baseHue(c) {
    // 底色几乎没彩度时，借强调色的色相给暗底一点点倾向
    var s = toHsl(c.surface), a = toHsl(c.accent);
    return s[1] < 0.08 ? [a[0], 0.05] : [s[0], s[1]];
  }
  function ensureContrast(fg, bg, min, dir) {
    var h = toHsl(fg), i = 0;
    while (Core.contrast(fromHsl(h[0], h[1], h[2]), bg) < min && i++ < 60) h[2] = clampN(h[2] + (dir > 0 ? 0.015 : -0.015), 0, 1);
    return fromHsl(h[0], h[1], h[2]);
  }
  function dayToNight(d) {
    var bh = baseHue(d), A = toHsl(d.accent), G = toHsl(d.gold), Hh = toHsl(d.highlight), I = toHsl(d.ink);
    var sat = clampN(bh[1] * 0.55, 0.05, 0.22);
    var n = {
      surface: fromHsl(bh[0], sat, 0.10), sheet: fromHsl(bh[0], sat, 0.145), surfaceAlpha: d.surfaceAlpha,
      ink: fromHsl(I[1] > 0.08 ? I[0] : bh[0], clampN(sat * 0.9, 0.06, 0.2), 0.91),
      accent: fromHsl(A[0], clampN(A[1] * 0.85, 0.32, 0.72), clampN(Math.max(A[2], 0.68), 0.66, 0.76)),
      gold: fromHsl(G[0], clampN(G[1] * 0.9, 0.3, 0.6), clampN(Math.max(G[2], 0.68), 0.64, 0.74)),
      highlight: fromHsl(Hh[0], clampN(Hh[1] * 0.8, 0.25, 0.7), 0.6),
      border: fromHsl(bh[0], clampN(sat, 0.06, 0.16), 0.25)
    };
    n.onAccent = fromHsl(A[0], 0.4, 0.1);
    n.ink = ensureContrast(n.ink, n.surface, 10, 1);
    n.accent = ensureContrast(n.accent, n.surface, 4.5, 1);
    return n;
  }
  function nightToDay(n) {
    var bh = baseHue(n), A = toHsl(n.accent), G = toHsl(n.gold), Hh = toHsl(n.highlight), I = toHsl(n.ink);
    var sat = clampN(bh[1] * 1.1 + 0.12, 0.14, 0.5);
    var d = {
      surface: fromHsl(bh[0], sat, 0.975), sheet: fromHsl(bh[0], sat * 0.9, 0.945), surfaceAlpha: n.surfaceAlpha,
      ink: fromHsl(I[1] > 0.06 ? I[0] : bh[0], clampN(sat * 0.6, 0.1, 0.3), 0.19),
      accent: fromHsl(A[0], clampN(A[1], 0.35, 0.7), clampN(Math.min(A[2], 0.44), 0.32, 0.44)),
      gold: fromHsl(G[0], clampN(G[1], 0.35, 0.6), 0.42),
      highlight: fromHsl(Hh[0], clampN(Hh[1], 0.4, 0.8), 0.78),
      border: fromHsl(bh[0], clampN(sat * 0.8, 0.12, 0.35), 0.86)
    };
    d.onAccent = fromHsl(A[0], 0.5, 0.985);
    d.ink = ensureContrast(d.ink, d.surface, 10, -1);
    d.accent = ensureContrast(d.accent, d.surface, 4.5, -1);
    return d;
  }
  function fixContrast() {
    snapshot();
    var n = 0;
    ['day', 'night'].forEach(function (m) {
      var c = S.pack.tokens[m], dir = m === 'day' ? -1 : 1, before = JSON.stringify(c);
      c.ink = ensureContrast(c.ink, c.surface, 4.5, dir);
      c.ink = ensureContrast(c.ink, c.sheet, 4, dir);
      c.accent = ensureContrast(c.accent, c.surface, 2.2, dir);
      var onDir = Core.contrast('#ffffff', c.accent) > Core.contrast('#000000', c.accent) ? 1 : -1;
      c.onAccent = ensureContrast(c.onAccent, c.accent, 3, onDir);
      if (JSON.stringify(c) !== before) n++;
    });
    fillForm(); update();
    toast(n ? '已调整亮度，色相不变' : '对比度本来就没问题', n ? 'ok' : '');
  }

