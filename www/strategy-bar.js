/* strategy-bar.js
   Strategy page, short landscape only.  Builds ONE single-row strip along the bottom and moves
   the game's own `.map-actions` (登场 / 保存 / 情报 / 军演 / 记录 / 继续出征 / 策略结束) into it.
   Only the parent changes: ids, listeners and the hidden state are untouched, and the element
   is put back exactly where it was when the viewport is no longer a short landscape.

   Diagnostics are written to <html data-nz-sbar="...">. */
(function () {
  'use strict';
  var MQ = '(orientation: landscape) and (max-height: 560px)';
  var bar = null, actionsBox = null;
  var actions = null, actionsHome = null, actionsNext = null;
  var active = false, pending = 0;

  function mq() {
    try { return !!(window.matchMedia && window.matchMedia(MQ).matches); } catch (e) { return false; }
  }
  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }

  function build() {
    var host = document.querySelector('.strategy-game .strategy-board');
    if (!host || bar) return;
    actions = document.querySelector('.strategy-game .command-dock .map-actions');
    if (actions) { actionsHome = actions.parentNode; actionsNext = actions.nextSibling; }
    bar = el('div', 'nz-strategy-bar');
    actionsBox = el('div', 'nz-bar-actions');
    bar.appendChild(actionsBox);
    if (actions) actionsBox.appendChild(actions);
    host.appendChild(bar);
    active = true;
  }

  function teardown() {
    if (!bar) return;
    try {
      if (actions && actionsHome) actionsHome.insertBefore(actions, actionsNext || null);
    } catch (e) {}
    if (bar.parentNode) bar.parentNode.removeChild(bar);
    bar = actionsBox = null;
    active = false;
  }

  function report() {
    var out = {
      active: active,
      landscape: mq(),
      bar: !!bar,
      actions: !!(actionsBox && actionsBox.querySelector('.map-actions')),
      buttons: actionsBox ? Array.prototype.slice.call(actionsBox.querySelectorAll('button'))
        .map(function (b) { return b.hidden ? '' : b.textContent.trim(); }).filter(Boolean) : []
    };
    try { document.documentElement.setAttribute('data-nz-sbar', JSON.stringify(out)); } catch (e) {}
  }

  function run() {
    if (mq()) { if (!active) build(); } else if (active) { teardown(); }
    report();
  }
  function schedule() {
    if (pending) cancelAnimationFrame(pending);
    pending = requestAnimationFrame(function () { pending = 0; run(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
  window.addEventListener('load', run);
  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', schedule);
  [120, 400, 1000, 2200].forEach(function (ms) { setTimeout(run, ms); });
})();
