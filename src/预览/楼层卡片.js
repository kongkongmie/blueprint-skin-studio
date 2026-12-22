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
  // 一楼正文：段落 + 蓝图各张卡片。简化舞台、分享长图、酒馆样例都用这一份
  function sampleReply(forShare) {
    var fr = function (tid, label) { return '<iframe data-tid="' + tid + '" title="' + label + '" scrolling="no" srcdoc="' + esc(frameDoc(tid, forShare)) + '"></iframe>'; };
    return (fr('10', 'TOP 状态栏') +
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
    fr('17', '小剧场玻璃温室'));
  }
  var SAMPLE_USER = '<p class="native">（我扶她走下车厢的台阶）<q>“雪太大了，我送您到出口。”</q></p>';

