/* map-pinch-zoom.js -- two-finger pinch zoom for the strategy atlas.
 *
 * The atlas is a fixed 1830x1260 design canvas.  `landscape-fit.js` scales it
 * down with CSS `zoom` on the `.atlas-scroll` container so the whole map fits
 * the screen width (the automatic fit).
 *
 * This module lets the player pinch:
 *     two fingers apart     -> zoom IN   (up to 1:1 design pixels)
 *     two fingers together -> zoom OUT  (down to a wide overview)
 *
 * The zoom is expressed as an ABSOLUTE scale factor of the design canvas
 * (1.0 = one design pixel per screen pixel, i.e. the sharpest the art ever
 * gets).  The automatic fit is just the starting point inside that range:
 *
 *     fit scale  = availW / 1830        (e.g. 0.46 on a 844px-wide phone)
 *     user scale = clamp(fit * mult, MIN, MAX)
 *
 * Because the container's CSS size is `availW / s`, the game keeps working in
 * design pixels no matter how far the player zooms: `clientWidth` grows with
 * the zoom, and the game's own centring maths uses those design pixels.
 *
 * The gesture is detected here from raw pointer events, because
 * `tap-assist.js` puts the container on `touch-action: none` and owns every
 * pointer event (the browser's native pinch never fires).  While a pinch is
 * running, tap-assist's pan/tap handling is suspended.
 */
(function () {
  'use strict';

  var MQ = '(orientation: landscape)';
  var MIN_SCALE = 0.45;   // smallest allowed scale of the design canvas
  var MAX_SCALE = 1.0;    // 1:1 design pixels - the sharpest the art gets
  var DEAD_ZONE = 8;      // px of finger movement before the pinch is trusted

  var host = null;
  var pointers = {};      // pointerId -> {x, y}
  var pinch = null;       // {d0, mult0}
  var raf = 0;

  function mq() {
    try { return !!(window.matchMedia && window.matchMedia(MQ).matches); } catch (e) { return false; }
  }
  function findHost() {
    return document.querySelector('.strategy-board > .atlas-scroll');
  }
  function fitApi() {
    return window.__nzLandscapeFit || null;
  }

  /* Current absolute scale of the design canvas (1.0 = 1:1 pixels). */
  function currentScale() {
    if (!host) return 1;
    var z = parseFloat(host.style.zoom);
    if (!isNaN(z) && z > 0) return z;
    var m = /scale\(([\d.]+)\)/.exec(host.style.transform || '');
    return m ? parseFloat(m[1]) : 1;
  }

  /* Ask landscape-fit.js to re-apply the scale. */
  function apply(mult) {
    var api = fitApi();
    if (api && api.setUserZoom) api.setUserZoom(mult);
  }

  /* Set an absolute scale (1.0 = 1:1 design pixels). */
  function applyScale(scale) {
    var api = fitApi();
    if (api && api.setUserScale) api.setUserScale(scale);
  }

  /* Keep the point between the fingers pinned to the same map spot.
   *
   * The container is scaled with CSS zoom (or a transform fallback), and its
   * CSS size is `availW / s`, so BOTH the rect and the scroll offsets live in
   * different spaces:
   *   - getBoundingClientRect() gives SCREEN pixels
   *   - scrollLeft / scrollTop give DESIGN pixels (the container's own box)
   * A screen point (sx, sy) sits on the design coordinate
   *     design = (screen - rect.left) / scale + scroll
   * and we want that design coordinate to stay under the finger after the
   * scale changed, so with the new scale:
   *     scrollNew = design - (screen - rectNew.left) / newScale
   */
  function anchor(cx, cy, oldScale, newScale, oldScrollX, oldScrollY) {
    if (!host) return;
    var rect0 = host.getBoundingClientRect();
    var designX = (cx - rect0.left) / (oldScale || 1) + oldScrollX;
    var designY = (cy - rect0.top) / (oldScale || 1) + oldScrollY;
    var rect1 = host.getBoundingClientRect();
    host.scrollLeft = designX - (cx - rect1.left) / (newScale || 1);
    host.scrollTop = designY - (cy - rect1.top) / (newScale || 1);
  }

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
      pinch = { d0: Math.max(12, dist(p[0], p[1])), scale0: currentScale() };
      // tell tap-assist to stand down for the rest of this gesture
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
    var c = mid(p[0], p[1]);
    if (Math.abs(d - pinch.d0) < DEAD_ZONE) return;
    var ratio = d / pinch.d0;
    if (e.cancelable) e.preventDefault();
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var oldS = currentScale();
      var oldScrollX = host ? host.scrollLeft : 0;
      var oldScrollY = host ? host.scrollTop : 0;
      // the scale is ABSOLUTE (1.0 = one design pixel per screen pixel);
      // it grows with the finger distance and is clamped to the allowed band
      var target = pinch.scale0 * ratio;
      if (target < MIN_SCALE) target = MIN_SCALE;
      if (target > MAX_SCALE) target = MAX_SCALE;
      var api = fitApi();
      if (!api || !api.setUserScale) return;
      api.setUserScale(target);
      var newS = currentScale();
      if (Math.abs(newS - oldS) > 0.0001) anchor(c.x, c.y, oldS, newS, oldScrollX, oldScrollY);
    });
  }

  function release(e) {
    delete pointers[e.pointerId];
    if (Object.keys(pointers).length < 2) pinch = null;
    if (Object.keys(pointers).length === 0 && window.__nzTapAssist && window.__nzTapAssist.suspend) {
      window.__nzTapAssist.suspend(false);
    }
  }
  function onCancel(e) { release(e); }

  function onWheel(e) {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    var oldS = currentScale();
    var oldScrollX = host ? host.scrollLeft : 0;
    var oldScrollY = host ? host.scrollTop : 0;
    var factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    var target = oldS * factor;
    if (target < MIN_SCALE) target = MIN_SCALE;
    if (target > MAX_SCALE) target = MAX_SCALE;
    applyScale(target);
    var newS = currentScale();
    if (Math.abs(newS - oldS) > 0.0001) anchor(e.clientX, e.clientY, oldS, newS, oldScrollX, oldScrollY);
  }

  function attach() {
    host = findHost();
    if (!host) return false;
    if (host.__nzPinchZoom) return true;
    host.__nzPinchZoom = true;
    host.addEventListener('pointerdown', onDown, true);
    host.addEventListener('pointermove', onMove, true);
    host.addEventListener('pointerup', release, true);
    host.addEventListener('pointercancel', onCancel, true);
    host.addEventListener('wheel', onWheel, { capture: true, passive: false });
    return true;
  }

  function report() {
    var out = {
      active: !!host && !!host.__nzPinchZoom,
      landscape: mq(),
      scale: currentScale(),
      min: MIN_SCALE,
      max: MAX_SCALE
    };
    try { document.documentElement.setAttribute('data-nz-pinch', JSON.stringify(out)); } catch (e) {}
  }

  function run() {
    try { attach(); } catch (e) {}
    report();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  window.addEventListener('load', run);
  [120, 400, 1000, 2200].forEach(function (ms) { setTimeout(run, ms); });
  try {
    var sc = findHost();
    if (sc && window.ResizeObserver) new ResizeObserver(run).observe(sc.parentNode);
  } catch (e) {}

  window.__nzMapPinchZoom = {
    state: function () { return { scale: currentScale(), pinching: !!pinch }; },
    zoomIn: function () {
      var api = fitApi(); if (!api || !api.setUserScale) return;
      var s = Math.min(MAX_SCALE, currentScale() * 1.15);
      api.setUserScale(s);
    },
    zoomOut: function () {
      var api = fitApi(); if (!api || !api.setUserScale) return;
      var s = Math.max(MIN_SCALE, currentScale() / 1.15);
      api.setUserScale(s);
    },
    reset: function () {
      var api = fitApi();
      if (api && api.setUserZoom) api.setUserZoom(1);
    },
    min: MIN_SCALE,
    max: MAX_SCALE
  };
})();
