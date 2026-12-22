  function openShareModal() {
    shareOpts.lite = S.lite;
    shareUiSync();
    $('#m-share').classList.add('on');
    generateShareImage();
  }
  function closeShareModal() {
    shareSeq++;
    $('#m-share').classList.remove('on');
    shareSetBusy(false);
  }
  function downloadShareImage() {
    if (!shareUrl || !shareBlob) return;
    var fn = shareFileName();
    var a = document.createElement('a');
    a.href = shareUrl; a.download = fn;
    document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); }, 100);
    toast('已保存长图「' + fn + '」', 'ok');
  }
  async function copyShareImage() {
    if (!shareBlob) return;
    if (!navigator.clipboard || typeof navigator.clipboard.write !== 'function' || typeof ClipboardItem === 'undefined') {
      toast('当前浏览环境不支持直接复制图片，请点「保存长图」或右键上方预览图复制', 'err');
      return;
    }
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': shareBlob })]);
      toast('已复制长图到剪贴板，可直接粘贴发送', 'ok');
    } catch (_) {
      toast('当前页面权限不允许写入图片剪贴板，请点「保存长图」或右键上方预览图复制', 'err');
    }
  }

