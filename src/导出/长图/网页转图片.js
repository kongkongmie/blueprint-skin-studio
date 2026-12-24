  var OFFSCREEN_FR_CSS = 'position:fixed;left:0;top:0;border:0;opacity:0;pointer-events:none;z-index:-9999;clip-path:inset(100%);';
  function nextFrame() {
    return Promise.race([
      new Promise(function (resolve) { window.requestAnimationFrame(function () { resolve(); }); }),
      waitMs(80)
    ]);
  }
  function waitMs(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
  function waitIframeReady(fr, checkFn, timeoutMs) {
    return new Promise(function (resolve) {
      var done = false, timer = 0, poll = 0;
      var finish = function () {
        if (done) return; done = true;
        if (timer) clearTimeout(timer);
        if (poll) clearInterval(poll);
        resolve();
      };
      var ready = function () {
        try {
          var d = fr.contentDocument;
          if (!d || d.readyState === 'loading') return false;
          return checkFn ? !!checkFn(d) : d.readyState === 'complete';
        } catch (_) { return false; }
      };
      if (ready()) { finish(); return; }
      fr.addEventListener('load', finish, { once: true });
      poll = setInterval(function () { if (ready()) finish(); }, 30);
      timer = setTimeout(finish, timeoutMs || 2500);
    });
  }
  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var rd = new FileReader();
      rd.onload = function () { resolve(String(rd.result || '')); };
      rd.onerror = function () { reject(new Error('读取二进制失败')); };
      rd.readAsDataURL(blob);
    });
  }
  function inlineViaImage(url) {
    return new Promise(function (resolve) {
      var done = false, im = new Image(), t = setTimeout(function () { if (!done) { done = true; resolve(null); } }, 8000);
      im.crossOrigin = 'anonymous';
      im.onload = function () {
        if (done) return; done = true; clearTimeout(t);
        try {
          var w = im.naturalWidth || im.width || 1, h = im.naturalHeight || im.height || 1;
          var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(im, 0, 0, w, h);
          resolve(cv.toDataURL('image/png'));
        } catch (_) { resolve(null); }
      };
      im.onerror = function () { if (!done) { done = true; clearTimeout(t); resolve(null); } };
      im.src = url;
    });
  }
  function inlineResourceUrl(url, cache, stats, isFont) {
    if (!url || !/^(?:blob:|https?:\/\/)/i.test(url)) return Promise.resolve(url);
    var key = (isFont ? 'font:' : 'img:') + url;
    if (cache.has(key)) return cache.get(key);
    var p = (async function () {
      try {
        var ac = typeof AbortController === 'function' ? new AbortController() : null;
        var timer = ac ? setTimeout(function () { ac.abort(); }, 8000) : 0;
        var res = await fetch(url, { mode: 'cors', credentials: 'omit', signal: ac ? ac.signal : undefined });
        if (timer) clearTimeout(timer);
        if (res && res.ok) {
          var blob = await res.blob();
          var data = await blobToDataUrl(blob);
          if (data && data.indexOf('data:') === 0) return data;
        }
      } catch (_) {}
      if (!isFont && /^https?:\/\//i.test(url)) {
        var viaImg = await inlineViaImage(url);
        if (viaImg) return viaImg;
      }
      if (stats && stats.failedUrls) stats.failedUrls.add(url);
      return null;
    })();
    cache.set(key, p);
    return p;
  }
  async function inlineCssUrls(css, cache, stats) {
    var s = String(css || '');
    // 只匹配 blob: 或 http(s):// 开头的 url(...)，绝不误伤 data:image/svg+xml 里的 xmlns
    var re = /url\(\s*(['"]?)((?:blob:|https?:\/\/)[^)"'\s]+)\1\s*\)/gi;
    var jobs = [], m;
    while ((m = re.exec(s)) !== null) {
      var u = m[2], head = s.slice(Math.max(0, m.index - 160), m.index);
      var isFont = /@font-face/i.test(head) || /\.(?:woff2?|ttf|otf|eot)(?:$|[?#])/i.test(u);
      jobs.push({ start: m.index, end: m.index + m[0].length, url: u, isFont: isFont });
    }
    if (!jobs.length) return s;
    var vals = await Promise.all(jobs.map(function (j) { return inlineResourceUrl(j.url, cache, stats, j.isFont); }));
    var out = '', pos = 0;
    for (var i = 0; i < jobs.length; i++) {
      var j = jobs[i], d = vals[i];
      out += s.slice(pos, j.start);
      out += d ? ('url("' + d + '")') : (j.isFont ? 'url("data:,")' : 'url("' + SHARE_BLANK_IMG + '")');
      pos = j.end;
    }
    return out + s.slice(pos);
  }
  function prepStyleForSvg(css) {
    return String(css || '')
      .replace(/@import\s+(?:url\([^)]*\)|"[^"]*"|'[^']*')[^;]*;/gi, '')
      .replace(/:root(?![\w-])/g, ':root,html')
      .replace(/background-attachment\s*:\s*fixed/gi, 'background-attachment:scroll')
      .replace(/(background\s*:[^;{}]*?)\bfixed\b/gi, '$1scroll');
  }
  function syncFormSnapshot(origRoot, cloneRoot) {
    var oIn = origRoot.querySelectorAll('input'), cIn = cloneRoot.querySelectorAll('input');
    for (var i = 0; i < oIn.length && i < cIn.length; i++) {
      cIn[i].setAttribute('value', oIn[i].value);
      if (oIn[i].checked) cIn[i].setAttribute('checked', 'checked'); else cIn[i].removeAttribute('checked');
    }
    var oTa = origRoot.querySelectorAll('textarea'), cTa = cloneRoot.querySelectorAll('textarea');
    for (var j = 0; j < oTa.length && j < cTa.length; j++) cTa[j].textContent = oTa[j].value;
    var oDt = origRoot.querySelectorAll('details'), cDt = cloneRoot.querySelectorAll('details');
    for (var k = 0; k < oDt.length && k < cDt.length; k++) {
      if (oDt[k].open) cDt[k].setAttribute('open', ''); else cDt[k].removeAttribute('open');
    }
  }
  async function waitDocImagesAndFonts(doc) {
    var imgs = Array.prototype.slice.call(doc.querySelectorAll('img')).filter(function (im) {
      var src = im.getAttribute('src') || '';
      return src && src !== 'about:blank' && !im.complete;
    });
    if (imgs.length) {
      await Promise.race([
        Promise.all(imgs.map(function (im) {
          return new Promise(function (res) {
            im.addEventListener('load', res, { once: true });
            im.addEventListener('error', res, { once: true });
          });
        })),
        waitMs(2500)
      ]);
    }
    if (doc.fonts && doc.fonts.ready) {
      await Promise.race([doc.fonts.ready.catch(function () {}), waitMs(1500)]);
    }
  }
  // screen：拍一整屏而不是长图，svg 按原尺寸写，页面里的 vw / vh 和手机适配才对得上
  function loadSvgToCanvas(xhtml, w, h, scale, screen) {
    var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
    var maxBandPx = 7500;
    var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    var ctx = cv.getContext('2d');
    var drawBand = async function (y, bandH) {
      var bhPx = Math.max(1, Math.round(bandH * scale));
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + (screen ? w : cw) + '" height="' + (screen ? h : bhPx) + '" viewBox="0 ' + y + ' ' + w + ' ' + bandH + '">' +
        '<foreignObject x="0" y="0" width="' + w + '" height="' + h + '">' + xhtml + '</foreignObject></svg>';
      var url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      var im = new Image();
      await new Promise(function (resolve, reject) {
        var settled = false, timer = setTimeout(function () {
          if (settled) return; settled = true;
          reject(new Error('SVG 光栅化超时'));
        }, 12000);
        im.onload = function () { if (!settled) { settled = true; clearTimeout(timer); resolve(); } };
        im.onerror = function () { if (!settled) { settled = true; clearTimeout(timer); reject(new Error('SVG 光栅化失败')); } };
        im.src = url;
      });
      if (im.decode) { try { await Promise.race([im.decode(), waitMs(1500)]); } catch (_) {} }
      ctx.drawImage(im, 0, Math.round(y * scale), cw, bhPx);
    };
    return (async function () {
      if (ch <= maxBandPx) {
        await drawBand(0, h);
      } else {
        var stepCss = Math.max(600, Math.floor(3600 / scale));
        for (var y = 0; y < h; y += stepCss) {
          await drawBand(y, Math.min(stepCss, h - y));
        }
      }
      return cv;
    })();
  }
  async function renderDocToCanvas(doc, width, height, scale, cache, stats, screen) {
    var clone = doc.documentElement.cloneNode(true);
    clone.classList.remove('stk-edit', 'stk-drop', 'stk-drag');
    Array.prototype.forEach.call(clone.querySelectorAll('script,link,noscript,#stk-handle,#stk-box,#stk-edit-css'), function (n) { n.remove(); });
    syncFormSnapshot(doc.documentElement, clone);

    // 先递归把嵌套楼层 iframe 渲染为透明底图片
    var origFrames = Array.prototype.slice.call(doc.querySelectorAll('iframe[data-tid]'));
    var cloneFrames = Array.prototype.slice.call(clone.querySelectorAll('iframe[data-tid]'));
    for (var i = 0; i < origFrames.length && i < cloneFrames.length; i++) {
      var f = origFrames[i], cf = cloneFrames[i], fd = f.contentDocument;
      var fr = f.getBoundingClientRect();
      var fw = Math.max(1, Math.round(fr.width)), fh = Math.max(1, Math.round(fr.height));
      if (!fd || !fd.documentElement || fw < 2 || fh < 2) { cf.remove(); continue; }
      var cs = doc.defaultView.getComputedStyle(f);
      if (cs.display === 'none') { cf.remove(); continue; }
      var fcv = await renderDocToCanvas(fd, fw, fh, scale, cache, stats);
      var im = doc.createElement('img');
      im.setAttribute('src', fcv.toDataURL('image/png'));
      im.setAttribute('width', String(fw));
      im.setAttribute('height', String(fh));
      im.setAttribute('style', 'display:block;width:' + fw + 'px;height:' + fh + 'px;border:0;margin:' + (cs.marginTop || '8px') + ' ' + (cs.marginRight || '0') + ' ' + (cs.marginBottom || '8px') + ' ' + (cs.marginLeft || '0') + ';');
      cf.parentNode.replaceChild(im, cf);
    }

    // 处理 <img> 与内联样式 / <style> 中的外部与 blob 资源
    var tasks = [];
    Array.prototype.forEach.call(clone.querySelectorAll('img'), function (im) {
      im.removeAttribute('loading'); im.removeAttribute('decoding');
      Array.prototype.slice.call(im.attributes).forEach(function (at) { if (/^on/i.test(at.name)) im.removeAttribute(at.name); });
      var src = im.getAttribute('src') || '';
      if (!src || src === 'about:blank') { im.setAttribute('src', SHARE_BLANK_IMG); return; }
      if (/^(?:blob:|https?:\/\/)/i.test(src)) {
        tasks.push(inlineResourceUrl(src, cache, stats, false).then(function (data) {
          im.setAttribute('src', data || SHARE_BLANK_IMG);
        }));
      }
    });
    Array.prototype.forEach.call(clone.querySelectorAll('style'), function (stEl) {
      var rawCss = prepStyleForSvg(stEl.textContent || '');
      tasks.push(inlineCssUrls(rawCss, cache, stats).then(function (done) { stEl.textContent = done; }));
    });
    Array.prototype.forEach.call(clone.querySelectorAll('[style]'), function (el) {
      var stVal = el.getAttribute('style') || '';
      if (/(?:blob:|https?:\/\/)/i.test(stVal)) {
        tasks.push(inlineCssUrls(prepStyleForSvg(stVal), cache, stats).then(function (done) { el.setAttribute('style', done); }));
      }
    });
    if (tasks.length) await Promise.all(tasks);

    // 官方页面里有写错的属性（比如名字是一个逗号），网页能忍，SVG 不能
    Array.prototype.forEach.call(clone.querySelectorAll('*'), function (el) {
      Array.prototype.slice.call(el.attributes).forEach(function (at) { if (!/^[A-Za-z_][\w.:-]*$/.test(at.name)) el.removeAttribute(at.name); });
    });
    var xhtml = new XMLSerializer().serializeToString(clone).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
    return loadSvgToCanvas(xhtml, width, height, scale, screen);
  }
