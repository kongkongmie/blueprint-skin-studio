  function setStageMode(m) {
    S.stage = m;
    $$('#stage-seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.sm === m); });
    $('#stage').classList.toggle('both', m === 'both');
    $('#sf-day').hidden = m === 'night';
    $('#sf-night').hidden = m === 'day';
  }
  function renderBgs() {
    $('#bgs').innerHTML = BGS.map(function (b) { return '<button class="bgchip' + (S.bg === b.key ? ' on' : '') + '" data-bg="' + b.key + '"><i style="background:' + b.sw + '"></i>' + b.label + '</button>'; }).join('');
  }

