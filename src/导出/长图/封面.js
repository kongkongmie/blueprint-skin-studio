  async function renderCoverCanvas(pack, compiled, innerW, opts, scale) {
    var mode = opts.layout === 'night' ? 'night' : 'day';
    var tk = compiled.pack.tokens[mode];
    var tplName = { minimal: '空明极简', airy: '汐光珠光', crisp: '利落纸卡' }[compiled.pack.baseTemplate] || compiled.pack.baseTemplate;
    var dispName = String(pack.name || '').trim() || '未命名皮肤';
    var author = String(pack.author || '').replace(/^@+/, '').trim();
    var desc = String(pack.description || '').trim();
    var ver = String(compiled.pack.version || '1.0.0');
    var badges = [tplName, 'v' + ver];
    var lay = compiled.pack.layout || {};
    if ((lay.header && lay.header !== 'auto') || (lay.nav && lay.nav !== 'auto') || (lay.card && lay.card !== 'auto') || (lay.density && lay.density !== 'auto')) badges.push('自定义形态');
    var stkN = (compiled.pack.stickers || []).length;
    if (stkN) badges.push(stkN + ' 张贴纸');
    var d = compiled.pack.diy || {};
    var hasDiy = !!(String(d.panelCss || '').trim() || String(d.chatCss || '').trim() || Object.keys(d.iframes || {}).some(function (k) { return String(d.iframes[k] || '').trim(); }));
    if (hasDiy) badges.push('DIY CSS');
    if (opts.lite) badges.push('省电模式');

    var modes = (opts.layout === 'side' || opts.layout === 'stack') ? ['day', 'night'] : [mode];
    var swCols = innerW >= 780 && modes.length === 2 ? 2 : 1;
    var swHtml = modes.map(function (m) {
      var c = compiled.pack.tokens[m];
      var items = [
        ['主底', c.surface], ['内衬', c.sheet], ['墨色', c.ink], ['强调', c.accent],
        ['字色', c.onAccent], ['印章', c.gold], ['荧光', c.highlight], ['边框', c.border]
      ].map(function (it) {
        return '<div class="sw"><i style="background:' + it[1] + '"></i><b>' + it[0] + '</b><span>' + it[1] + '</span></div>';
      }).join('');
      return '<div class="sw-grp"><div class="sw-h">' + (m === 'day' ? '☀️ 日间色板 · DAY' : '🌙 夜间色板 · NIGHT') + '</div><div class="sw-grid">' + items + '</div></div>';
    }).join('');

    var fDisp = compiled.pack.tokens.fontDisplay === 'mono' ? 'ui-monospace,Consolas,monospace' : compiled.pack.tokens.fontDisplay === 'sans' ? '-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif' : '"Noto Serif SC","Songti SC",STSong,serif';
    var fBody = '-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei UI","Microsoft YaHei",sans-serif';
    var coverBg = tk.surface;
    var coverSheet = tk.sheet;
    var coverLine = tk.border;
    var swLine = mode === 'night' ? 'rgba(255,255,255,0.18)' : 'rgba(20,25,35,0.15)';

    var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' +
      '*{box-sizing:border-box;margin:0;padding:0}' +
      'html,body{background:transparent;font-family:' + fBody + ';color:' + tk.ink + '}' +
      '.card{width:' + innerW + 'px;padding:' + (innerW >= 780 ? '22px 26px' : '18px 20px') + ';background:' + coverBg + ';border:1px solid ' + coverLine + ';border-radius:16px;display:grid;gap:14px}' +
      '.top{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}' +
      '.brand{font:700 10px/1 ui-monospace,Consolas,monospace;letter-spacing:.14em;padding:5px 9px;border-radius:999px;background:' + tk.accent + ';color:' + tk.onAccent + '}' +
      '.tag{font-size:11px;padding:3px 9px;border-radius:999px;border:1px solid ' + coverLine + ';background:' + coverSheet + ';opacity:.88}' +
      '.ttl{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 12px}' +
      '.ttl h1{font:700 ' + (innerW >= 780 ? '28px' : '23px') + '/1.25 ' + fDisp + ';letter-spacing:.03em;color:' + tk.ink + '}' +
      '.author{font-size:13px;font-weight:600;padding:3px 10px;border-radius:999px;background:' + tk.accent + '1f;color:' + tk.accent + ';border:1px solid ' + tk.accent + '44}' +
      '.desc{font-size:13.5px;line-height:1.65;opacity:.82}' +
      '.sbox{display:grid;grid-template-columns:repeat(' + swCols + ',minmax(0,1fr));gap:12px 18px;padding:12px 14px;border-radius:12px;background:' + coverSheet + ';border:1px solid ' + coverLine + '}' +
      '.sw-h{font:600 11px/1.4 ' + fBody + ';opacity:.72;margin-bottom:8px;letter-spacing:.04em}' +
      '.sw-grid{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px}' +
      '.sw{display:grid;gap:3px;justify-items:center;min-width:0}' +
      '.sw i{display:block;width:100%;height:22px;border-radius:6px;border:1px solid ' + swLine + '}' +
      '.sw b{font-size:10px;font-weight:600;opacity:.85;white-space:nowrap}' +
      '.sw span{font:9.5px/1.1 ui-monospace,Consolas,monospace;opacity:.62;white-space:nowrap}' +
      (innerW < 500 ? '.sw-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px 8px}' : '') +
      '</style></head><body><div class="card">' +
      '<div class="top"><span class="brand">BLUEPRINT SKIN</span>' + badges.map(function (b) { return '<span class="tag">' + esc(b) + '</span>'; }).join('') + '</div>' +
      '<div class="ttl"><h1>' + esc(dispName) + '</h1>' + (author ? '<span class="author">@' + esc(author) + '</span>' : '') + '</div>' +
      (desc ? '<p class="desc">' + esc(desc) + '</p>' : '') +
      '<div class="sbox">' + swHtml + '</div>' +
      '</div></body></html>';

    var fr = document.createElement('iframe');
    fr.style.cssText = OFFSCREEN_FR_CSS + 'width:' + innerW + 'px;height:600px';
    fr.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fr);
    try {
      fr.srcdoc = html;
      await waitIframeReady(fr, function (d) { return !!(d.querySelector && d.querySelector('.card')); }, 1500);
      var doc = fr.contentDocument;
      await waitDocImagesAndFonts(doc);
      fr.style.height = '10px';
      void doc.documentElement.offsetHeight;
      var h = Math.max(80, Math.ceil(doc.querySelector('.card').getBoundingClientRect().height));
      fr.style.height = h + 'px';
      await nextFrame();
      return await renderDocToCanvas(doc, innerW, h, scale, new Map(), null);
    } finally {
      fr.remove();
    }
  }
  function drawRoundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
