  var __hub = __bpMod({ hostWindow: global });
  var COLOR_KEYS = ['surface', 'sheet', 'ink', 'accent', 'onAccent', 'gold', 'highlight', 'border'];
  function cleanHex(v, fb) {
    var s = String(v || '').trim();
    var m3 = /^#?([0-9a-fA-F]{3})$/.exec(s);
    if (m3) return ('#' + m3[1][0]+m3[1][0]+m3[1][1]+m3[1][1]+m3[1][2]+m3[1][2]).toLowerCase();
    var m6 = /^#?([0-9a-fA-F]{6})$/.exec(s);
    if (m6) return ('#' + m6[1]).toLowerCase();
    return fb || null;
  }
  function hexToRgb(h) {
    var s = (cleanHex(h, '#808080') || '#808080').slice(1);
    var n = parseInt(s, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function lum(hex) {
    var c = hexToRgb(hex).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    var l1 = lum(a), l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function autoId(name) {
    var s = String(name || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    if (s) return s;
    var h = 2166136261, str = String(name || 'skin');
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return 'skin-' + (h >>> 0).toString(16).padStart(8, '0').slice(0, 6);
  }
  function compileSkinPack(raw) {
    var pack = __hub.normalizeSkinPack(raw);
    var tone = 'u:' + pack.id;
    var res = __hub.upsertCustomSkin(pack);
    var scoped = {
      panel: __hub.sanitizeAndScopeCss(pack.diy.panelCss, 'panel', tone),
      chat: __hub.sanitizeAndScopeCss(pack.diy.chatCss, 'chat', tone),
      iframes: {
        all: __hub.sanitizeAndScopeCss(pack.diy.iframes.all, 'iframe', tone),
        '10': __hub.sanitizeAndScopeCss(pack.diy.iframes['10'], 'iframe', tone),
        '12': __hub.sanitizeAndScopeCss(pack.diy.iframes['12'], 'iframe', tone),
        '15': __hub.sanitizeAndScopeCss(pack.diy.iframes['15'], 'iframe', tone),
        '15b': __hub.sanitizeAndScopeCss(pack.diy.iframes['15b'], 'iframe', tone, true),
        '17': __hub.sanitizeAndScopeCss(pack.diy.iframes['17'], 'iframe', tone)
      }
    };
    return {
      pack: pack,
      tone: tone,
      dp: res.dpPalette,
      hostCss: res.hostCss,
      iframeCss: res.iframeCss,
      scoped: scoped,
      warnings: res.warnings
    };
  }
  global.BPSkinCore = Object.freeze({
    version: __hub.version,
    validateSkinImport: __hub.validateSkinImport,
    COLOR_KEYS: COLOR_KEYS,
    cleanHex: cleanHex,
    autoId: autoId,
    contrast: contrast,
    normalizeSkinPack: __hub.normalizeSkinPack,
    compileSkinPack: compileSkinPack,
    sanitizeAndScopeCss: __hub.sanitizeAndScopeCss,
    cssFor: __hub.cssFor,
    polishCss: __hub.polishCss,
    polishJs: __hub.polishJs,
    cleanUrl: __hub.cleanUrl,
    stickerLayerHtml: __hub.stickerLayerHtml,
    moduleKeys: __hub.moduleKeys
  });
})(typeof window !== 'undefined' ? window : globalThis);
/* ==== BP_SKIN_CORE END ==== */
