/* 三国战纪 · 人遁书火柱持续特效图层
 * 挂在 #map 上，独立 canvas（不复用 battleEffects，避免被特效播放 clearRect 冲掉）。
 * 暴露 window.__nzSGFireLayer.setFires(fires) 由 sanguo-story.js 同步火柱数组。
 * 每个火柱 {x, y, left}：x/y 为战场格子坐标（16x10），每格 56px。
 */
(function () {
  'use strict';
  if (!document.body || !document.body.classList.contains('battle-page')) return;

  var CELL = 56;
  var map = document.getElementById('map');
  if (!map) return;

  var canvas = document.createElement('canvas');
  canvas.id = 'sanguoFireLayer';
  canvas.width = 896;
  canvas.height = 560;
  canvas.setAttribute('aria-hidden', 'true');
  map.appendChild(canvas);

  var ctx = canvas.getContext('2d');
  var fires = [];

  function assetUrl(name) {
    var base = window.__nzHotScriptUrl || (typeof location !== 'undefined' ? location.href : '');
    return new URL('./assets/' + name, base).href;
  }

  var frames = [];
  [0, 1].forEach(function (i) {
    var img = new Image();
    img.src = assetUrl('sanguo-fx-fire-pillar' + i + '.png');
    frames[i] = img;
  });

  function setFires(list) {
    fires = Array.isArray(list) ? list.slice() : [];
  }

  function drawFrame(t) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!fires.length) return;
    var phase = Math.floor((t || 0) / 260) % 2; // 两帧交替，约 3.8fps 像素跳动
    var img = frames[phase];
    if (!img || !img.complete || !img.naturalWidth) img = frames[0];
    if (!img || !img.naturalWidth) return;
    var iw = img.naturalWidth, ih = img.naturalHeight;
    // 火焰宽 2 格，底部对齐格子下沿略下，覆盖九宫格中心
    var dw = CELL * 2;
    var dh = Math.round(ih * dw / iw);
    fires.forEach(function (f) {
      var cx = (f.x + 0.5) * CELL;
      var baseY = (f.y + 1) * CELL;
      var dx = Math.round(cx - dw / 2);
      var dy = Math.round(baseY - dh + 10);
      ctx.drawImage(img, dx, dy, dw, dh);
    });
  }

  function loop(t) {
    drawFrame(t);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  window.__nzSGFireLayer = { setFires: setFires };
})();
