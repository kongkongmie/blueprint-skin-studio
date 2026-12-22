  function wireStage(st) {
    var doc = st.fr.contentDocument;
    doc.addEventListener('click', function (e) {
      var t = e.target;
      var timeline = t.closest('.btl-head');
      if (timeline) {
        var panel = timeline.closest('.btl');
        var details = panel.querySelector('.btl-scroll');
        if (!details) {
          details = doc.createElement('div');
          details.className = 'btl-scroll';
          details.innerHTML = '<ol class="btl-list"><li class="btl-now">今天 · 2月10日 周五 · 上午</li><li class="btl-it today"><span class="btl-rel">今天</span><span class="btl-dot"></span><span class="btl-txt">在车站初次相遇</span></li><li class="btl-it fut"><span class="btl-rel">3 天后</span><span class="btl-dot"></span><span class="btl-txt">约好在舞会上再见</span></li></ol>';
          panel.appendChild(details);
        }
        var expanded = timeline.getAttribute('aria-expanded') !== 'true';
        details.hidden = !expanded;
        timeline.setAttribute('aria-expanded', String(expanded));
        return;
      }
      if (S.scene === 'tavern' && t.closest('.fh-close')) { setSceneView('chat'); return; }
      var hc = t.closest('[data-act="hc"]');
      if (hc) { e.preventDefault(); doc.querySelector('.hc-layer').classList.toggle('on'); return; }
      if (t.closest('[data-act="mode"],.fh-theme')) { setStageMode(S.stage === 'night' ? 'day' : S.stage === 'day' ? 'night' : 'both'); return; }
      var sw = t.closest('.fh-cell'); if (sw) { var swb = sw.querySelector('.fh-sw'); if (swb) swb.classList.toggle('on'); return; }
      var chip = t.closest('.fh-chip'); if (chip) { chip.classList.toggle('on'); return; }
      var nav = t.closest('.fh-nav-item');
      if (nav) {
        showStagePanelPage(st, nav);
        if (S.stage === 'both') {
          var other = STAGES[st.mode === 'day' ? 'night' : 'day'];
          if (other.ready) {
            var peer = other.fr.contentDocument.querySelector('.fh-nav-item[data-nav="' + nav.dataset.nav + '"]');
            if (peer) showStagePanelPage(other, peer);
          }
        }
        doc.querySelector('.fh-header').scrollIntoView({ block: 'start' });
        return;
      }
      var action = t.closest('[data-qr="preview"]');
      if (action) {
        var input = doc.querySelector('[data-preview-input]');
        input.value = action.dataset.qrLabel;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      var choice = t.closest('[data-preview-choices] button');
      if (choice) choice.parentNode.querySelectorAll('button').forEach(function (button) {
        button.classList.toggle('on', button === choice);
        button.setAttribute('aria-pressed', String(button === choice));
      });
      var group = t.closest('[data-preview-group]');
      if (group) {
        var opened = group.getAttribute('aria-expanded') !== 'true';
        group.setAttribute('aria-expanded', String(opened));
        group.querySelector('span').textContent = opened ? '收起' : '展开';
        group.nextElementSibling.hidden = !opened;
      }
      var toggle = t.closest('[data-preview-switch]');
      if (toggle) toggle.setAttribute('aria-checked', String(toggle.classList.toggle('on')));
    });
    syncStageScroll(st);
    Array.prototype.forEach.call(doc.querySelectorAll('iframe[data-tid]'), function (f) {
      var go = function () { wireFrame(st, f); };
      f.addEventListener('load', go);
      if (f.contentDocument && f.contentDocument.readyState === 'complete' && f.contentDocument.body && f.contentDocument.body.firstChild) go();
    });
  }
  // 日夜同屏时两边同步滚动
  function syncStageScroll(st) {
    var doc = st.fr.contentDocument;
    var scroller = function (d) { return S.scene === 'tavern' ? d.getElementById('chat') : d.scrollingElement; };
    (S.scene === 'tavern' ? scroller(doc) : doc).addEventListener('scroll', function () {
      if (S.stage !== 'both' || st.syncing) return;
      var other = STAGES[st.mode === 'day' ? 'night' : 'day'];
      if (!other.ready) return;
      other.syncing = true;
      scroller(other.fr.contentDocument).scrollTop = scroller(doc).scrollTop;
      requestAnimationFrame(function () { other.syncing = false; });
    }, { passive: true });
  }
