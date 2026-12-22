  // ex（可选）：{ opts, onStep } —— 无界面模式（发表弹窗用）：不碰分享弹窗，返回 { blob, w, h }；失败抛错
  async function generateShareImage(ex) {
    var seq = ++shareSeq;
    var opts = clone(ex ? ex.opts : shareOpts);
    if (!opts.cover && !opts.panel && !opts.chat) opts.chat = true;
    var step = function (t) { if (ex) { if (ex.onStep) ex.onStep(t); } else shareSetBusy(true, t); };
    if (!ex) {
      if (!shareUrl) $('#share-img').hidden = true;
      shareUiSync();
      $('#share-warn').hidden = true;
      $('#share-meta').textContent = '渲染中…';
    }
    step('准备皮肤与资源…');

    var cache = new Map();
    var stats = { failedUrls: new Set() };
    try {
      var compiled = localize(Core.compileSkinPack(previewPack()));
      var colW = Number(opts.width) || 520;
      var sc = Number(opts.scale) || 2;
      var modes = opts.layout === 'side' || opts.layout === 'stack' ? ['day', 'night'] : [opts.layout];
      var gap = 18, pad = 22, hdrCss = 36;
      var innerW = opts.layout === 'side' ? colW * 2 + gap : colW;

      var cols = [];
      if (opts.panel || opts.chat) {
        for (var i = 0; i < modes.length; i++) {
          if (seq !== shareSeq) return;
          step('正在渲染' + (modes[i] === 'day' ? '日间' : '夜间') + '界面（' + (i + 1) + '/' + modes.length + '）…');
          var colRes = await captureStageMode(modes[i], colW, opts, sc, cache, stats, seq);
          if (!colRes || seq !== shareSeq) return;
          if (colRes.transparentBody) {
            var totalContentCss = Math.round(colRes.main.height / sc);
            colRes.subPages.forEach(function (sub) { totalContentCss += Math.round(sub.height / sc); });
            colRes.bgLayer = await renderBgLayer(colRes.bg, colW, totalContentCss, sc);
          }
          cols.push(colRes);
        }
      }

      var coverCv = null;
      if (opts.cover) {
        if (seq !== shareSeq) return;
        step('正在生成封面名片与色卡…');
        coverCv = await renderCoverCanvas(previewPack(), compiled, innerW, opts, sc);
      }
      if (seq !== shareSeq) return;
      step('正在合成高清长图…');

      var coverH = coverCv ? Math.round(coverCv.height / sc) : 0;
      var colContentH = function (c) {
        var ch = Math.round(c.main.height / sc);
        c.subPages.forEach(function (sub) { ch += Math.round(sub.height / sc); });
        return hdrCss + ch;
      };
      var colsAreaH = 0;
      if (cols.length) {
        colsAreaH = opts.layout === 'side'
          ? Math.max.apply(null, cols.map(colContentH))
          : cols.reduce(function (sum, c, idx) { return sum + colContentH(c) + (idx ? gap : 0); }, 0);
      }
      var cssW = innerW + pad * 2;
      var footY = pad + (coverH ? coverH + (colsAreaH ? gap : 0) : 0) + colsAreaH + 22;
      var cssH = footY + 18;

      var isMob = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      var MAX_DIM = isMob ? 8192 : 28000, MAX_AREA = isMob ? 16000000 : 64000000;
      var rawW = Math.round(cssW * sc), rawH = Math.round(cssH * sc);
      var fit = Math.min(1, MAX_DIM / rawW, MAX_DIM / rawH, Math.sqrt(MAX_AREA / (rawW * rawH)));
      var outSc = sc * fit;
      var outW = Math.max(1, Math.round(cssW * outSc)), outH = Math.max(1, Math.round(cssH * outSc));

      var out = document.createElement('canvas');
      out.width = outW; out.height = outH;
      var ctx = out.getContext('2d');
      var darkPoster = opts.layout === 'night';
      ctx.fillStyle = darkPoster ? '#0e1116' : '#ece9e1';
      ctx.fillRect(0, 0, outW, outH);

      var px = function (v) { return v * outSc; };
      var curY = pad;
      if (coverCv) {
        ctx.save();
        ctx.shadowColor = darkPoster ? 'rgba(0,0,0,0.45)' : 'rgba(22,30,45,0.12)';
        ctx.shadowBlur = px(20); ctx.shadowOffsetY = px(6);
        drawRoundRectPath(ctx, px(pad), px(curY), px(innerW), px(coverH), px(16));
        ctx.fillStyle = compiled.pack.tokens[opts.layout === 'night' ? 'night' : 'day'].surface;
        ctx.fill();
        ctx.restore();
        ctx.drawImage(coverCv, px(pad), px(curY), px(innerW), px(coverH));
        curY += coverH + (colsAreaH ? gap : 0);
      }

      for (var ci = 0; ci < cols.length; ci++) {
        var col = cols[ci];
        var chCss = colContentH(col);
        var cxCss = opts.layout === 'side' ? pad + ci * (colW + gap) : pad;
        var cyCss = opts.layout === 'side' ? curY : curY + cols.slice(0, ci).reduce(function (s, x) { return s + colContentH(x) + gap; }, 0);
        var isNightCol = col.mode === 'night';

        ctx.save();
        ctx.shadowColor = darkPoster ? 'rgba(0,0,0,0.5)' : 'rgba(20,28,42,0.14)';
        ctx.shadowBlur = px(22); ctx.shadowOffsetY = px(8);
        drawRoundRectPath(ctx, px(cxCss), px(cyCss), px(colW), px(chCss), px(14));
        ctx.fillStyle = isNightCol ? '#15181e' : '#f4f2ec';
        ctx.fill();
        ctx.restore();

        ctx.save();
        drawRoundRectPath(ctx, px(cxCss), px(cyCss), px(colW), px(chCss), px(14));
        ctx.clip();

        // 栏头
        ctx.fillStyle = isNightCol ? '#1c222d' : '#f9f7f2';
        ctx.fillRect(px(cxCss), px(cyCss), px(colW), px(hdrCss));
        ctx.fillStyle = isNightCol ? '#e8edf5' : '#23272e';
        ctx.font = '600 ' + px(12.5) + 'px -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillText(isNightCol ? '🌙 夜间预览 · NIGHT' : '☀️ 日间预览 · DAY', px(cxCss + 14), px(cyCss + hdrCss / 2));
        ctx.fillStyle = isNightCol ? '#8d99aa' : '#7b8088';
        ctx.font = '500 ' + px(11) + 'px ui-monospace,Consolas,monospace';
        ctx.textAlign = 'right';
        ctx.fillText(colW + 'px' + (opts.lite ? ' · 省电' : '') + ' · ' + col.bg.label, px(cxCss + colW - 14), px(cyCss + hdrCss / 2));
        ctx.fillStyle = isNightCol ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(px(cxCss), px(cyCss + hdrCss - 1), px(colW), Math.max(1, px(1)));

        // 内容区
        var bodyY = cyCss + hdrCss;
        if (col.bgLayer) {
          ctx.drawImage(col.bgLayer, px(cxCss), px(bodyY), px(colW), px(col.bgLayer.height / sc));
        }
        var mainH = col.main.height / sc;
        ctx.drawImage(col.main, px(cxCss), px(bodyY), px(colW), px(mainH));
        var subY = bodyY + mainH;
        col.subPages.forEach(function (sub) {
          var sh = sub.height / sc;
          ctx.drawImage(sub, px(cxCss), px(subY), px(colW), px(sh));
          subY += sh;
        });
        ctx.restore();

        // 栏外描边
        ctx.save();
        drawRoundRectPath(ctx, px(cxCss) + 0.5, px(cyCss) + 0.5, px(colW) - 1, px(chCss) - 1, px(14));
        ctx.strokeStyle = isNightCol ? 'rgba(255,255,255,0.14)' : 'rgba(25,32,45,0.12)';
        ctx.lineWidth = Math.max(1, px(1));
        ctx.stroke();
        ctx.restore();
      }

      // 页脚
      ctx.fillStyle = darkPoster ? 'rgba(255,255,255,0.45)' : 'rgba(34,37,42,0.52)';
      ctx.font = '500 ' + px(11) + 'px -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('蓝图皮肤工坊 V1.6.5 生成 · 导入方式：蓝图主脑 → 综合设置 → 外观 → 自定义皮肤工坊与管理', outW / 2, px(footY));

      var blob = await new Promise(function (resolve, reject) {
        out.toBlob(function (b) { if (b) resolve(b); else reject(new Error('画布导出 PNG 失败')); }, 'image/png');
      });
      if (seq !== shareSeq) return;
      if (ex) return { blob: blob, w: outW, h: outH };

      if (shareUrl) URL.revokeObjectURL(shareUrl);
      shareBlob = blob;
      shareUrl = URL.createObjectURL(blob);
      var imgEl = $('#share-img');
      imgEl.src = shareUrl;
      imgEl.hidden = false;

      var kb = blob.size >= 1048576 ? (blob.size / 1048576).toFixed(2) + ' MB' : Math.round(blob.size / 1024) + ' KB';
      var scTag = fit < 0.99 ? (outSc.toFixed(1) + '×（已自动适配画布上限）') : (sc + '×');
      $('#share-meta').textContent = outW + ' × ' + outH + ' px · ' + kb + ' · ' + scTag;
      shareHasResult(true);

      if (stats.failedUrls.size) {
        var warnEl = $('#share-warn');
        warnEl.textContent = '⚠ 有 ' + stats.failedUrls.size + ' 个外链素材因图床防跨域限制或当前离线未能画入长图（已用留白代替）；本机文件预览的素材已正常画入。';
        warnEl.hidden = false;
      }
    } catch (e) {
      if (ex) throw e;
      if (seq !== shareSeq) return;
      $('#share-meta').textContent = '生成失败';
      shareHasResult(false);
      toast('生成长图失败：' + (e && e.message ? e.message : e), 'err');
    } finally {
      if (!ex && seq === shareSeq) shareSetBusy(false);
    }
  }
