
  // 串色哨兵：关掉皮肤样式量一次酒馆原生元素，再打开量一次，两次必须完全一致
  var SENT_PROBES = [
    ['页面背景 body', 'body', ['backgroundImage', 'backgroundColor', 'color', 'fontFamily']],
    ['酒馆顶栏 #top-bar', '#top-bar', ['backgroundColor', 'color', 'position', 'display']],
    ['聊天区 #chat', '#chat', ['backgroundColor', 'color', 'borderTopColor']],
    ['楼层 .mes', '.mes', ['backgroundColor', 'color', 'display']],
    ['正文 .mes_text', '.mes_text', ['color', 'fontFamily', 'fontSize', 'lineHeight']],
    ['正文段落', '.mes_text p.native', ['color', 'fontFamily', 'fontWeight']],
    ['对白引号 q', '.mes_text q', ['color']],
    ['斜体 em', '.mes_text em', ['color']],
    ['用户楼层正文', ':is(.mes.user,.mes[is_user="true"]) .mes_text', ['color']],
    ['原生推理块', '.mes_reasoning_details', ['color', 'backgroundColor', 'borderTopColor']],
    ['输入框 #send_form', '#send_form', ['backgroundColor', 'color', 'position']],
    ['输入框 #send_textarea', '#send_textarea', ['backgroundColor', 'color']]
  ];
  function readNative(doc) {
    var w = doc.defaultView, out = {};
    SENT_PROBES.forEach(function (pr) {
      var el = doc.querySelector(pr[1]); if (!el) return;
      var cs = w.getComputedStyle(el);
      pr[2].forEach(function (k) { out[pr[0] + ' · ' + k] = cs[k]; });
    });
    ['--SmartThemeBodyColor', '--SmartThemeQuoteColor', '--SmartThemeEmColor', '--SmartThemeBlurTintColor'].forEach(function (v) {
      out[':root ' + v] = w.getComputedStyle(doc.documentElement).getPropertyValue(v).trim();
    });
    return out;
  }
  function checkSentinel() {
    clearTimeout(checkSentinel.t);
    checkSentinel.t = setTimeout(function () {
      if (S.kind === 'theme') return;   // 等的这会儿切到酒馆那边了
      var bad = [], checked = 0;
      ['day', 'night'].forEach(function (m) {
        var st = STAGES[m]; if (!st.ready) return;
        var doc = st.fr.contentDocument, sEl = doc.getElementById('bp-custom-skin-host');
        sEl.disabled = true; var base = readNative(doc);
        sEl.disabled = false; var now = readNative(doc);
        Object.keys(base).forEach(function (k) { checked++; if (base[k] !== now[k]) bad.push((m === 'day' ? '日间 ' : '夜间 ') + k + '：' + base[k] + ' → ' + now[k]); });
      });
      var el = $('#sentinel');
      el.classList.toggle('bad', bad.length > 0);
      el.textContent = bad.length ? '⚠ 检测到 ' + bad.length + ' 处串色' : '🛡 酒馆原生界面 · 零串色';
      el.title = bad.length ? bad.join('\n') : '实时哨兵：每次改动都会关掉皮肤样式量一次、再打开量一次酒馆原生元素（body / 顶栏 / 聊天区 / .mes / .mes_text / 对白 / 斜体 / 推理块 / 输入框 / --SmartTheme* 变量），共 ' + checked + ' 项，全部一致。';
    }, 160);
  }

