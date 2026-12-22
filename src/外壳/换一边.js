  /* ---------------- 顶上的「蓝图 / 酒馆」：左栏和预览整个换一边，草稿各存各的 ---------------- */
  var KIND_KEY = 'bp-skin-studio-kind';
  function setKind(kind) {
    if (S.kind === kind) return;
    S.kind = kind; S.editing = false;
    markKind();
    try { localStorage.setItem(KIND_KEY, kind); } catch (_) {}
    setScene(kind === 'theme' ? 'tavern' : S.skinScene || 'tavern');
  }
  function markKind() {
    $('.app').dataset.kind = S.kind;
    $$('#kind-seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.kind === S.kind); });
    if (S.kind === 'theme') syncThemeStage(); else $('#stage-seg').hidden = false;
  }
  function bindKind() {
    $('#kind-seg').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.dataset.kind === S.kind) return;
      if (b.dataset.kind === 'theme') S.skinScene = S.scene;
      setKind(b.dataset.kind);
    });
    if (IS_FILE) { var t = $('#kind-seg [data-kind=theme]'); t.disabled = true; t.title = '离线版没有带酒馆样例，请到线上工坊做酒馆皮肤'; }
  }
