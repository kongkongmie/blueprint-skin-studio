  // V1.7.2 只做一块：与主脑 V1.6.7 MODULE_KEYS 同源
  var MOD_NAMES = { top: 'TOP 卡', vision: '远景', branch: '剧情分支', theatre: '小剧场', log: '总结', timeline: '时间线', ach: '成就' };
  var MOD_TIDS = { top: ['10'], vision: ['12'], branch: ['15', '15b'], theatre: ['17'], log: [], timeline: [], ach: [] };
  var MOD_ORDER = ['top', 'vision', 'log', 'branch', 'theatre', 'ach', 'timeline'];
  function packMods(p) {
    p = p || S.pack;
    if (!p || p.part !== 'module' || !Array.isArray(p.modules)) return null;
    var m = MOD_ORDER.filter(function (k) { return p.modules.indexOf(k) >= 0; });
    return m.length ? m : null;
  }
  function modLabel(m) { return m.map(function (k) { return MOD_NAMES[k]; }).join('、'); }
  function autoIdFor(p) { return slugFromName(p.name) + (packMods(p) ? '-part' : ''); }

