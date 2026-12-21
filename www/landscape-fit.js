/* landscape-fit.js
   Short landscape: the strategy atlas (a fixed 1830x1260 design canvas) is scaled down with CSS
   `zoom` on its scroll container and left draggable, instead of being stretched to the screen.

   The zoom goes on `.atlas-scroll` (not on `.atlas`) on purpose: the game's own pan / centre
   maths works in the atlas' CSS pixels (`clientWidth`, `scrollLeft`, `scrollTo(Fs(...))`), and
   zooming the container keeps all of that in one coordinate space.

   Diagnostics are written to <html data-nz-fit="...">. */
(function () {
  'use strict';
  var DESIGN_W = 1830, DESIGN_H = 1260;
  var STEP_X = 150, STEP_Y = 140;         // design px between neighbouring cities
  var BAR_H = 30;                          // bottom button row
  var MQ = '(orientation: landscape)';
  var VARS = ['--nz-s', '--nz-uh', '--nz-city'];
  var root = document.documentElement;

  function mq() {
    try { return !!(window.matchMedia && window.matchMedia(MQ).matches); } catch (e) { return false; }
  }
  function rect(el) {
    if (!el) return null;
    var r = el.getBoundingClientRect();
    return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
  }
  function cell() {
    return document.querySelector('.strategy-board > .atlas-scroll');
  }


  // ---- zoom capability probe ------------------------------------------------
  // CSS `zoom` is non-standard: several WebView builds accept the property but
  // do not render it.  Detect that by measuring a 100px probe at zoom 0.5.
  var _nzZoomOK = null;
  function zoomWorks() {
    if (_nzZoomOK !== null) return _nzZoomOK;
    try {
      var d = document.createElement('div');
      d.style.cssText = 'position:absolute;left:-9999px;top:0;width:100px;height:10px;zoom:0.5';
      (document.body || document.documentElement).appendChild(d);
      var w = d.getBoundingClientRect().width;
      if (d.parentNode) d.parentNode.removeChild(d);
      _nzZoomOK = Math.abs(w - 50) < 2;   // 100 * 0.5 => 50 if zoom is honoured
    } catch (e) { _nzZoomOK = false; }
    return _nzZoomOK;
  }
  function applyScale(el, s) {
    if (zoomWorks()) {
      el.style.zoom = String(s);
      el.style.transform = '';
      el.style.transformOrigin = '';
    } else {
      el.style.zoom = '';
      el.style.transformOrigin = '0 0';
      el.style.transform = 'scale(' + s + ')';
    }
  }
  function clearScale(el) {
    el.style.zoom = '';
    el.style.transform = '';
    el.style.transformOrigin = '';
  }
  function clearVars() {
    VARS.forEach(function (v) { root.style.removeProperty(v); });
  }
  function clearScroll(el) {
    if (!el) return;
    clearScale(el);
    el.style.width = '';
    el.style.height = '';
  }

  /* Player zoom.  `userScale` is the ABSOLUTE scale of the design canvas
   * (1.0 = one design pixel per screen pixel).  null means "follow the
   * automatic fit".  map-pinch-zoom.js drives it. */
  var userScale = null;
  var lastFit = 1;

  function fitStrategy() {
    var scroll = cell();
    if (!scroll || !document.getElementById('atlas')) return null;
    if (!mq()) { clearScroll(scroll); clearVars(); userScale = null; return null; }
    var board = scroll.parentNode;
    var availW = board.clientWidth, availH = board.clientHeight;
    if (!(availW > 0 && availH > 0)) return null;
    // fill the width, never upscale past the design size, and never get unreadably small
    var auto = Math.min(1, Math.max(0.35, availW / DESIGN_W));
    lastFit = auto;
    // the player may pinch away from the automatic fit (see map-pinch-zoom.js)
    var s = (userScale == null) ? auto : Math.max(0.3, Math.min(1, userScale));
    s = Math.round(s * 1000) / 1000;
    applyScale(scroll, s);
    scroll.style.width = (availW / s) + 'px';
    scroll.style.height = (availH / s) + 'px';
    var city = Math.max(34, Math.min(78, Math.floor(Math.min(STEP_X * s * 0.8, STEP_Y * s * 1.2))));
    root.style.setProperty('--nz-s', String(s));
    root.style.setProperty('--nz-uh', String(Math.round(1000 / s) / 1000));
    root.style.setProperty('--nz-city', city + 'px');
    return { s: s, auto: Math.round(auto * 1000) / 1000,
             user: userScale,
             city: city, map: [Math.round(DESIGN_W * s), Math.round(DESIGN_H * s)] };
  }


  /* Called by map-pinch-zoom.js.  `scale` is the absolute scale of the design
   * canvas (1.0 = 1:1 pixels); null resets to the automatic fit. */
  function setUserScale(scale) {
    userScale = (scale == null) ? null : Math.max(0.3, Math.min(1, scale));
    var fit = null;
    try { fit = fitStrategy(); } catch (e) {}
    report(fit);
    return userScale;
  }
  /* Kept for compatibility: a multiplier on top of the automatic fit. */
  function setUserZoom(mult) {
    var m = Math.max(0.45, Math.min(1, mult));
    userScale = Math.max(0.3, Math.min(1, lastFit * m));
    var fit = null;
    try { fit = fitStrategy(); } catch (e) {}
    report(fit);
    return userScale;
  }

  function report(fit) {
    var scroll = cell();
    var out = {
      landscape: mq(),
      viewport: [window.innerWidth, window.innerHeight],
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth + 1 ||
                    document.documentElement.scrollHeight > window.innerHeight + 1,
      fit: fit,
      strategy: scroll ? {
        zoom: scroll.style.zoom || '',
        cell: [scroll.clientWidth, scroll.clientHeight],
        scrollable: [scroll.scrollWidth, scroll.scrollHeight],
        offset: [scroll.scrollLeft, scroll.scrollTop]
      } : null
    };
    try { root.setAttribute('data-nz-fit', JSON.stringify(out)); } catch (e) {}
  }

  function run() {
    var fit = null;
    try { fit = fitStrategy(); } catch (e) {}
    report(fit);
  }

  var pending = 0;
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
  try {
    var sc = cell();
    if (sc && window.ResizeObserver) new ResizeObserver(schedule).observe(sc.parentNode);
  } catch (e) {}

  window.__nzLandscapeFit = {
    setUserScale: setUserScale,
    setUserZoom: setUserZoom,
    getUserScale: function () { return userScale; },
    fitScale: function () { return lastFit; },
    fit: function () { var f = null; try { f = fitStrategy(); } catch (e) {} report(f); return f; }
  };
})();