  function injectShareFreezeCss(doc, extraCss) {
    setFrameStyle(doc, 'bp-share-freeze',
      '*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;animation-duration:0s!important;animation-delay:0s!important;scrollbar-width:none!important}' +
      '::-webkit-scrollbar{display:none!important}' + (extraCss || ''));
  }
  function applyShareExpand(doc, mode, expand) {
    Array.prototype.forEach.call(doc.querySelectorAll('details.custom-bpx-log,details.custom-bpx-log-seeds,details.bpa-round-fold,.mes_text>details'), function (dt) {
      dt.open = !!expand;
    });
    var tlHead = doc.querySelector('.btl-head');
    if (tlHead) {
      var tlOpen = tlHead.getAttribute('aria-expanded') === 'true';
      if (!!expand !== tlOpen) tlHead.click();
    }
    Array.prototype.forEach.call(doc.querySelectorAll('.hc-layer'), function (el) {
      el.classList.toggle('on', !!expand);
    });
    Array.prototype.forEach.call(doc.querySelectorAll('iframe[data-tid]'), function (f) {
      var d = f.contentDocument; if (!d || !d.documentElement) return;
      injectShareFreezeCss(d, '');
      var tid = f.getAttribute('data-tid');
      if (tid === '10') {
        var tb = d.querySelector('.tb'); if (tb) tb.classList.remove('bpx-folded');
        Array.prototype.forEach.call(d.querySelectorAll('.tb-voice'), function (v) { v.classList.toggle('bpx-voice-on', !!expand); });
      } else if (tid === '12') {
        d.documentElement.setAttribute('data-theme', mode);
        var bv = d.getElementById('bp-vision'), bvh = d.getElementById('bv-head');
        if (bv) {
          if (expand) { bv.removeAttribute('data-fold'); bv.setAttribute('data-open', ''); }
          else { bv.setAttribute('data-fold', ''); bv.removeAttribute('data-open'); }
        }
        if (bvh) bvh.setAttribute('aria-expanded', expand ? 'true' : 'false');
      } else if (tid === '15') {
        var pc = d.getElementById('post-it-card'), cc = d.getElementById('collapsible-content');
        if (pc) {
          pc.classList.toggle('light-mode', mode === 'day');
          pc.classList.toggle('dark-mode', mode === 'night');
        }
        if (cc) cc.classList.toggle('open', !!expand);
      } else if (tid === '17') {
        var gh = d.querySelector('.greenhouse');
        if (gh) gh.classList.toggle('night', mode === 'night');
      }
    });
  }
  async function measureAndCaptureDoc(fr, doc, colW, scale, cache, stats) {
    Array.prototype.forEach.call(doc.querySelectorAll('iframe[data-tid]'), fitFrame);
    await waitMs(40);
    Array.prototype.forEach.call(doc.querySelectorAll('iframe[data-tid]'), fitFrame);
    await waitDocImagesAndFonts(doc);
    await nextFrame();
    fr.style.height = '10px';
    void doc.documentElement.offsetHeight;
    var h = Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight, Math.ceil(doc.body.getBoundingClientRect().height));
    h = Math.max(80, Math.ceil(h));
    fr.style.height = h + 'px';
    await nextFrame();
    await nextFrame();
    return renderDocToCanvas(doc, colW, h, scale, cache, stats);
  }
  async function renderBgLayer(bg, width, height, scale) {
    var fr = document.createElement('iframe');
    fr.style.cssText = OFFSCREEN_FR_CSS + 'width:' + width + 'px;height:' + height + 'px';
    fr.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fr);
    try {
      fr.srcdoc = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:' + width + 'px;height:' + height + 'px;background:' + bg.bg + '}</style></head><body></body></html>';
      await waitIframeReady(fr, function (d) { return !!(d.body && d.head); }, 1500);
      await nextFrame();
      return await renderDocToCanvas(fr.contentDocument, width, height, scale, new Map(), null);
    } finally {
      fr.remove();
    }
  }
  async function captureStageMode(mode, colW, opts, scale, cache, stats, seq) {
    var bg = opts.bgMode === 'auto' ? SHARE_AUTO_BG[mode] : BGS.filter(function (b) { return b.key === S.bg; })[0];
    var transparentBody = !!(opts.panel && opts.panelPages);
    var fr = document.createElement('iframe');
    fr.style.cssText = OFFSCREEN_FR_CSS + 'width:' + colW + 'px;height:1400px';
    fr.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fr);
    try {
      fr.srcdoc = stageDoc(true);
      await waitIframeReady(fr, function (d) { return !!d.getElementById('fruit-heart-v6') && !!d.getElementById('chat'); }, 2500);
      if (seq !== shareSeq) return null;
      var doc = fr.contentDocument;
      await Promise.all(Array.prototype.map.call(doc.querySelectorAll('iframe[data-tid]'), function (sub) {
        return waitIframeReady(sub, function (d) { return !!(d.body && d.body.firstChild); }, 1800);
      }));
      if (seq !== shareSeq) return null;
      var tempSt = { fr: fr, ready: true, mode: mode, shareOpts: { bg: bg, lite: opts.lite, skipSentinel: true, skipEditMode: true } };
      wireStage(tempSt);
      applyStage(tempSt);
      var labs = doc.querySelectorAll('.stg-lab');
      if (labs[0]) labs[0].classList.add('sh-lab-panel');
      if (labs[1]) labs[1].classList.add('sh-lab-chat');
      if (!opts.chrome) {
        if (labs[0]) labs[0].textContent = '主脑面板';
        if (labs[1]) labs[1].textContent = '聊天楼层与美化卡';
      }
      var extraCss = 'html,body{height:auto!important;min-height:0!important;overflow:visible!important}' +
        (transparentBody ? 'body{background:transparent!important}' : '') +
        '#top-bar,#send_form{position:relative!important}' +
        '.wrap{padding-bottom:' + (opts.chrome ? '0' : '14px') + '!important}';
      if (!opts.chrome) extraCss += '#top-bar,#send_form,.mes_reasoning_details{display:none!important}';
      if (!opts.panel) extraCss += '.sh-lab-panel,#fruit-heart-v6{display:none!important}';
      if (!opts.chat) extraCss += '.sh-lab-chat,#chat{display:none!important}';
      injectShareFreezeCss(doc, extraCss);
      applyShareExpand(doc, mode, opts.expand);
      await waitMs(40);
      if (seq !== shareSeq) return null;

      var mainCv = await measureAndCaptureDoc(fr, doc, colW, scale, cache, stats);
      var subPages = [];
      if (opts.panel && opts.panelPages && seq === shareSeq) {
        var subExtra = 'html,body{height:auto!important;min-height:0!important;overflow:visible!important}' +
          'body{background:transparent!important}' +
          '#top-bar,#send_form,#chat,.wrap>.stg-lab:not(.sh-sub-lab){display:none!important}' +
          '.wrap{padding:4px 12px 10px!important}' +
          '.sh-sub-lab{margin:10px 2px 8px!important}';
        var subLab = doc.createElement('div');
        subLab.className = 'stg-lab sh-sub-lab';
        var fh = doc.getElementById('fruit-heart-v6');
        fh.parentNode.insertBefore(subLab, fh);
        injectShareFreezeCss(doc, subExtra);
        tempSt.shareOpts.skipFrames = true;
        for (var pIdx = 0; pIdx < SHARE_SUB_PAGES.length; pIdx++) {
          if (seq !== shareSeq) return null;
          var pg = SHARE_SUB_PAGES[pIdx];
          var nav = doc.querySelector('.fh-nav-item[data-nav="' + pg[0] + '"]');
          if (!nav) continue;
          subLab.textContent = '主脑子页 · ' + pg[1];
          showStagePanelPage(tempSt, nav);
          if (pg[0] === 'entries') {
            var grp = doc.querySelector('[data-preview-group]');
            if (grp && (grp.getAttribute('aria-expanded') === 'true') !== !!opts.expand) {
              grp.setAttribute('aria-expanded', String(!!opts.expand));
              var sp = grp.querySelector('span'); if (sp) sp.textContent = opts.expand ? '收起' : '展开';
              if (grp.nextElementSibling) grp.nextElementSibling.hidden = !opts.expand;
            }
          }
          await waitMs(30);
          var subCv = await measureAndCaptureDoc(fr, doc, colW, scale, cache, stats);
          subPages.push(subCv);
        }
      }
      return { mode: mode, bg: bg, transparentBody: transparentBody, main: mainCv, subPages: subPages };
    } finally {
      fr.remove();
    }
  }
