  var STAGES = {};
  function initStages() {
    ['day', 'night'].forEach(function (m) {
      var fr = $('#st-' + m);
      STAGES[m] = { fr: fr, ready: false, mode: m };
      fr.addEventListener('load', function () {
        var st = STAGES[m], doc = fr.contentDocument;
        if (!doc.getElementById('tavern')) return;   // 还是空白页
        if (S.kind === 'theme') { st.ready = true; fillThemeSample(st); applyTheme(st); return; }
        if (S.scene === 'tavern') fillSample(doc);
        st.ready = true; wireStage(st); wireStageStickers(st); applyStage(st);
      });
    });
    bindScene();
    setScene('tavern');
  }
  // 主脑预览沿用酒馆组件的类名和层级，仅在当前预览文档里保存交互状态。
  function stagePanelPage(doc, name) {
    var page = doc.createElement('div');
    var heading = { trope: '叙事注入', qr: '快捷指令 QR @MMDB', entries: '条目修改', settings: '综合设置' }[name];
    if (!heading) return null;
    var sample = {
      trope: '<div class="fh-card"><div class="fh-pad fh-inject-head"><strong>想玩什么？</strong><div class="fh-seg" data-preview-choices><button type="button" class="on" aria-pressed="true">网文</button><button type="button" aria-pressed="false">轻小说</button><button type="button" aria-pressed="false">文学</button></div></div></div>',
      qr: '<div class="fh-qr-list fh-mt"><section class="fh-qr-card"><div class="fh-qr-head"><strong>剧情控制</strong><span class="fh-tag quiet">只写输入框</span></div><p>点选指令可在下方试写。</p><div class="fh-qr-acts">' + ['推进剧情','加速剧情推进','减缓剧情推进','切换其他故事线','切换到IF线'].map(function (text) { return '<button type="button" class="fh-btn" data-qr="preview" data-qr-label="' + text + '">' + text + '</button>'; }).join('') + '</div></section><label class="fh-qr-form"><span>模拟输入框</span><textarea class="fh-search" data-preview-input rows="2"></textarea></label></div>',
      entries: '<section class="fh-sec"><button type="button" class="fh-sec-head" data-preview-group aria-expanded="false"><b>文风</b><span>展开</span></button><div class="fh-pad" hidden><span class="fh-item-name">叙事视角</span></div></section>',
      settings: '<div class="fh-set-gl"><b>常用开关</b></div><div class="fh-set-list"><div class="fh-set-row"><span class="fh-set-t">首行缩进<small>AI 正文缩进两字</small></span><button type="button" class="fh-sw on" data-preview-switch role="switch" aria-label="首行缩进" aria-checked="true"></button></div></div>'
    };
    page.innerHTML = '<div class="fh-page-head"><h2>' + heading + '</h2></div>' + sample[name];
    var fragment = doc.createDocumentFragment();
    fragment.append.apply(fragment, Array.from(page.childNodes));
    return fragment;
  }
  function showStagePanelPage(st, nav) {
    var doc = st.fr.contentDocument, main = doc.querySelector('.fh-main'), key = nav.dataset.nav;
    var current = st.panelPage || 'overview';
    if (key === current) return;
    var pages = st.panelPages || (st.panelPages = Object.create(null));
    var next = pages[key] || stagePanelPage(doc, key);
    if (!next) return;
    pages[current] = doc.createDocumentFragment();
    pages[current].append.apply(pages[current], Array.from(main.childNodes));
    main.appendChild(next);
    st.panelPage = key;
    doc.querySelectorAll('.fh-nav-item').forEach(function (item) {
      item.classList.toggle('on', item.dataset.nav === key);
      if (item.dataset.nav === key) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
    applyStage(st);
  }
