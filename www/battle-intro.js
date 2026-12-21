/* 战斗开始：开战艺术字图缩放弹入 + 撞击音效
   触发时机：首日提示关闭，且双方主将开场嘲讽都结束后 */
(function () {
  'use strict';
  var started = false;
  var readyStarted = false;
  var clashTried = false;
  var tauntDone = false;
  var tauntTimer = null;
  var tauntListeners = [];

  /* 开战动画播放完成前，锁住底部战斗按钮（2× / 自动回合 / 结束回合 / 我军 / 全图 / 军报），
     避免动画还没播完就被提前点击。动画移除时解锁；另有兜底超时防止卡死。 */
  var introLocked = false;
  function lockActions() {
    if (introLocked) return;
    introLocked = true;
    document.documentElement.classList.add('battle-intro-lock');
  }
  function unlockActions() {
    if (!introLocked) return;
    introLocked = false;
    document.documentElement.classList.remove('battle-intro-lock');
  }
  /* 捕获阶段拦截：鼠标、触摸、键盘触发的点击都挡住；
     即使 battle-bar.js 把 .map-actions 搬进 .nz-battle-bar 也仍然有效。 */
  document.addEventListener('click', function (e) {
    if (!introLocked) return;
    var t = e.target;
    if (t && t.closest && t.closest('.map-actions, .command-dock')) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  lockActions();
  setTimeout(unlockActions, 20000);

  function sfxOn() {
    try { return localStorage.getItem('sanguo-sound-effects-enabled') !== 'off'; }
    catch (e) { return true; }
  }

  function playClash() {
    if (clashTried || !sfxOn()) return;
    clashTried = true;
    try {
      var url = new URL('assets/sfx/sword-clash-v2.mp3', document.baseURI).href;
      var audio = new Audio(url);
      audio.volume = 0.78;
      var p = audio.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }

  function show() {
    if (started) return;
    started = true;
    var host = document.createElement('div');
    host.id = 'battleIntro';
    host.className = 'battle-intro';
    host.setAttribute('aria-hidden', 'true');

    var angles = [0, 45, 90, 135, 180, 225, 270, 315, 20, 200];
    var sparks = '';
    for (var i = 0; i < angles.length; i++) {
      sparks += '<i class="battle-intro__spark" style="--a:' + angles[i] + 'deg"></i>';
    }

    host.innerHTML = '<div class="battle-intro__stage">' +
      '<div class="battle-intro__burst">' + sparks + '</div>' +
      '<img class="battle-intro__art" src="' +
        new URL('assets/battle-intro-art.png', document.baseURI).href + '" alt="开战">' +
      '</div>';
    document.body.appendChild(host);

    function activate() { host.classList.add('is-active'); }
    if (window.requestAnimationFrame) requestAnimationFrame(activate);
    else setTimeout(activate, 16);

    setTimeout(playClash, 480);
    setTimeout(function () { host.classList.remove('is-active'); }, 1520);
    setTimeout(function () {
      if (host.parentNode) host.parentNode.removeChild(host);
      unlockActions();   /* 动画播完（艺术字淡出、节点移除）后才允许点击底部按钮 */
    }, 1820);
  }

  /* 观察双方主将嘲讽气泡：两条都出现并消失后才算嘲讽结束 */
  function finishTaunts() {
    if (tauntDone) return;
    tauntDone = true;
    if (tauntTimer) clearInterval(tauntTimer);
    for (var i = 0; i < tauntListeners.length; i++) tauntListeners[i]();
    tauntListeners.length = 0;
  }

  function startTauntWatcher() {
    if (tauntTimer) return;
    var start = Date.now();
    var seen = [];
    function tick() {
      var list = document.querySelectorAll('.nz-taunt');
      for (var i = 0; i < list.length; i++) {
        if (seen.indexOf(list[i]) < 0) seen.push(list[i]);
      }
      var elapsed = Date.now() - start;
      /* 正常：两条嘲讽都播完并移除 */
      if (seen.length >= 2 && list.length === 0) return finishTaunts();
      /* 兜底：没有嘲讽或只有一条时，不无限等待 */
      if (seen.length === 0 && elapsed > 3300) return finishTaunts();
      if (seen.length === 1 && list.length === 0 && elapsed > 6500) return finishTaunts();
      if (elapsed > 12000) finishTaunts();
    }
    tick();
    tauntTimer = setInterval(tick, 120);
  }

  function whenTauntsDone(cb) {
    if (tauntDone) cb();
    else tauntListeners.push(cb);
  }

  /* 第一天提示弹窗是 dialog.battle-day；等它关闭后再继续 */
  function waitDayDialog(done) {
    var start = Date.now();
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      clearInterval(timer);
      done();
    }
    var timer = setInterval(function () {
      var dlg = document.querySelector('dialog.battle-day');
      if (!dlg || !dlg.open) return finish();
      if (Date.now() - start > 8000) finish();
    }, 100);
  }

  function onBattleReady() {
    if (readyStarted) return;
    readyStarted = true;
    startTauntWatcher();
    waitDayDialog(function () {
      whenTauntsDone(function () {
        setTimeout(show, 240);
      });
    });
  }

  function hook() {
    var api = window.BattleLoading;
    if (api && typeof api.startupReady === 'function') {
      var original = api.startupReady;
      api.startupReady = function () {
        var result;
        try { result = original.apply(this, arguments); }
        finally { setTimeout(onBattleReady, 60); }
        return result;
      };
      return;
    }
    var tries = 0;
    var timer = setInterval(function () {
      var loading = document.getElementById('battleLoading');
      tries++;
      if ((loading && loading.hidden) || tries > 24) {
        clearInterval(timer);
        onBattleReady();
      }
    }, 100);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hook);
  } else {
    hook();
  }
})();
