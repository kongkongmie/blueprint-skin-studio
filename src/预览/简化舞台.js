  var STG_CHAT_LAB = '② 聊天楼层（真机原装卡片：TOP / 段评 / 远景 / 摘要 / 分支 / 温室 / 成就 / 时间线）';
  function stageDoc(forShare) {
    return '<!DOCTYPE html><html data-bp-skin="kongming"><head><meta charset="utf-8"><style id="tavern"></style><style id="bp-base">' + REAL_HOST_CSS + REST_HOST_CSS + PANEL_INLINE_CSS + '</style><style id="bp-custom-skin-host"></style></head><body class="bp-studio-stage' + (forShare ? ' bp-studio-share' : '') + '">' +
      '<div id="top-bar"><span>☰</span><span>🎨</span><span>🧩</span><span>👤</span><b>SillyTavern</b><span class="sp">（模拟的酒馆原生界面：顶栏 / 正文 / 输入框都不该被皮肤改动）</span></div>' +
      '<div class="wrap">' +
      '<div class="stg-lab">① 蓝图主脑面板（真机原装组件）<b id="stg-skin-meta" style="font-weight:600;letter-spacing:.04em;opacity:.95"></b></div>' +
      REAL_PANEL_HTML +
      '<div class="stg-lab" id="stg-chat-lab">' + STG_CHAT_LAB + '</div>' +
      '<div id="chat">' +
      '<div class="mes"><div class="avatar">安</div><div class="mes_block"><div class="ch_name">安娜 <small>#12 · 23:41</small></div>' +
      '<details class="mes_reasoning_details"><summary>💭 思考过程（酒馆原生推理块）</summary>这里是酒馆原生的推理块，皮肤不应该改到它。</details>' +
      '<div class="mes_text">' +
      sampleReply(forShare) +
      '</div>' +
      REAL_ACH_HTML +
      REAL_TL_HTML +
      '</div></div>' +
      '<div class="mes user"><div class="avatar">你</div><div class="mes_block"><div class="ch_name">你 <small>#13</small></div><div class="mes_text">' + SAMPLE_USER + '</div></div></div>' +
      '</div>' +
      '<div id="send_form"><input id="send_textarea" placeholder="输入消息（酒馆原生输入框）"><button id="send_but">➤</button></div>' +
      '</div></body></html>';
  }

