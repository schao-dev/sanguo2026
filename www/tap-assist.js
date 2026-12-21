/* tap-assist.js
   Short landscape only (see landscape-fit.css): the strategy atlas and the battle map are
   genuinely scrollable boxes that the game scrolls itself.  This file owns the touch gesture
   on them, because leaving it to the browser makes a normal tap unreliable:

     * the game's drag helper (`Fc` in strategy-app.js / `Cn` in app.js) flags anything over 6px
       of travel as a drag, calls `setPointerCapture` on the container and then swallows the
       next click -- so from that moment the city / tile that was actually pressed can no
       longer be found through `event.target`;
     * worse, once the container may be panned by the browser, a finger that jitters past the
       platform touch slop makes the browser take the gesture over and fire `pointercancel`
       instead of `pointerup`, so nothing is left to recover the tap from.

   A real finger easily jitters 6-15px, so a plain tap on one of my own cities did nothing at
   all.  So the containers are put on `touch-action: none` (the browser must not take the
   gesture away) and this file does both halves itself:

     * PAN  -- pointermove scrolls the container, with a short inertia tail on release;
     * TAP  -- the element under the finger is resolved at POINTERDOWN with
       `document.elementFromPoint()` (immune to pointer capture, and it ignores the
       `pointer-events: none` overlays).  If the gesture travelled less than TAP_SLOP and
       lasted less than TAP_MS, exactly one synthetic (untrusted) click is replayed on it, and
       the native click the browser may still deliver for the same gesture is dropped in the
       window capture phase -- matched by element OR by position -- so the game's handler runs
       exactly once (running it twice would toggle the city menu straight back shut).

   Mouse / pen are left alone (the game's own helper pans for them and a real click is always
   delivered), and nothing happens outside short landscape, where the map is not scrollable. */
(function () {
  'use strict';
  var TAP_SLOP = 22;      // px of finger travel still considered a tap
  var TAP_MS = 700;       // longest press still considered a tap
  var DEDUPE_MS = 900;    // window in which a native click belongs to the same gesture
  var DEDUPE_PX = 40;     // ...and how close it has to be to count as the same gesture
  var FRICTION = 0.95;    // inertia decay per 16ms
  var SEL = '.city-node, .tile';
  var MQ = '(orientation: landscape)';
  var down = null, guard = null, inertia = null;
  /* Set while a two-finger pinch is in progress (map-pinch-zoom.js). */
  var suspended = false;
  function suspend(on) { suspended = !!on; if (suspended) { down = null; stopInertia(); } }

  function mq() {
    try { return !!(window.matchMedia && window.matchMedia(MQ).matches); } catch (e) { return false; }
  }
  function pick(t) {
    try { return t && t.closest ? t.closest(SEL) : null; } catch (e) { return null; }
  }
  /* elementFromPoint is the only reliable way to know what is under the finger once the drag
     helper has captured the pointer; it also ignores the `pointer-events: none` overlays
     (command dock / info bar).  Falls back to event.target where there is no layout (jsdom). */
  function hit(x, y, fallback) {
    var el = null;
    try { el = document.elementFromPoint(x, y); } catch (e) { el = null; }
    return pick(el) || pick(fallback);
  }
  function host() {
    return document.querySelector('.atlas-scroll') || document.querySelector('.map-scroll');
  }

  /* ---------- inertia ---------- */
  function stopInertia() {
    if (inertia) { try { cancelAnimationFrame(inertia); } catch (e) {} inertia = null; }
  }
  function startInertia(d) {
    var sc = host();
    if (!sc) return;
    if (Date.now() - d.lt > 90) return;                     // the finger rested before release
    var vx = -d.vx, vy = -d.vy;                             // scroll velocity, px per ms
    if (Math.abs(vx) < 0.05 && Math.abs(vy) < 0.05) return;
    var last = null;
    var step = function (now) {
      var dt = last === null ? 16 : Math.min(64, now - last);
      last = now;
      sc.scrollLeft += vx * dt;
      sc.scrollTop += vy * dt;
      var f = Math.pow(FRICTION, dt / 16);
      vx *= f; vy *= f;
      if (Math.abs(vx) < 0.02 && Math.abs(vy) < 0.02) { inertia = null; return; }
      inertia = requestAnimationFrame(step);
    };
    inertia = requestAnimationFrame(step);
  }

  /* ---------- gesture ---------- */
  function onDown(e) {
    guard = null;
    stopInertia();
    if (e.pointerType === 'mouse') { down = null; return; }
    if (suspended) { down = null; return; }
    var sc = host();
    down = {
      id: e.pointerId,
      type: e.pointerType,
      x: e.clientX,
      y: e.clientY,
      t: Date.now(),
      node: hit(e.clientX, e.clientY, e.target),
      left: sc ? sc.scrollLeft : 0,
      top: sc ? sc.scrollTop : 0,
      moved: false,
      vx: 0, vy: 0,
      lx: e.clientX, ly: e.clientY, lt: Date.now()
    };
  }
  function onMove(e) {
    var d = down;
    if (!d || e.pointerId !== d.id || d.type !== 'touch') return;
    if (suspended) return;
    var sc = host();
    if (!sc) return;
    var dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.abs(dx) < 2 && Math.abs(dy) < 2) return;   // sub-pixel noise
    d.moved = true;
    sc.scrollLeft = d.left - dx;
    sc.scrollTop = d.top - dy;
    var now = Date.now(), dt = now - d.lt;
    if (dt > 0) {
      d.vx = (e.clientX - d.lx) / dt;
      d.vy = (e.clientY - d.ly) / dt;
      d.lx = e.clientX; d.ly = e.clientY; d.lt = now;
    }
    if (e.cancelable) e.preventDefault();
  }
  function finish(e) {
    var d = down;
    down = null;
    if (!d || e.pointerId !== d.id) return;
    if (suspended) return;
    if (!mq()) return;
    var travel = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    if (travel <= TAP_SLOP && Date.now() - d.t <= TAP_MS) {
      var node = d.node;
      if (!node || node.disabled || node.isConnected === false) return;
      // `pending` counts our own replayed click so the native one that may follow is told apart
      guard = { node: node, x: e.clientX, y: e.clientY, t: Date.now(), pending: 1 };
      try { node.click(); } catch (err) { guard = null; }
      return;
    }
    if (d.moved) startInertia(d);
  }
  function onCancel(e) {
    if (down && e.pointerId === down.id) down = null;
  }
  // window capture runs before every other click listener, so dropping the duplicate here also
  // stops the game's document-level click sound from firing twice
  function onClick(e) {
    if (!guard) return;
    if (guard.pending > 0) { guard.pending--; return; }   // the click we replayed ourselves
    var g = guard;
    guard = null;
    if (Date.now() - g.t > DEDUPE_MS) return;
    var same = pick(e.target) === g.node;
    if (!same && typeof e.clientX === 'number') {
      same = Math.abs(e.clientX - g.x) <= DEDUPE_PX && Math.abs(e.clientY - g.y) <= DEDUPE_PX;
    }
    if (!same) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  function attach() {
    var sc = host();
    if (!sc || sc.__nzTapAssist) return !!sc;
    sc.__nzTapAssist = true;
    sc.addEventListener('pointerdown', onDown, true);
    sc.addEventListener('pointermove', onMove, true);
    sc.addEventListener('pointerup', finish, true);
    sc.addEventListener('pointercancel', onCancel, true);
    window.addEventListener('click', onClick, true);
    return true;
  }

  function report() {
    var sc = host();
    var out = {
      active: !!sc && !!sc.__nzTapAssist,
      landscape: mq(),
      slop: TAP_SLOP,
      pan: true,
      via: 'elementFromPoint'
    };
    try { document.documentElement.setAttribute('data-nz-tap', JSON.stringify(out)); } catch (e) {}
  }
  function run() { try { attach(); } catch (e) {} report(); }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  window.addEventListener('load', run);
  [120, 400, 1000, 2200].forEach(function (ms) { setTimeout(run, ms); });

  window.__nzTapAssist = {
    slop: TAP_SLOP,
    ms: TAP_MS,
    suspend: suspend,
    state: function () { return { down: !!down, guard: !!guard, inertia: !!inertia, suspended: suspended }; }
  };
})();
