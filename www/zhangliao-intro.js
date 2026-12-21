/* 三国战纪·BOSS 登场动画（通用）
 * 每个 BOSS 一段逐帧精灵表动画，全屏 overlay 播放一次，播完自动移除。
 * 由 sanguo-story.js 在 BOSS 生成时调用 window.__nzBossIntro.play(name)。
 * 已接入：张辽(39帧@100ms)、沙摩柯(13帧@100ms)。
 */
(function () {
  'use strict';

  // BOSS -> 动画配置
  var CFG = {
    '张辽': {
      icon: 'sanguo-fx-zhangliao-entrance.png?v=zl1',
      frames: 39, cols: 8, rows: 5, frameMs: 100,
      label: '张辽', aspect: '282 / 186'
    },
    '沙摩柯': {
      icon: 'sanguo-fx-shamoke-entrance.png?v=smk1',
      frames: 13, cols: 8, rows: 2, frameMs: 100,
      label: '沙摩柯', aspect: '397 / 218'
    }
  };

  var playing = false;

  function play(name) {
    var cfg = CFG[name];
    if (!cfg || playing) return;
    playing = true;

    var spriteUrl = new URL('./assets/' + cfg.icon, document.baseURI).href;
    var host = document.createElement('div');
    host.className = 'zl-intro';
    host.style.setProperty('--zl-dur', (cfg.frames * cfg.frameMs / 1000) + 's');
    host.setAttribute('aria-hidden', 'true');
    var art = document.createElement('div');
    art.className = 'zl-intro__art';
    art.style.aspectRatio = cfg.aspect;
    art.style.backgroundImage = 'url(' + spriteUrl + ')';
    host.appendChild(art);
    var label = document.createElement('div');
    label.className = 'zl-intro__label';
    label.textContent = cfg.label;
    host.appendChild(label);
    document.body.appendChild(host);

    function cleanup() {
      if (host.parentNode) host.parentNode.removeChild(host);
      playing = false;
    }

    var probe = new Image();
    probe.onload = function () {
      host.classList.add('is-active');
      var i = 0;
      var timer = setInterval(function () {
        if (i >= cfg.frames) {
          clearInterval(timer);
          cleanup();
          return;
        }
        var col = i % cfg.cols;
        var row = Math.floor(i / cfg.cols);
        var px = cfg.cols > 1 ? (col / (cfg.cols - 1)) * 100 : 0;
        var py = cfg.rows > 1 ? (row / (cfg.rows - 1)) * 100 : 0;
        art.style.backgroundPosition = px + '% ' + py + '%';
        i++;
      }, cfg.frameMs);
      setTimeout(function () { clearInterval(timer); cleanup(); }, cfg.frames * cfg.frameMs + 400);
    };
    probe.onerror = cleanup;
    probe.src = spriteUrl;
  }

  // 兼容旧调用：window.__nzZLIntro.play() 默认播张辽
  window.__nzZLIntro = { play: function () { play('张辽'); } };
  window.__nzBossIntro = { play: play };
})();
