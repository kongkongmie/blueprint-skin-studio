  /* ---------------- 起点模板 ---------------- */
  function renderStarters() {
    $('#starters').innerHTML = window.BP_STARTERS.map(function (s) {
      var d = s.pack.tokens.day, n = s.pack.tokens.night;
      return '<button class="st-card" data-starter="' + s.key + '" title="载入「' + esc(s.label) + '」作为起点">' +
        '<span class="st-sw"><span style="background:' + d.surface + '"></span><span style="background:' + d.accent + '"></span><span style="background:' + d.highlight + '"></span><span style="background:' + n.surface + '"></span><span style="background:' + n.accent + '"></span></span>' +
        '<b>' + esc(s.label) + '</b><i>' + esc(s.note) + '</i></button>';
    }).join('');
  }

