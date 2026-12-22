  function setStageMode(m) {
    S.stage = m;
    $$('#stage-seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.sm === m); });
    $('#stage').classList.toggle('both', m === 'both');
    $('#sf-day').hidden = m === 'night';
    $('#sf-night').hidden = m === 'day';
    fitStages();
  }
  // 「跟着日夜」：日间配浅底、夜间配深底。没有底色的卡片直接透出酒馆背景，日间皮肤配深底会看不见字
  function stageBg(mode) {
    var key = S.bg === 'auto' ? (mode === 'night' ? 'slate' : 'parch') : S.bg;
    return BGS.filter(function (b) { return b.key === key; })[0];
  }
  function renderBgs() {
    var auto = { key: 'auto', label: '跟着日夜', sw: 'linear-gradient(115deg,#efe3cb 50%,#22252b 50%)' };
    $('#bgs').innerHTML = [auto].concat(BGS).map(function (b) { return '<button class="bgchip' + (S.bg === b.key ? ' on' : '') + '" data-bg="' + b.key + '"><i style="background:' + b.sw + '"></i>' + b.label + '</button>'; }).join('');
  }

  // 预览底：tavern = 酒馆样例，simple = 简化舞台（面板和楼层上下摊开，一眼看全）
  function setScene(scene) {
    if (scene === 'simple') { showScene('simple'); return Promise.resolve(); }
    return loadSamplePage().then(function () { showScene('tavern'); }, function (e) {
      if (S.kind === 'theme') { toast(e.message + '，酒馆皮肤要有它才能预览', 'err'); setKind('skin'); return; }
      showScene('simple');
      if (!IS_FILE) toast(e.message + '，先用简化预览', 'err');
    });
  }
  function showScene(scene) {
    S.scene = scene;
    $('#stage').dataset.scene = scene;
    $$('#scene-seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.scene === scene); });
    $('#scene-tools').hidden = scene === 'simple';
    $('#stk-width').hidden = scene === 'tavern';   // 样例有自己的手机 / 电脑
    if (scene === 'tavern') $('#stage').classList.remove('w390', 'w620');
    ['day', 'night'].forEach(function (m) {
      var st = STAGES[m];
      st.ready = false; st.panelPage = 'overview'; st.panelPages = null;
      st.fr.srcdoc = S.kind === 'theme' ? themeDoc() : scene === 'tavern' ? sampleDoc() : stageDoc();
    });
    fitStages();
  }
  // 酒馆样例里主脑是盖在聊天上的浮窗，和真机一样一次只看得清一个
  function setSceneView(view) {
    S.view = view;
    $$('#view-seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.view === view); });
    applySceneView(STAGES.day); applySceneView(STAGES.night);
  }
  function applySceneView(st) {
    if (S.kind === 'theme' || S.scene !== 'tavern' || !st.ready) return;
    st.fr.contentDocument.getElementById('fruit-heart-v6').classList.toggle('open', S.view === 'panel' && !packMods());
    placeHandle(st);
  }
  function setSceneSize(size) {
    S.size = size;
    $$('#size-seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.size === size); });
    fitStages();
  }
  // 样例按真实屏幕宽度排版，再整体缩放进预览框：酒馆和蓝图都按窗口宽度换布局，直接压窄会看到错的那一套
  var SCREENS = { phone: { w: 390, h: 844 }, desk: { w: 1280, h: 960 } };
  function fitStages() {
    ['day', 'night'].forEach(function (m) {
      var fr = $('#st-' + m), box = fr.parentNode, screen = SCREENS[S.size];
      if (S.scene !== 'tavern') { fr.removeAttribute('style'); return; }
      if (!box.clientWidth) return;
      var scale = Math.min(1, box.clientWidth / screen.w), h = Math.min(screen.h, box.clientHeight / scale);
      fr.style.cssText = 'width:' + screen.w + 'px;height:' + h + 'px;transform:scale(' + scale + ');left:' + (box.clientWidth - screen.w * scale) / 2 + 'px';
    });
  }
  function bindScene() {
    var seg = function (id, key, fn) { $(id).addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) fn(b.dataset[key]); }); };
    seg('#scene-seg', 'scene', setScene); seg('#view-seg', 'view', setSceneView); seg('#size-seg', 'size', setSceneSize);
    if (IS_FILE) { var b = $('#scene-seg [data-scene="tavern"]'); b.disabled = true; b.title = '离线版没有带酒馆样例，请到线上工坊看'; }
    new ResizeObserver(fitStages).observe($('#stage'));
  }

