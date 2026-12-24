  /* ---------------- 酒馆主题文件（.json）：拼出来、导出、导入 ---------------- */
  // 左栏的选择也写进样式末尾的注释里，导回来能接着调。酒馆另存主题时会丢掉不认识的字段，注释不会丢。
  var THEME_MARK = '\n/* bss-theme ';
  var EXTRA_MARK = '\n/* ---- 以下是图标和装饰，用蓝图皮肤工坊加的 ---- */\n';
  var HM_AUTHOR = '@honest_cc';

  function textHash(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(16);
  }
  function handle(author) { author = String(author || '').replace(/^@+/, '').trim(); return author ? '@' + author : ''; }
  function commentSafe(text) { return String(text).replace(/\*\//g, '* /'); }

  function themeHeader(t) {
    var steps = t.lineage.concat([{ name: t.name || '未命名', author: t.author }]).map(function (x) { return '「' + x.name + '」' + handle(x.author); });
    if (t.base === 'import') return '/*\n' + commentSafe('二改：' + steps.join(' → ')) + '\n用蓝图皮肤工坊制作\n*/\n';
    return '/*\n' + commentSafe('原版：「' + HM_FIELDS.name + '」' + HM_AUTHOR + '（Discord）\n二改：' + steps.join(' → ')) +
      '\n用蓝图皮肤工坊制作，酒馆皮肤部分融合自 @芝士 的 tavern-theme-studio\n继续二改请保留这段和下面的原作者声明；非营利分享，禁止商用\n*/\n\n' + HM_NOTICE + '\n';
  }
  // 分成底子和改动两段：预览里底子不变，拖东西时只换后面那段
  function themeBase(t) { return t.base === 'import' ? '' : HM_BASE; }
  function themeTune(t) {
    var extra = extraCss(t);
    if (t.base === 'import') return t.css + (extra && EXTRA_MARK + extra);
    return '\n/* ---- 以下是二改 ---- */\n' + tuneCss(t) + extra + (t.css ? '\n/* ---- 自己写的 ---- */\n' + t.css + '\n' : '');
  }
  // 酒馆的主题字段；预览和导出都从这里拿
  function themeFields(t) {
    if (t.base === 'import') return t.fields;
    var info = t.layout.info;
    return Object.assign({}, HM_FIELDS, { avatar_style: THEME_AVATARS[t.avatar].style, chat_width: t.width, mesIDDisplay_enabled: info.id, message_token_count_enabled: info.token, timer_enabled: info.timer, timestamps_enabled: info.time });
  }
  function buildTheme(t) {
    var fields, css;
    if (t.base === 'import') {
      css = t.css;
      // 导进来时带着的作者声明，删了也补回去
      t.notices.forEach(function (n) { if (css.indexOf(n) < 0) css = n + '\n' + css; });
      var head = handle(t.author) ? themeHeader(t) : '', extra = extraCss(t);
      if (extra) {
        var note = Object.assign({}, t, { css: undefined, cut: [head.length, css.length] });   // 原来的样式就在前面，记个位置，不存第二份
        css = head + css + EXTRA_MARK + extra;
        css += THEME_MARK + textHash(css) + ' ' + JSON.stringify(note).replace(/\*\//g, '*\\/') + ' */\n';
      } else css = head + css;
      fields = Object.assign({}, t.fields);
    } else {
      var day = t.look === 'night' ? 'night' : 'day', color = function (key) { return rgbaText(themeColor(t, day, key), 1); };
      css = themeHeader(t) + '\n' + HM_BASE + themeTune(t);
      var keep = Object.assign({}, t, { wall: Object.assign({}, t.wall) });
      ['day', 'night'].forEach(function (m) { if (/^data:/.test(keep.wall[m])) keep.wall[m] = '样式里'; });   // 图已经在样式里，不存第二份
      css += THEME_MARK + textHash(css) + ' ' + JSON.stringify(keep).replace(/\*\//g, '*\\/') + ' */\n';
      fields = Object.assign({}, themeFields(t), {
        main_text_color: color('text'), quote_text_color: color('accent'), blur_tint_color: color('surface'),
        chat_tint_color: color('canvas'), user_mes_blur_tint_color: color('canvas'), bot_mes_blur_tint_color: color('canvas')
      });
    }
    return Object.assign(fields, { name: t.name.trim(), custom_css: css });
  }

  function parseTheme(text) {
    var json = JSON.parse(text);
    if (json && json.kind === 'blueprint-skin') throw new Error('这是蓝图皮肤，请切到「蓝图」那边导入');
    if (!json || typeof json.name !== 'string' || (json.custom_css === undefined && json.main_text_color === undefined)) throw new Error('这不是酒馆的 UI 主题文件');
    var css = String(json.custom_css || ''), at = css.lastIndexOf(THEME_MARK), found = at >= 0 && /^\n\/\* bss-theme ([0-9a-f]+) ([^]*) \*\/\s*$/.exec(css.slice(at)), changed = false;
    if (found) {
      if (textHash(css.slice(0, at)) === found[1]) {
        var saved = Object.assign(newTheme(), JSON.parse(found[2]));
        ['day', 'night'].forEach(function (m) {
          if (saved.wall[m] === '样式里') saved.wall[m] = (new RegExp('--bss-wall-' + m + ': url\\("([^"]+)"\\)').exec(css) || ['', ''])[1];
        });
        if (saved.cut) { saved.css = css.slice(saved.cut[0], saved.cut[0] + saved.cut[1]); delete saved.cut; }
        css.replace(/--bss-img-(\w+): url\("([^"]+)"\)/g, function (_, id, url) { THEME_IMAGES[id] = url; });
        saved.parent = { name: saved.name, author: saved.author };
        return { theme: saved };
      }
      changed = true;
      css = css.slice(0, at);
    }
    var fields = Object.assign({}, json); delete fields.custom_css;
    return { changed: changed, theme: Object.assign(newTheme(), { base: 'import', name: json.name, css: css, fields: fields, parent: { name: json.name, author: '' }, notices: authorNotices(css) }) };
  }
  // 开头那几段注释，和任何写着作者、授权的注释
  function authorNotices(css) {
    return (css.match(/\/\*[^]*?\*\//g) || []).filter(function (n, i) {
      return (i === 0 && css.trim().indexOf(n) === 0) || /作者|原版|授权|禁止|商用|二改|author|licen[sc]e|copyright|©/i.test(n);
    }).slice(0, 12);
  }
  // 换了作者才算新一代，自己反复改不加
  function settleLineage(t) {
    var p = t.parent;
    if (!p || handle(p.author) === handle(t.author)) return t;
    return Object.assign({}, t, { parent: undefined, lineage: t.lineage.concat([p]) });
  }

  // 名字和署名哪个没填好；上广场一定要署名，导出别人的主题可以不写
  function themeProblem(sign) {
    var t = S.theme;
    if (!t.name.trim() || (t.base === 'huiming' && /^晦明\s*v?[\d.]*$/i.test(t.name.trim()))) return '#t-name';
    return (sign || t.base === 'huiming') && !handle(t.author) ? '#t-author' : '';
  }
  function themeReady(sign) {
    var need = themeProblem(sign), then = sign ? '发表' : '导出';
    if (!need) return true;
    setThemeTab('sign');
    $(need).scrollIntoView({ block: 'center' }); $(need).focus({ preventScroll: true }); $(need).classList.add('bad');
    toast(need === '#t-author' ? '给酒馆主题写上署名再' + then : S.theme.name.trim() ? '二改请起个自己的名字，别和原版「晦明」重名' : '给酒馆主题起个名字再' + then, 'err');
    return false;
  }
  // 只有一套颜色，不分日夜
  function themeOneLook() { return S.theme.base === 'import' ? S.theme.css.indexOf('data-hm-scheme') < 0 : S.theme.look !== 'auto'; }

  function exportTheme() {
    if (!themeReady()) return;
    var t = S.theme;
    var json = buildTheme(settleLineage(t));
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(json, null, 4)], { type: 'application/json' }));
    a.download = '酒馆主题-' + (json.name + (handle(t.author) ? ' ' + handle(t.author) : '')).replace(/[\\/:*?"<>|\r\n\t]/g, '_') + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast('已导出「' + json.name + '」。酒馆里：用户设置 → UI 主题 → 导入；同名的要先删掉旧的', 'ok');
  }
  function importTheme(text) {
    try {
      var got = parseTheme(text.replace(/^\uFEFF/, ''));
      loadTheme(got.theme);
      toast('已载入「' + got.theme.name + '」' + (got.changed ? '。它在酒馆里又改过，这里按别人的主题打开，改动都留着' : got.theme.base === 'import' ? '，可以换图标、加装饰、改颜色和 CSS' : '，接着调吧'), 'ok');
    } catch (e) { toast('导入失败：' + (e instanceof SyntaxError ? '文件内容不完整' : e.message), 'err'); }
  }
