  /* ---------------- 发表到皮肤广场 ---------------- */
  // 皮肤广场在蓝乐园 /skins 下（与工坊不同源）。发表、登录身份都经 HOME_ORIGIN/skins/bridge 小窗 postMessage 中转。
  // HOME_ORIGIN：线上固定为蓝乐园；本地测试时工坊开在 127.0.0.1:<端口> → 蓝乐园取 localhost:<同端口>（两个 hostname 即两个源）。
  var ONLINE_HOME = 'https://home.lanleyuan.workers.dev';
  var IS_FILE = location.protocol === 'file:';
  var HOME_ORIGIN = (!IS_FILE && location.hostname === '127.0.0.1') ? 'http://localhost:' + (location.port || '80') : ONLINE_HOME;
  var BASE = HOME_ORIGIN + '/skins';
  var ONLINE = ONLINE_HOME + '/skins';       // 离线 file:// 打开时去这里
  var PUB_MAX_IMG = 8, PUB_MAX_BYTES = 5 * 1024 * 1024, PUB_MAX_H = 16000;
  var PUB = { items: [], kind: '', script: null, editId: '', epoch: 0, chain: Promise.resolve(), sig: '', busy: false, replaceIdx: -1, last: null, uid: 0 };

  function fmtBytes(n) { return n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function pubTags(str) {
    return String(str || '').split(/[,，、;；]+/).map(function (t) { return t.trim(); }).filter(Boolean);
  }

