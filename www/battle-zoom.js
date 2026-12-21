/* battle-zoom.js -- pinch / wheel / button zoom for the battle map.
 *
 * The battle board is a fixed pixel box (`#map`, sized by the game as
 * columns x 56px) inside a scrollable `.map-scroll`.  This module scales
 * that box so the player can zoom in to read unit names and skill numbers
 * or zoom out to see the whole battlefield.
 *
 * How it works
 * ------------
 * The map box is resized (width/height/min-width/min-height) instead of
 * being CSS-scaled.  That keeps everything inside it - the terrain canvas
 * (width:100%), the grid (1fr columns) and the unit sprites - laid out in
 * real pixels, so
 *   - `.map-scroll` automatically grows its scroll area,
 *   - `getBoundingClientRect()` on a tile still returns true screen pixels
 *     (battle-fx.js uses that for skill effect coordinates),
 *   - the game's own scroll-to-unit maths keeps working.
 *
 * Gestures: two-finger pinch (raw pointer events, because tap-assist.js
 * owns the pointer stream and sets `touch-action: none`), ctrl/cmd + wheel
 * on a desktop, and three buttons in the map toolbar.
 */
(function () {
  'use strict';

  var MIN_Z = 0.3;      // smallest zoom factor (0.3 shows a whole 32x32 battlefield)
  var MAX_Z = 3;        // largest zoom factor
  var STEP = 1.25;      // button / wheel step
  var DEAD_ZONE = 8;    // px of finger movement before a pinch is trusted

  var scroller = null;  // .map-scroll
  var board = null;     // #map
  var zoom = 1;
  var baseW = 0, baseH = 0;
  var userZoomed = false;   // 用户手动缩放后就不再自动适配屏幕
  var pointers = {};
  var pinch = null;
  var raf = 0;

  function findScroller() {
    return document.querySelector('.battle-game .map-scroll') ||
           document.querySelector('.map-scroll');
  }
  function findBoard() {
    return document.getElementById('map');
  }

  /* The game's natural board size, remembered once. */
  function rememberBase() {
    if (!board) return false;
    var w = board.offsetWidth, h = board.offsetHeight;
    if (!w || !h) return false;
    baseW = w; baseH = h;
    return true;
  }

  /* If something else (the game re-laying out the board) reset our inline
     size, take the new size as the new 1:1 baseline. */
  function syncBase() {
    if (!board || !baseW) return;
    var expectW = Math.round(baseW * zoom);
    if (Math.abs(board.offsetWidth - expectW) > 2) {
      var z = zoom;
      zoom = 1;
      rememberBase();
      if (z !== 1) apply(1);
    }
  }

  function apply(z) {
    // 三国战纪模式：地图固定自适应满屏，禁用一切缩放（按钮/捏合/滚轮/自动适配）
    try { if (document.documentElement.classList.contains('sanguo-mode')) return; } catch (e) {}
    if (!board) return;
    if (z < MIN_Z) z = MIN_Z;
    if (z > MAX_Z) z = MAX_Z;
    zoom = z;
    var w = Math.round(baseW * z), h = Math.round(baseH * z);
    board.style.width = w + 'px';
    board.style.height = h + 'px';
    board.style.minWidth = w + 'px';
    board.style.minHeight = h + 'px';
    board.setAttribute('data-nz-zoom', z.toFixed(3));
    report();
  }

  function setZoom(z) {
    syncBase();
    if (!baseW && !rememberBase()) return;
    apply(z);
  }

  /* Shrink the board just enough that the whole battlefield fits on screen.
     Used once, the first time the module attaches: a 20x12 board is 1120px
     wide, wider than a phone in landscape, so the default view would only
     show half of it. */
  function fitToScreen() {
    if (!scroller || !board) return;
    if (!baseW && !rememberBase()) return;
    var availW = scroller.clientWidth, availH = scroller.clientHeight;
    if (!availW || !availH) return;
    var z = Math.min(availW / baseW, availH / baseH);
    if (z >= 0.995) return;          // already fits
    if (z < MIN_Z) z = MIN_Z;
    apply(z);
  }

  function zoomIn()  { userZoomed = true; setZoom(zoom * STEP); }
  function zoomOut() { userZoomed = true; setZoom(zoom / STEP); }
  function zoomReset() {
    userZoomed = false;
    syncBase();
    if (!baseW && !rememberBase()) return;
    apply(1);
  }

  /* ------------------------------------------------------------ gestures */

  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function twoPointers() {
    var ids = Object.keys(pointers);
    if (ids.length < 2) return null;
    return [pointers[ids[0]], pointers[ids[1]]];
  }

  function onDown(e) {
    if (e.pointerType === 'mouse') return;
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (Object.keys(pointers).length === 2) {
      var p = twoPointers();
      if (!p) return;
      syncBase();
      pinch = { d0: Math.max(12, dist(p[0], p[1])), z0: zoom };
      if (window.__nzTapAssist && window.__nzTapAssist.suspend) window.__nzTapAssist.suspend(true);
    }
  }

  function onMove(e) {
    if (!pointers[e.pointerId]) return;
    pointers[e.pointerId].x = e.clientX;
    pointers[e.pointerId].y = e.clientY;
    if (!pinch) return;
    var p = twoPointers();
    if (!p) return;
    var d = dist(p[0], p[1]);
    if (Math.abs(d - pinch.d0) < DEAD_ZONE) return;
    var ratio = d / pinch.d0;
    if (e.cancelable) e.preventDefault();
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      apply(pinch.z0 * ratio);
    });
  }

  function release(e) {
    delete pointers[e.pointerId];
    if (Object.keys(pointers).length < 2) pinch = null;
    if (Object.keys(pointers).length === 0 && window.__nzTapAssist && window.__nzTapAssist.suspend) {
      window.__nzTapAssist.suspend(false);
    }
  }

  function onWheel(e) {
    if (!e.ctrlKey && !e.metaKey) return;   // plain wheel keeps scrolling
    e.preventDefault();
    var target = zoom * (e.deltaY < 0 ? STEP : 1 / STEP);
    setZoom(target);
  }

  /* -------------------------------------------------------------- toolbar */

  function addButtons() {
    if (!scroller) return;
    var tools = document.querySelector('.battle-game .map-tools') ||
                document.querySelector('.map-tools');
    if (!tools) return;
    if (document.getElementById('nzZoomIn')) return;
    var mk = function (id, label, title, fn) {
      var b = document.createElement('button');
      b.id = id; b.type = 'button'; b.textContent = label;
      b.setAttribute('aria-label', title);
      b.addEventListener('click', fn);
      tools.appendChild(b);
      return b;
    };
    mk('nzZoomIn', '＋', '放大战场', zoomIn);
    mk('nzZoomOut', '－', '缩小战场', zoomOut);
    mk('nzZoomReset', '复位', '重置战场缩放', zoomReset);
  }

  function report() {
    var out = { active: !!board, zoom: zoom, min: MIN_Z, max: MAX_Z,
                base: [baseW, baseH] };
    try { document.documentElement.setAttribute('data-nz-bzoom', JSON.stringify(out)); } catch (e) {}
  }

  function attach() {
    scroller = findScroller();
    board = findBoard();
    if (!scroller || !board) return false;
    if (board.__nzBattleZoom) { addButtons(); return true; }
    board.__nzBattleZoom = true;
    if (!baseW) rememberBase();
    scroller.addEventListener('pointerdown', onDown, true);
    scroller.addEventListener('pointermove', onMove, true);
    scroller.addEventListener('pointerup', release, true);
    scroller.addEventListener('pointercancel', release, true);
    scroller.addEventListener('wheel', onWheel, { capture: true, passive: false });
    addButtons();
    report();
    return true;
  }

  function run() { try { attach(); } catch (e) {} }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  window.addEventListener('load', run);
  [80, 300, 900, 2000].forEach(function (ms) { setTimeout(run, ms); });

  /* The game re-lays out the board whenever the battle changes; re-apply the
     zoom afterwards so it is not silently dropped. */
  try {
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () {
        if (!board) return;
        if (!baseW) { rememberBase(); return; }
        if (Math.abs(board.offsetWidth - Math.round(baseW * zoom)) > 2) {
          zoom = 1;
          rememberBase();
          if (userZoomed) apply(zoom);
          else fitToScreen();
        }
      });
      mo.observe(document.body, { childList: true, subtree: true, attributes: true,
                                  attributeFilter: ['style'] });
    }
  } catch (e) {}

  window.__nzBattleZoom = {
    zoomIn: zoomIn,
    zoomOut: zoomOut,
    reset: zoomReset,
    fit: fitToScreen,
    state: function () {
      return { zoom: zoom, base: [baseW, baseH], userZoomed: userZoomed,
               scroller: scroller ? [scroller.clientWidth, scroller.clientHeight] : null,
               board: board ? [board.offsetWidth, board.offsetHeight] : null };
    },
    min: MIN_Z,
    max: MAX_Z
  };
})();
