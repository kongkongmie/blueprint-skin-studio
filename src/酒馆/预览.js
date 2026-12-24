  /* ---------------- 酒馆皮肤的预览：官方样例页，不放蓝图的东西 ---------------- */
  var THEME_DRAWERS = { settings: '#user-settings-button', world: '#WI-SP-button', characters: '#rightNavHolder' };
  function themeDoc() { return SAMPLE_PAGE.replace('</head>', '<style id="tavern"></style><style id="theme-base"></style><style id="custom-style"></style></head>'); }

  function fillThemeSample(st) {
    var doc = st.fr.contentDocument, chat = sampleChat(doc);
    chat({ id: 12, name: '安娜', letter: '安', color: '#5b6577', time: '1873年2月10日 23:41', tokens: '412t', timer: '18.6s', think: '她在找一个不用回答的理由。先写站台上的风，再写他追上来。',
      html: '<p>火车顶着暴风雪进站的时候，安娜走下车厢，想在风里透一口气。站台上的灯被雪吹得一明一暗，车轮边冒着白汽。</p>' +
        '<p><q>“您怎么也在这趟车上？”</q>她问，手还扶着冰凉的栏杆。</p><p><em>她其实知道答案，只是想听他亲口说出来。</em></p>' +
        '<p><q>“您在哪儿，我就想在哪儿。”</q>渥伦斯基摘下帽子，<u>雪落在他的肩上</u>，他没有去掸。</p>' +
        '<blockquote><p>站长室的电报：前方大雪封路，列车晚点三小时。</p></blockquote>' +
        '<ul><li>地点：<strong>莫斯科往彼得堡的中途小站</strong></li><li>天气：<code>暴风雪</code></li></ul>' });
    chat({ id: 13, name: '你', letter: '你', color: '#6d5a45', time: '1873年2月10日 23:43', tokens: '36t', timer: '', user: true, html: '<p>她把披肩裹紧，<q>“请您忘掉刚才说的话，我也会忘掉。”</q></p>' });
    chat({ id: 14, name: '安娜', letter: '安', color: '#5b6577', time: '1873年2月10日 23:44', tokens: '205t', timer: '9.2s',
      html: '<p>她说完就转身上了车。车厢里很暖，她却坐了很久才觉出手指是冷的。</p><p><q>“一个字也忘不掉。”</q>窗外的人影说了什么，被汽笛盖了过去。</p>' }).classList.add('last_mes');

    var characters = doc.getElementById('rm_print_characters_block'), card = doc.getElementById('sample-character').content.firstElementChild;
    characters.replaceChildren();
    [['安娜', '#5b6577', '彼得堡贵妇，笑起来眼睛先亮。', true], ['渥伦斯基', '#6b4f4a', '近卫军官，说话直接，不习惯被拒绝。'], ['吉提', '#8a6d7c', '第一次参加大舞会的姑娘。'], ['列文', '#5f6b4c', '住在乡下，正为一件事反复打腹稿。'], ['奥勃朗斯基', '#7a6640', '好脾气，家里正闹得一团糟。']].forEach(function (c) {
      var el = doc.importNode(card, true);
      el.querySelector('img').src = avatarUrl(c[0][0], c[1]);
      el.querySelector('.ch_name').textContent = c[0]; el.querySelector('.ch_description').textContent = c[2];
      el.classList.toggle('is_fav', !!c[3]);
      characters.appendChild(el);
    });
    ['车站初遇', '奥勃朗斯基一家', '彼得堡的规矩', '舞会那一晚'].forEach(function (name, i) {
      var title = doc.querySelectorAll('#world_popup_entries_list textarea[name=comment]')[i];
      if (title) title.value = name;
    });
    doc.querySelectorAll('#WorldInfo option, #WorldInfo .select2-selection__choice__display').forEach(function (el) { if (el.textContent.trim() === 'Eldoria') el.textContent = '安娜·卡列尼娜'; });
    doc.querySelectorAll('#world_popup_entries_list .killSwitch')[2].classList.replace('fa-toggle-on', 'fa-toggle-off');
    doc.getElementById('customCSS').value = '/* 这里会是主题自带的样式 */';

    wireDecor(st);
    doc.addEventListener('click', function (e) {
      if (pickIconAt(e.target)) { e.preventDefault(); return; }
      if (e.target.closest('a')) e.preventDefault();
      var toggle = e.target.closest('.drawer-toggle');
      if (toggle) {
        var id = '#' + toggle.closest('.drawer').id, view = Object.keys(THEME_DRAWERS).filter(function (k) { return THEME_DRAWERS[k] === id; })[0];
        if (view) setThemeView(S.themeView === view ? 'chat' : view); else toast('样例里只放了用户设置、世界书、角色列表这三个面板');
      }
      var fold = e.target.closest('.inline-drawer-toggle');
      if (fold) {
        var body = fold.closest('.inline-drawer').querySelector('.inline-drawer-content'), icon = fold.closest('.inline-drawer').querySelector('.inline-drawer-icon');
        if (body) body.style.display = doc.defaultView.getComputedStyle(body).display === 'none' ? 'block' : 'none';
        if (icon) { icon.classList.toggle('down'); icon.classList.toggle('up'); icon.classList.toggle('fa-circle-chevron-down'); icon.classList.toggle('fa-circle-chevron-up'); }
      }
    });
    borrowIconFont();
    syncStageScroll(st);
  }

  // 照酒馆 power-user.js 的办法，把主题字段变成变量和 body 上的类名
  function applyTheme(st) {
    if (!st.ready) return;
    var doc = st.fr.contentDocument, root = doc.documentElement, t = S.theme, f = themeFields(t);
    var night = (t.base === 'huiming' && t.look !== 'auto' ? t.look : st.mode) === 'night';
    root.setAttribute('data-hm-scheme', night ? 'dark' : 'light');   // 晦明认这个属性，没有就跟系统走
    var set = function (name, value) { if (value !== undefined && value !== null) root.style.setProperty(name, value); };
    var check = /\(([^)]+)\)/.exec(f.main_text_color || '');
    if (check) check[1].split(',').forEach(function (v, i) { set('--SmartThemeCheckboxBgColor' + 'RGBA'[i], v.trim()); });
    [['BodyColor', 'main_text_color'], ['EmColor', 'italics_text_color'], ['UnderlineColor', 'underline_text_color'], ['QuoteColor', 'quote_text_color'], ['BlurTintColor', 'blur_tint_color'], ['ChatTintColor', 'chat_tint_color'],
      ['UserMesBlurTintColor', 'user_mes_blur_tint_color'], ['BotMesBlurTintColor', 'bot_mes_blur_tint_color'], ['ShadowColor', 'shadow_color'], ['BorderColor', 'border_color']].forEach(function (p) { set('--SmartTheme' + p[0], f[p[1]]); });
    set('--blurStrength', f.blur_strength); set('--shadowWidth', f.shadow_width); set('--fontScale', f.font_scale); set('--sheldWidth', (f.chat_width || 50) + 'vw');
    var on = function (name, value) { doc.body.classList.toggle(name, !!value); };
    on('no-blur', f.fast_ui_mode); on('noShadows', f.noShadows); on('waifuMode', f.waifuMode); on('reduced-motion', f.reduced_motion);
    on('big-avatars', f.avatar_style === 1); on('square-avatars', f.avatar_style === 2); on('rounded-avatars', f.avatar_style === 3);
    on('bubblechat', f.chat_display === 1); on('documentstyle', f.chat_display === 2);
    on('no-timer', f.timer_enabled === false); on('no-timestamps', f.timestamps_enabled === false); on('no-tokenCount', f.message_token_count_enabled === false); on('no-mesIDDisplay', f.mesIDDisplay_enabled === false);
    on('no-hotswap', f.hotswap_enabled === false); on('hideChatAvatars', f.hideChatAvatars_enabled); on('expandMessageActions', f.expand_message_actions);
    doc.getElementById('send_form').classList.toggle('compact', !!f.compact_input_area);
    doc.getElementById('tavern').textContent = '#bg1{background:' + (night ? 'linear-gradient(160deg,#2a2d33,#1b1d22)' : 'linear-gradient(160deg,#dfe3e6,#c9ced3)') + '}';
    [['theme-base', themeBase(t)], ['custom-style', themeTune(t)]].forEach(function (p) { var style = doc.getElementById(p[0]); if (style.textContent !== p[1]) style.textContent = p[1]; });
    placePick(st);
    applyThemeView(st);
  }

  function setThemeView(view) {
    S.themeView = view;
    $$('#theme-view-seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.tview === view); });
    applyThemeView(STAGES.day); applyThemeView(STAGES.night);
  }
  function applyThemeView(st) {
    if (!st.ready) return;
    var doc = st.fr.contentDocument;
    Object.keys(THEME_DRAWERS).forEach(function (k) {
      var drawer = doc.querySelector(THEME_DRAWERS[k]), open = !st.shot && S.themeView === k, content = drawer.querySelector('.drawer-content'), icon = drawer.querySelector('.drawer-icon');
      content.classList.toggle('openDrawer', open); content.classList.toggle('closedDrawer', !open);
      icon.classList.toggle('openIcon', open); icon.classList.toggle('closedIcon', !open);
    });
  }
