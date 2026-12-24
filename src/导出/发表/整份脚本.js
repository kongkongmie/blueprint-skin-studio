  /* ---- 导入一个配套脚本就能发表：蓝图皮肤、展示图、简介都在脚本文件的 plaza 里 ----
     酒馆助手导入时不认 plaza，会直接丢掉；发到广场的那份脚本里也不带它。
     plaza: { skin: 蓝图皮肤包, summary, tags: [], intro, shots: [{ caption, src: 'data:image/…;base64,…' }] } */
  function readScriptFile(text) {
    var j = null; try { j = JSON.parse(text.replace(/^\uFEFF/, '')); } catch (_) {}
    return j && j.type === 'script' && typeof j.content === 'string' && j.name ? j : null;
  }
  function pubScriptOf(script) {
    var own = Object.assign({}, script); delete own.plaza;
    return { blob: new Blob([JSON.stringify(own, null, 2)], { type: 'application/json' }), name: script.name };
  }
  async function pubShotOf(shot) {
    if (!/^data:image\/(png|jpeg|webp);base64,/.test(shot && shot.src)) throw new Error('脚本里带的展示图读不了');
    var it = pubNewItem({ caption: String(shot.caption || '').slice(0, 40), part: 'tavern' });
    pubSetItemImage(it, await pubEncode(await (await fetch(shot.src)).blob()));
    return it;
  }
  async function pubFromScript(script) {
    var kit = script.plaza, items = [];
    for (var i = 0; i < Math.min((kit.shots || []).length, 6); i++) items.push(await pubShotOf(kit.shots[i]));   // 给蓝图的日夜两张留位置
    if (!importText(JSON.stringify(kit.skin), script.name)) { items.forEach(pubDropItem); return; }
    setKind('skin');
    PUB.items.forEach(pubDropItem); PUB.items = items;
    PUB.kind = 'duo'; PUB.script = pubScriptOf(script);
    $('#pub-summary').value = String(kit.summary || ''); $('#pub-intro').value = String(kit.intro || '');
    $('#pub-tags').value = (kit.tags || []).join(', ');
    openPublish('duo');
    if (!PUB.editId) return;
    pubSyncAuto(); pubRenderList();
  }
  // 两边的「导入」都先问一声：是配套脚本就在这儿办完，返回 true
  function importScript(text) {
    var script = readScriptFile(text);
    if (!script) return false;
    if (PUB.busy) toast('正在发表，等它发完再导入', 'err');
    else if (!script.plaza || !script.plaza.skin) toast('「' + script.name + '」是酒馆助手脚本，里面没带蓝图皮肤，工坊改不了它', 'err');
    else if (IS_FILE) toast('离线版不能发表，请到线上工坊导入这个脚本', 'err');
    else pubFromScript(script).catch(function (e) { toast('导入失败：' + (e && e.message || e), 'err'); });
    return true;
  }
