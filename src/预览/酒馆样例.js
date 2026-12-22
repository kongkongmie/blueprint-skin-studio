  /* ---------------- 酒馆样例：官方 SillyTavern 页面的静态副本，蓝图卡片和主脑按真机的位置放进去 ---------------- */
  // 页面在 public/sample/index.html，和工坊分开放（AGPL-3.0，来源写在文件开头）。取不到（离线版、断网）就用简化舞台。
  var SAMPLE_PAGE = '';
  function loadSamplePage() {
    if (IS_FILE) return Promise.reject(new Error('离线版没有带酒馆样例'));
    if (SAMPLE_PAGE) return Promise.resolve();
    return fetch('sample/index.html').then(function (res) {
      if (!res.ok) throw new Error('酒馆样例没取到（' + res.status + '）');
      return res.text();
    }).then(function (html) {
      if (html.indexOf('id="sample-message"') < 0) throw new Error('酒馆样例内容不对');
      SAMPLE_PAGE = html;
    });
  }
  function sampleDoc() {
    return SAMPLE_PAGE
      .replace('<html', '<html data-bp-skin="kongming"')
      .replace('</head>', '<style id="tavern"></style><style id="bp-base">' + REAL_HOST_CSS + REST_HOST_CSS + '</style><style id="bp-custom-skin-host"></style></head>');
  }
  // 酒馆自己的主题变量和壁纸；其余样式都用官方的
  function sampleCss(bg) {
    return ':root{--SmartThemeBodyColor:' + bg.body + ';--SmartThemeEmColor:' + bg.em + ';--SmartThemeQuoteColor:' + bg.quote + ';--SmartThemeBlurTintColor:' + bg.tint +
      ';--SmartThemeChatTintColor:' + bg.chat + ';--SmartThemeBorderColor:' + bg.border + '}\n' +
      '#bg1{background:' + bg.bg + '}\n' +
      '.mes_text iframe{display:block;width:100%;border:0;margin:8px 0;background:transparent;color-scheme:normal}\n' +
      '#fruit-heart-v6{--fh-vtop:0px;--fh-vleft:0px;--fh-vwidth:100vw;--fh-vheight:100vh}\n' + MODULE_ONLY_CSS;
  }
  function avatarUrl(letter, color) {
    return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect width="60" height="60" fill="' + color +
      '"/><text x="30" y="40" font-size="28" font-family="serif" text-anchor="middle" fill="#fff">' + letter + '</text></svg>');
  }
  // 往样例的聊天区里放楼层：返回一个函数，给一条放一条
  function sampleChat(doc) {
    var chat = doc.getElementById('chat'), template = doc.getElementById('sample-message').content.firstElementChild;
    return function (o) {
      var mes = doc.importNode(template, true), $m = function (s) { return mes.querySelector(s); };
      mes.setAttribute('mesid', o.id); mes.setAttribute('ch_name', o.name); mes.setAttribute('is_user', String(!!o.user)); mes.setAttribute('is_system', 'false');
      $m('.avatar img').src = avatarUrl(o.letter, o.color);
      $m('.name_text').textContent = o.name; $m('.timestamp').textContent = o.time; $m('.mesIDDisplay').textContent = '#' + o.id;
      $m('.tokenCounterDisplay').textContent = o.tokens || ''; $m('.mes_timer').textContent = o.timer || '';
      $m('.mes_text').innerHTML = o.html;
      if (o.think) {
        mes.classList.add('reasoning'); $m('.mes_reasoning_header_title').textContent = '思考了一会儿'; $m('.mes_reasoning').textContent = o.think;
      }
      if (o.after) $m('.mes_text').insertAdjacentHTML('afterend', o.after);
      chat.appendChild(mes);
      return mes;
    };
  }
  function fillSample(doc) {
    var add = sampleChat(doc);
    add({ id: 12, name: '安娜', letter: '安', color: '#5b6577', time: '1873年2月10日 23:41', html: sampleReply(false), after: REAL_ACH_HTML + REAL_TL_HTML,
      think: '这里是酒馆原生的推理块，皮肤不应该改到它。' });
    add({ id: 13, name: '你', letter: '你', color: '#6d5a45', time: '1873年2月10日 23:43', user: true, html: SAMPLE_USER }).classList.add('last_mes');
    doc.getElementById('send_textarea').placeholder = '输入想发送的消息，或输入 /? 获取帮助';
    doc.documentElement.insertAdjacentHTML('beforeend', REAL_PANEL_HTML);
  }

