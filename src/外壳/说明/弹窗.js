  function fmtPitfallInline(raw) {
    var codes = [];
    var masked = raw.replace(/``\s+([\s\S]+?)\s+``(?=\s|$)|`([^`]+)`/g, function (_, dbl, sgl) {
      var idx = codes.length;
      codes.push('<code>' + esc(dbl !== undefined ? dbl : sgl) + '</code>');
      return '\x00C' + idx + '\x00';
    });
    masked = esc(masked).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    return masked.replace(/\x00C(\d+)\x00/g, function (_, n) { return codes[+n]; });
  }

  function renderPitfallsHtml(md) {
    var lines = md.split(/\r?\n/), out = [];
    var inTopList = false, inTopLi = false, inSubList = false, subTag = '';
    function closeSub() {
      if (inSubList) { out.push('</' + subTag + '>'); inSubList = false; subTag = ''; }
    }
    function closeTopLi() {
      closeSub();
      if (inTopLi) { out.push('</li>'); inTopLi = false; }
    }
    function closeTopList() {
      closeTopLi();
      if (inTopList) { out.push('</ul>'); inTopList = false; }
    }
    lines.forEach(function (line) {
      var m;
      if (!line.trim()) { closeTopList(); return; }
      if ((m = /^#\s+(.+)$/.exec(line))) {
        closeTopList(); out.push('<h3>' + fmtPitfallInline(m[1]) + '</h3>');
      } else if ((m = /^##\s+(.+)$/.exec(line))) {
        closeTopList(); out.push('<h4>' + fmtPitfallInline(m[1]) + '</h4>');
      } else if ((m = /^-\s+(.+)$/.exec(line))) {
        if (!inTopList) { out.push('<ul>'); inTopList = true; }
        closeTopLi();
        out.push('<li>' + fmtPitfallInline(m[1]));
        inTopLi = true;
      } else if ((m = /^  (\d+\.|-)\s+(.+)$/.exec(line))) {
        var nextTag = m[1] === '-' ? 'ul' : 'ol';
        if (!inTopList) { out.push('<ul><li>'); inTopList = true; inTopLi = true; }
        if (inSubList && subTag !== nextTag) closeSub();
        if (!inSubList) { out.push('<' + nextTag + '>'); inSubList = true; subTag = nextTag; }
        out.push('<li>' + fmtPitfallInline(m[2]) + '</li>');
      } else {
        closeTopList(); out.push('<p>' + fmtPitfallInline(line) + '</p>');
      }
    });
    closeTopList();
    return out.join('');
  }

  function setGuideTab(tabKey) {
    var key = tabKey === 'ai' || tabKey === 'pitfalls' ? tabKey : 'start';
    S.guideTab = key;
    $$('#guide-tabs .guide-tab').forEach(function (b) {
      var on = b.dataset.gt === key;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('#guide-bd .guide-pane').forEach(function (p) {
      var on = p.dataset.gp === key;
      p.classList.toggle('on', on);
      p.hidden = !on;
    });
    var bd = $('#guide-bd');
    if (bd) bd.scrollTop = 0;
  }

  function renderGuideContent() {
    var aiPre = $('#ai-prompt-pre');
    if (aiPre) aiPre.textContent = AI_SKIN_PROMPT;
    var pitMd = $('#pitfalls-md');
    if (pitMd) pitMd.innerHTML = renderPitfallsHtml(SKIN_PITFALLS_MD);
  }

  function openGuideModal(tabKey, isAuto) {
    renderGuideContent();
    S.guideAuto = !!isAuto;
    setGuideTab(tabKey || 'start');
    $('#m-help').classList.add('on');
  }

  function closeGuideModal() {
    S.guideAuto = false;
    $('#m-help').classList.remove('on');
    try { localStorage.setItem(GUIDE_SEEN_KEY, '1'); } catch (_) {}
  }

  var dlStudioBusy = false;
  async function downloadLocalStudio(btn) {
    if (dlStudioBusy) return;
    if (location.protocol === 'file:') {
      toast('你当前打开的本身就是本地文件，直接把电脑里这份 HTML 发给 AI 即可', 'ok');
      return;
    }
    dlStudioBusy = true;
    var origText = btn ? btn.textContent : '';
    $$('[data-dl-studio]').forEach(function (b) { b.disabled = true; });
    if (btn) btn.textContent = '正在准备下载…';
    try {
      var resp = await fetch(location.href.split('#')[0], { cache: 'no-cache' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      var buf = await resp.arrayBuffer();
      var html = new TextDecoder('utf-8').decode(buf);
      if (!/<html[\s>]/i.test(html) || html.indexOf('BP_SKIN_CORE') < 0) throw new Error('BAD_HTML');
      var url = URL.createObjectURL(new Blob([buf], { type: 'text/html;charset=utf-8' }));
      var a = document.createElement('a');
      a.href = url;
      a.download = '蓝图皮肤工坊.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
      toast('已下载「蓝图皮肤工坊.html」，可连同提示词一起发给 AI 或离线双击打开', 'ok');
    } catch (_) {
      toast('拉取原始文件失败（可能处于离线状态），请联网后重试', 'err');
    } finally {
      dlStudioBusy = false;
      $$('[data-dl-studio]').forEach(function (b) { b.disabled = false; });
      if (btn && origText) btn.textContent = origText;
    }
  }

