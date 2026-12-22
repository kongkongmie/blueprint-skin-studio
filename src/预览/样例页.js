  function frameDoc(tid, forShare) {
    var raw = REAL_FRAMES[tid] || '<!DOCTYPE html><html><body></body></html>';
    // 清理 15 号基模板里失效的外链背景图，避免在线模式长时间等待
    raw = raw.replace(/url\(\s*(['"]?)https:\/\/i\.postimg\.cc\/DZbjkx5J\/meow\.png\1\s*\)/gi, 'none');
    if (forShare) {
      raw = raw
        .replace(/<link\b[^>]*>/gi, '')
        .replace(/@import\s+(?:url\([^)]*\)|"[^"]*"|'[^']*')[^;]*;/gi, '')
        .replace(/url\(\s*(['"]?)https?:\/\/[^)"'\s]+\1\s*\)/gi, 'none');
    }
    return raw;
  }
  var STG_CHAT_LAB = '② 聊天楼层（真机原装卡片：TOP / 段评 / 远景 / 摘要 / 分支 / 温室 / 成就 / 时间线）';
  function stageDoc(forShare) {
    var fr = function (tid, label) { return '<iframe data-tid="' + tid + '" title="' + label + '" scrolling="no" srcdoc="' + esc(frameDoc(tid, forShare)) + '"></iframe>'; };
    return '<!DOCTYPE html><html data-bp-skin="kongming"><head><meta charset="utf-8"><style id="tavern"></style><style id="bp-base">' + REAL_HOST_CSS + '</style><style id="bp-custom-skin-host"></style></head><body class="bp-studio-stage' + (forShare ? ' bp-studio-share' : '') + '">' +
      '<div id="top-bar"><span>☰</span><span>🎨</span><span>🧩</span><span>👤</span><b>SillyTavern</b><span class="sp">（模拟的酒馆原生界面：顶栏 / 正文 / 输入框都不该被皮肤改动）</span></div>' +
      '<div class="wrap">' +
      '<div class="stg-lab">① 蓝图主脑面板（真机原装组件）<b id="stg-skin-meta" style="font-weight:600;letter-spacing:.04em;opacity:.95"></b></div>' +
      REAL_PANEL_HTML +
      '<div class="stg-lab" id="stg-chat-lab">' + STG_CHAT_LAB + '</div>' +
      '<div id="chat">' +
      '<div class="mes"><div class="avatar">安</div><div class="mes_block"><div class="ch_name">安娜 <small>#12 · 23:41</small></div>' +
      '<details class="mes_reasoning_details"><summary>💭 思考过程（酒馆原生推理块）</summary>这里是酒馆原生的推理块，皮肤不应该改到它。</details>' +
      '<div class="mes_text">' +
      fr('10', 'TOP 状态栏') +
      '<p class="native">火车顶着暴风雪进了莫斯科站。她在车厢门口停了一下，那个年轻军官已经侧身让出了路。<q>“对不起，”</q>他说，<q>“您是在找什么人吗？”</q></p>' +
      '<p class="native">她看了他一眼。<em>他的目光停得太久了。</em>月台那头有人在喊，说一个看道工被倒退的车厢轧死了。她低声说了一句<span class="custom-bp-em">【这是个不祥的兆头】</span>，没有人接话。' +
      '<button class="hc-bubble bubble skin-kongming" data-act="hc" title="段评">评 99+</button></p>' +
      '<div class="hc-layer layer skin-kongming reader-kongming"><div class="hc-head"><b>段评</b>这一段 · 99+<span>跟随皮肤色板</span></div>' +
      '<div class="hc-row"><span class="hc-k">(´；ω；`)</span><span class="hc-t">「不祥的兆头」这句我直接破防</span><span class="hc-mark">♥ 812</span></div>' +
      '<div class="hc-row"><span class="hc-k">(・∀・)</span><span class="hc-t">月台上的那一眼，后面全是伏笔</span><span class="hc-mark">♥ 433</span></div></div>' +
      '<details><summary><span class="custom-bpx-th-t">小剧场 · 番外</span><span class="custom-bpx-th-m"><span>未闭合折叠条预览</span><span>点开看草稿</span></span></summary>番外草稿写到一半……</details>' +
      fr('12', '远景卡') +
      REAL_LOG_HTML +
      fr('15', '剧情分支选择器') +
      fr('17', '小剧场玻璃温室') +
      '</div>' +
      REAL_ACH_HTML +
      REAL_TL_HTML +
      '</div></div>' +
      '<div class="mes user"><div class="avatar">你</div><div class="mes_block"><div class="ch_name">你 <small>#13</small></div><div class="mes_text"><p class="native">（我扶她走下车厢的台阶）<q>“雪太大了，我送您到出口。”</q></p></div></div></div>' +
      '</div>' +
      '<div id="send_form"><input id="send_textarea" placeholder="输入消息（酒馆原生输入框）"><button id="send_but">➤</button></div>' +
      '</div></body></html>';
  }

