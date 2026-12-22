  function stkCommit(i, fn) { var st = stickers()[i]; if (!st) return; snapshot(); fn(st); update(); }
  function dupSticker(i) {
    var st = stickers()[i]; if (!st || stickers().length >= STK_MAX) return;
    snapshot(); var c = clone(st); c.x = Math.min(130, c.x + 4); c.y = Math.min(130, c.y + 4);
    stickers().splice(i + 1, 0, c); S.stk = i + 1; update();
  }
  function delSticker(i) { if (!stickers()[i]) return; snapshot(); stickers().splice(i, 1); S.stk = -1; update(); }
  function renderStkPanel() {
    var list = stickers(), bad = stkProblems().map(function (x) { return x[0]; });
    $('#stk-list').innerHTML = list.length ? list.map(function (st, i) {
      var u = viewUrl(st.url);
      return '<button class="stk-it' + (i === S.stk ? ' on' : '') + (bad.indexOf(i) >= 0 ? ' bad' : '') + '" data-stki="' + i + '" style="background-image:' + (u ? 'url(&quot;' + esc(u) + '&quot;)' : 'none') + '" title="第 ' + (i + 1) + ' 张"><i>' + (i + 1) + '</i></button>';
    }).join('') : '<div class="stk-empty">还没有贴纸。把图片拖到右边的面板上，或者在上面贴一个链接。</div>';
    var cnt = $('#cnt-f'); cnt.hidden = !bad.length; cnt.textContent = bad.length;
    var st = list[S.stk], ed = $('#stk-ed');
    if (!st) { ed.innerHTML = ''; return; }
    var state = urlState(st.url), focusId = document.activeElement && document.activeElement.id;
    var seg = function (key, opts) { return '<span class="seg" data-stkseg="' + key + '">' + opts.map(function (o) { return '<button data-v="' + o[0] + '"' + (st[key] === o[0] ? ' class="on"' : '') + '>' + o[1] + '</button>'; }).join('') + '</span>'; };
    var rng = function (key, label, min, max, step, fmt) { return '<label>' + label + ' <input type="range" data-stkr="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + st[key] + '"><output>' + fmt(st[key]) + '</output></label>'; };
    if (focusId === 'stk-u' || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.stkr)) {
      ed.querySelectorAll('output').forEach(function (o) { var r = o.previousElementSibling; o.textContent = r.dataset.stkr === 'rot' ? st.rot + '°' : r.dataset.stkr === 'op' ? Math.round(st.op * 100) + '%' : st.w + '%'; });
      var stEl = ed.querySelector('.asset-st'); if (stEl) { stEl.className = 'asset-st ' + state[0]; stEl.textContent = state[1]; }
      return;
    }
    ed.innerHTML = '<div class="stk-ed"><div class="asset-h"><b>第 ' + (S.stk + 1) + ' 张贴纸</b><small>在右边拖动位置、拖蓝点改大小</small></div>' +
      '<div class="asset-row"><input class="in" id="stk-u" value="' + esc(isLocal(st.url) ? '' : st.url) + '" placeholder="' + (isLocal(st.url) ? '（本地图）换成 https 公链…' : 'https://…') + '" spellcheck="false" autocomplete="off"><button class="btn sm ghost" id="stk-relocal">换本地图</button></div>' +
      '<div class="asset-st ' + state[0] + '">' + state[1] + '</div>' +
      '<div class="row"><span>吸附</span>' + seg('anchor', [['shell', '面板'], ['header', '顶栏'], ['nav', '导航栏'], ['main', '内容']]) +
        (st.anchor === 'main' ? '<span>跟着</span><span class="seg" data-stkseg="sec">' + STK_SECS.map(function (o) { return '<button data-v="' + o[0] + '"' + ((st.sec || '') === o[0] ? ' class="on"' : '') + '>' + o[1] + '</button>'; }).join('') + '</span>' : '') + '<span>层级</span>' + seg('z', [['over', '盖在上面'], ['mid', '夹层'], ['under', '垫在底下']]) + '</div>' +
      '<div class="row"><span>显示</span>' + seg('only', [['both', '日夜都显示'], ['day', '只日间'], ['night', '只夜间']]) + '<label><input type="checkbox" id="stk-flip"' + (st.flip ? ' checked' : '') + '> 左右翻转</label></div>' +
      '<div class="row">' + rng('w', '大小', 2, 100, 0.5, function (v) { return v + '%'; }) + rng('rot', '旋转', -180, 180, 1, function (v) { return v + '°'; }) + rng('op', '透明', 0.1, 1, 0.05, function (v) { return Math.round(v * 100) + '%'; }) + '</div>' +
      '<div class="row"><button class="btn sm ghost" data-stka="dup">复制一张</button><button class="btn sm ghost" data-stka="up">往上一层</button><button class="btn sm ghost" data-stka="down">往下一层</button><button class="btn sm ghost" data-stka="del" style="color:var(--ui-red)">删除</button></div></div>';
  }
