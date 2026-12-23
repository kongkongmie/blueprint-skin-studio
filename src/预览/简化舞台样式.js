  /* ---------------- 预览舞台 ---------------- */
  var STAGE_SCREEN_H = 780;   // 酒馆电脑端主脑面板大约这么高（手机略矮）
  // 只做一块：两种舞台都只留选中的卡片
  var MODULE_ONLY_CSS = [
    'html[data-mod-only] :is(#fruit-heart-v6#fruit-heart-v6#fruit-heart-v6,.wrap>.stg-lab:first-of-type,.hc-bubble,.hc-layer){display:none!important}',
    'html[data-mod-only]:not([data-mod-show~="top"]) iframe[data-tid="10"],html[data-mod-only]:not([data-mod-show~="vision"]) iframe[data-tid="12"],html[data-mod-only]:not([data-mod-show~="branch"]) iframe[data-tid="15"]{display:none!important}',
    'html[data-mod-only]:not([data-mod-show~="theatre"]) :is(iframe[data-tid="17"],.mes_text>details:not(.mes_reasoning_details)),html[data-mod-only]:not([data-mod-show~="log"]) .custom-meow-fm-ghost,html[data-mod-only]:not([data-mod-show~="ach"]) .bpa-host,html[data-mod-only]:not([data-mod-show~="timeline"]) .btl{display:none!important}'
  ].join('\n');
  function tavernCss(bg) {
    return [
      ':root{--SmartThemeBodyColor:' + bg.body + ';--SmartThemeEmColor:' + bg.em + ';--SmartThemeQuoteColor:' + bg.quote + ';--SmartThemeBlurTintColor:' + bg.tint + ';--SmartThemeChatTintColor:' + bg.chat + ';--SmartThemeBorderColor:' + bg.border + ';--mainFontFamily:"Noto Sans SC",-apple-system,"Microsoft YaHei UI",sans-serif}',
      'html,body{margin:0;min-height:100%}',
      'body{background:' + bg.bg + ' fixed;color:var(--SmartThemeBodyColor);font:15px/1.7 var(--mainFontFamily)}',
      '#top-bar{position:sticky;top:0;z-index:5;height:34px;display:flex;align-items:center;gap:14px;padding:0 12px;background:var(--SmartThemeBlurTintColor);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border-bottom:1px solid var(--SmartThemeBorderColor);color:var(--SmartThemeBodyColor);font-size:12px}',
      '#top-bar span{opacity:.8}#top-bar .sp{margin-left:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
      '@media (max-width:560px){#top-bar .sp{display:none}}',
      // 真酒馆全局就是 border-box；少了这句，总结卡（LOG）会比别的卡宽出 40px
      '*{box-sizing:border-box}',
      '.wrap{padding:12px 12px 0;max-width:784px;margin:0 auto}',
      '.stg-lab{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin:14px 2px 7px;font:600 10.5px/1 "SF Mono",Consolas,monospace;letter-spacing:.12em;color:var(--SmartThemeBodyColor);opacity:.55}',
      '.stg-lab::after{content:"";flex:1;height:1px;background:var(--SmartThemeBorderColor)}',
      MODULE_ONLY_CSS,
      '.stg-lab>b{order:3;flex:1 1 100%;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.4}',
      '#chat{background:var(--SmartThemeChatTintColor);border:1px solid var(--SmartThemeBorderColor);border-radius:10px;padding:2px 10px}',
      '.mes{display:flex;gap:10px;padding:12px 2px;border-bottom:1px solid var(--SmartThemeBorderColor)}',
      '.mes:last-child{border-bottom:0}',
      '.avatar{flex:none;width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#8a96a8,#5b6577);display:grid;place-items:center;color:#fff;font-size:15px}',
      '.mes.user .avatar{background:linear-gradient(135deg,#a88f73,#6d5a45)}',
      '.mes_block{flex:1;min-width:0}',
      '.ch_name{font-weight:700;font-size:14px;color:var(--SmartThemeBodyColor);display:flex;gap:8px;align-items:baseline}',
      '.ch_name small{font-weight:400;font-size:11px;opacity:.55}',
      '.mes_text{color:var(--SmartThemeBodyColor);line-height:1.8;font-size:15px}',
      '.mes_text p{margin:.55em 0}',
      '.mes_text q{color:var(--SmartThemeQuoteColor)}.mes_text q::before,.mes_text q::after{content:none}',
      '.mes_text em{color:var(--SmartThemeEmColor)}',
      '.mes_text iframe{display:block;width:100%;border:0;margin:8px 0;background:transparent;color-scheme:normal}',
      '.mes_reasoning_details{border:1px solid var(--SmartThemeBorderColor);border-radius:8px;padding:4px 10px;margin:4px 0 8px;font-size:13px;color:var(--SmartThemeBodyColor)}',
      '.mes_reasoning_details summary{cursor:pointer;opacity:.75}',
      '#send_form{position:sticky;bottom:0;margin:12px -12px 0;display:flex;gap:8px;align-items:center;padding:9px 12px;background:var(--SmartThemeBlurTintColor);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border-top:1px solid var(--SmartThemeBorderColor);color:var(--SmartThemeBodyColor)}',
      '#send_textarea{flex:1;height:32px;border-radius:8px;border:1px solid var(--SmartThemeBorderColor);background:' + bg.input + ';color:var(--SmartThemeBodyColor);padding:6px 10px;font:13px var(--mainFontFamily);opacity:.95}',
      '#send_but{width:32px;height:32px;border-radius:50%;border:1px solid var(--SmartThemeBorderColor);background:transparent;color:var(--SmartThemeBodyColor)}',
      'body.bp-studio-stage #fruit-heart-v6.open{position:relative!important;inset:auto!important;top:auto!important;left:auto!important;width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;padding:4px 0 8px!important;background:transparent!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;z-index:1!important;display:flex!important;justify-content:center!important}',
      // V1.7.4 预览面板跟酒馆里一样是一屏高、内容在里面滚：贴纸按「一屏」摆，导进酒馆位置才对得上。分享长图仍然整页展开
      'body.bp-studio-stage #fruit-heart-v6 .fh-shell{width:min(100%,520px)!important;height:' + STAGE_SCREEN_H + 'px!important;max-height:none!important}',
      'body.bp-studio-stage:not(.bp-studio-share) #fruit-heart-v6 .fh-main{overflow-y:auto!important;overflow-x:hidden!important;min-height:0!important;overscroll-behavior:contain}',
      'body.bp-studio-share #fruit-heart-v6 .fh-shell{height:auto!important}',
      'body.bp-studio-share #fruit-heart-v6 .fh-main{height:auto!important;max-height:none!important;overflow:visible!important}',
      // 长图里整块面板的贴纸只铺在第一屏（跟酒馆里打开时看到的一样）
      'body.bp-studio-share #fruit-heart-v6 .fh-shell>.fh-stk-layer{bottom:auto!important;height:' + STAGE_SCREEN_H + 'px!important}'
    ].join('\n');
  }

