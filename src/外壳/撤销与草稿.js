  /* ---------------- 通用 ---------------- */
  function toast(msg, kind) {
    var t = $('#toast'); t.textContent = msg; t.className = 'toast on' + (kind ? ' ' + kind : '');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = 'toast' + (kind ? ' ' + kind : ''); }, kind === 'err' ? 3600 : 2400);
  }
  function slugFromName(name) {
    var s = String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    return s.length >= 2 ? s : Core.autoId(name || 'skin');
  }
  function snapshot() {
    if (!S.pack) return;
    var j = JSON.stringify(S.kind === 'theme' ? { theme: S.theme } : { pack: S.pack, idAuto: S.idAuto });
    if (S.history[S.history.length - 1] !== j) S.history.push(j);
    if (S.history.length > 50) S.history.shift();
    syncUndo();
  }
  function syncUndo() { $('#b-undo').disabled = $('#t-undo').disabled = !S.history.length; }
  function markEdit() {
    if (!S.editing) { snapshot(); S.editing = true; }
    clearTimeout(S.editTimer); S.editTimer = setTimeout(function () { S.editing = false; }, 1200);
  }
  function undo() {
    var j = S.history.pop(); syncUndo();
    if (!j) return;
    var o = JSON.parse(j);
    if ((S.kind === 'theme') !== !!o.theme) setKind(o.theme ? 'theme' : 'skin');   // 撤的是另一边的改动，先切过去
    if (o.theme) { S.theme = o.theme; S.editing = false; fillThemeForm(); updateTheme(); toast('已撤销'); return; }
    S.pack = o.pack; S.idAuto = o.idAuto; S.editing = false;
    fillForm(); update(); toast('已撤销');
  }
