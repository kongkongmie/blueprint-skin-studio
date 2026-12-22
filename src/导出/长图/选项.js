  /* ---------------- V1.6.4 分享长图 ---------------- */
  var SHARE_AUTO_BG = {
    day: { key: 'auto-day', label: '自动配景', bg: 'linear-gradient(160deg,#f5f2ea,#eae5d9)', body: '#2c2924', em: '#5b5347', quote: '#8d4c23', tint: '#f3efe6e8', chat: '#faf8f2d4', border: '#463d2d24', input: '#ffffff' },
    night: { key: 'auto-night', label: '自动配景', bg: 'linear-gradient(160deg,#23262d,#181a20)', body: '#d8d6cf', em: '#9fb9cc', quote: '#e3a96b', tint: '#1c1e22e6', chat: '#23262bd4', border: '#ffffff1e', input: '#2a2d33' }
  };
  var SHARE_BLANK_IMG = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  var SHARE_SUB_PAGES = [['trope', '叙事注入'], ['qr', '快捷指令 QR'], ['entries', '条目修改'], ['settings', '综合设置']];
  var shareOpts = { layout: 'side', bgMode: 'auto', width: 520, scale: 2, cover: true, panel: true, panelPages: false, chat: true, expand: true, chrome: false, lite: false };
  var shareSeq = 0, shareBlob = null, shareUrl = '';

  function shareUiSync() {
    $$('#share-opts [data-sh]').forEach(function (box) {
      var k = box.dataset.sh, v = String(shareOpts[k]);
      $$('[data-v]', box).forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); });
    });
    $$('#share-opts [data-shc]').forEach(function (inp) { inp.checked = !!shareOpts[inp.dataset.shc]; });
    var pp = $('[data-shc="panelPages"]'), ppLbl = $('#shc-pp-lbl');
    if (pp && ppLbl) {
      pp.disabled = !shareOpts.panel;
      ppLbl.classList.toggle('dis', !shareOpts.panel);
    }
  }
  function shareSetBusy(busy, stepText) {
    $('#share-busy').hidden = !busy;
    if (stepText) $('#share-step').textContent = stepText;
    $('#b-share-regen').disabled = busy;
    if (busy) {
      $('#b-share-dl').disabled = true;
      $('#b-share-copy').disabled = true;
      $('#b-share-open').disabled = true;
    }
  }
  function shareHasResult(ok) {
    $('#b-share-dl').disabled = !ok;
    $('#b-share-copy').disabled = !ok;
    $('#b-share-open').disabled = !ok;
  }
  function shareFileName() {
    var safe = function (s) { return String(s).replace(/[\\/:*?"<>|\r\n\t]/g, '_').trim(); };
    var p = previewPack(), a = String(S.pack.author || '').replace(/^@+/, '').trim();
    var ly = { side: '日夜并排', stack: '日夜上下', day: '日间', night: '夜间' }[shareOpts.layout] || '展示';
    return '蓝图皮肤展示-' + safe(p.name) + (a ? ' @' + safe(a) : '') + '-' + ly + '.png';
  }
