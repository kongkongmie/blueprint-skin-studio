  /* ---------------- 酒馆皮肤里自己传的图：压小、存草稿、贴链接 ---------------- */
  var THEME_IMAGES_KEY = 'bp-studio-theme-images-v1';
  // 图单独存一份草稿：主题每动一下都要存，图不用跟着重存
  function saveThemeImages() {
    var used = usedImages(S.theme), key = Object.keys(used).sort().join();
    if (key === saveThemeImages.key) return;
    localStorage.setItem(THEME_IMAGES_KEY, JSON.stringify(used));
    saveThemeImages.key = key;
  }
  function loadThemeImages() { Object.assign(THEME_IMAGES, JSON.parse(localStorage.getItem(THEME_IMAGES_KEY) || '{}')); }

  function imageRatio(url) {
    return new Promise(function (ok, fail) {
      var im = new Image();
      im.onload = function () { ok(im.naturalWidth ? +(im.naturalHeight / im.naturalWidth).toFixed(4) : 1); };
      im.onerror = function () { fail(new Error('这张图打不开')); };
      im.src = url;
    });
  }
  // big：横幅、材质图留大一点；贴图和图标压得更小
  function pickPicture(big, done) { bindThemePicture.big = big; bindThemePicture.done = done; $('#t-pic').click(); }
  function takePicture(file, big, done) {
    shrinkImage(file, big ? 'asset' : 'sticker').then(function (small) {
      return new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.readAsDataURL(small); }).then(function (url) {
        return imageRatio(url).then(function (ratio) {
          var id = 'i' + textHash(url); THEME_IMAGES[id] = url;
          done({ type: 'img', id: id, ratio: ratio });
          toast('图会直接存进主题文件里，不用找图床' + shrinkNote(file, small), 'ok');
        });
      });
    }).catch(function (e) { toast(e.message, 'err'); });
  }
  function takeLink(input, done) {
    var url = input.value.trim(), ok = /^https:\/\/[^\s"'()\\<>]+$/.test(url);
    input.classList.toggle('bad', !ok);
    if (!ok) { toast('要 https 开头的图片链接', 'err'); return; }
    imageRatio(url).then(function (ratio) { done({ type: 'url', url: url, ratio: ratio }); }, function (e) { input.classList.add('bad'); toast(e.message, 'err'); });
  }
  function bindThemePicture() {
    $('#t-pic').addEventListener('change', function (e) {
      var file = e.target.files[0]; e.target.value = '';
      if (file) takePicture(file, bindThemePicture.big, bindThemePicture.done);
    });
  }

  // 左栏里的小图
  function thumb(src, color) {
    if (src.type === 'img') return "url('" + THEME_IMAGES[src.id] + "')";
    if (src.type === 'url') return "url('" + src.url + "')";
    if (src.type === 'lib') return "url('" + svgUrl(48, 48, paint(libBody(src), src.color || color || '#333'), libBox(src)) + "')";
    var d = DECO[src.name];
    return "url('" + svgUrl(d.w, d.h, paint(d.svg, src.color || color || themeColor(S.theme, 'day', 'accent'))) + "')";
  }
  // 内容没变就不重画，免得拖滑块时把手里的滑块换掉
  function redraw(el, html) {
    if (el.drawn === html) return false;
    el.drawn = html; el.innerHTML = html;
    $$('[data-t]', el).forEach(function (x) { var v = getAt(S.theme, x.dataset.t); if (x.type === 'checkbox') x.checked = !!v; else x.value = v === undefined ? '' : v; });
    return true;
  }
  function sliderHtml(label, path, min, max, step, unit) { return '<div class="slider"><span>' + label + '</span><input type="range" min="' + min + '" max="' + max + '" step="' + step + '" data-t="' + path + '" data-unit="' + unit + '" aria-label="' + label + '"><output></output></div>'; }
  function colorHtml(path, color) { return '<span class="srow"><label class="srow">颜色 <input type="color" data-tpaint="' + path + '" value="' + (color || themeColor(S.theme, 'day', 'accent')) + '"></label>' + (color ? '<button class="btn sm" data-tpaintoff="' + path + '">跟着强调色</button>' : '<span class="hint">跟着强调色，日夜各一种</span>') + '</span>'; }
  function libHtml(style, now) {
    return '<div class="lib">' + Object.keys(ICON_LIB[style].icons).map(function (n) { return '<button data-lib="' + n + '" title="' + n + '"' + (n === now ? ' class="on"' : '') + '><i style="background-image:' + thumb({ type: 'lib', style: style, name: n }) + '"></i></button>'; }).join('') + '</div>';
  }
  function libStyles(attr, now) { return '<div class="seg">' + ICON_STYLES.slice(1).map(function (s) { return '<button ' + attr + '="' + s[0] + '"' + (s[0] === now ? ' class="on"' : '') + '>' + s[1] + '</button>'; }).join('') + '</div>'; }
