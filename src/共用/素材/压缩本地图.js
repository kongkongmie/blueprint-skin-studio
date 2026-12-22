  // V1.7.3 本地图先压一遍：转 WebP，限长边和体积（动图、SVG 不动，只限大小）
  var SHRINK = { asset: { side: 1600, bytes: 400 * 1024 }, sticker: { side: 800, bytes: 200 * 1024 } };
  var RAW_MAX = 1024 * 1024;
  function shrinkImage(file, kind) {
    var lim = SHRINK[kind] || SHRINK.asset;
    if (/svg|gif/.test(file.type)) {
      if (file.size > RAW_MAX) return Promise.reject(new Error((/gif/.test(file.type) ? '动图' : 'SVG') + '超过 1 MB，请先压小再用'));
      return Promise.resolve(file);
    }
    return new Promise(function (ok, fail) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        URL.revokeObjectURL(u);
        var k = Math.min(1, lim.side / Math.max(im.naturalWidth, im.naturalHeight));
        var w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(im, 0, 0, w, h);
        var q = 0.86;
        (function go() {
          cv.toBlob(function (blob) {
            if (!blob) { fail(new Error('浏览器压不了这张图')); return; }
            if (blob.size > lim.bytes && q > 0.45) { q -= 0.12; go(); return; }
            if (blob.size > lim.bytes && cv.width > 320) {   // 质量压到底还大：再缩一圈
              var c2 = document.createElement('canvas'); c2.width = Math.round(cv.width * 0.75); c2.height = Math.round(cv.height * 0.75);
              c2.getContext('2d').drawImage(cv, 0, 0, c2.width, c2.height); cv = c2; q = 0.8; go(); return;
            }
            var base = String(file.name || 'image').replace(/\.[^.]+$/, '');
            var out = new File([blob.size < file.size || k < 1 ? blob : file], blob.size < file.size || k < 1 ? base + '.webp' : file.name, { type: blob.size < file.size || k < 1 ? 'image/webp' : file.type });
            ok(out);
          }, 'image/webp', q);
        })();
      };
      im.onerror = function () { URL.revokeObjectURL(u); fail(new Error('读不了这张图')); };
      im.src = u;
    });
  }
  function shrinkNote(a, b) { return b.size < a.size ? '（已压缩 ' + fmtBytes(a.size) + ' → ' + fmtBytes(b.size) + '）' : '（' + fmtBytes(b.size) + '）'; }
  function localFileUrl(file, key) {
    if (S.local[key]) URL.revokeObjectURL(S.local[key]);
    S.local[key] = URL.createObjectURL(file);
    return LOCAL_HOST + encodeURIComponent(key) + '/' + encodeURIComponent(file.name.replace(/[^\w.\-一-鿿]/g, '_').slice(0, 60));
  }
  var stkSeq = 0;
  function addLocalSticker(file, at) {
    if (!/^image\//.test(file.type)) { toast('只能贴图片文件', 'err'); return; }
    shrinkImage(file, 'sticker').then(function (small) {
      addSticker(localFileUrl(small, 'stk' + Date.now().toString(36) + (stkSeq++)), at);
      toast('已用本地图「' + file.name + '」预览' + shrinkNote(file, small) + '——导出前记得换成 https 公链', 'ok');
    }, function (e) { toast(e.message, 'err'); });
  }
