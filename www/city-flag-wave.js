/* city-flag-wave.js -- makes the banner on every city marker flutter.
 *
 * The city marker art (han-city-v1.webp) is painted once into a small canvas
 * and the game draws a static banner on top of it.  To make the banner move
 * we repaint ONLY the banner box of that canvas on every frame with a wavy
 * cloth whose phase drifts over time, restoring the sliver of city art that
 * the cloth overlaps.
 *
 * Hook:  window.__nzCityFlagWave.register(canvas, {color, own, surname, art})
 * One shared rAF loop drives every registered canvas (throttled + offscreen
 * culling so it stays cheap on phones).
 *
 * MOD: flag enlarged 1.9x (anchor 88,20 -> translate(80,28) scale(1.9)), the
 * matching static transform lives in strategy-app.js Rl().  For canvases that
 * pass an `art` image we snapshot the fully painted canvas at register time
 * and blit it back each frame before drawing the animated flag.  This keeps
 * the enlarged pole/ball/city pixel-exact with no ghost trails.
 */
(function () {
  'use strict';

  // --- geometry: the game's logical canvas is 104 x 80, painted at 3x ------
  var SCALE = 3;
  var CLOTH_X0 = 84, CLOTH_X1 = 100;      // pole side -> free edge
  var CLOTH_TOP = 10, CLOTH_BOT = 24;
  // repaint box for the enlarged flag. Logical coords.
  // Enlarged cloth spans x 72.4..102.8, y 9..35.6 (+wave ~5) => x69..104 y4..42.
  var BOX = { x0: 69, x1: 104, y0: 2, y1: 43 };
  // original box, used only for canvases without art (minimap), untouched.
  var BOX_SMALL = { x0: 83.8, x1: 101, y0: 6, y1: 28 };

  // flag enlargement transform (must match strategy-app.js static draw):
  //   translate(80,28) scale(1.9) translate(-88,-20)
  var FLAG_K = 1.9, FLAG_TX = 80, FLAG_TY = 28, FLAG_AX = 88, FLAG_AY = 20;

  var items = [];
  var running = false;
  var lastT = 0;
  var STEP = 1000 / 30;                    // 30 fps is plenty for cloth

  // Wavy flag outline.  u = 0 at the pole, 1 at the free edge.
  function clothPoints(t, amp) {
    var N = 10, top = [], bot = [];
    for (var i = 0; i <= N; i++) {
      var u = i / N;
      var w1 = Math.sin(t * 3.1 - u * 4.2) * amp * u;
      var w2 = Math.sin(t * 2.3 - u * 3.1 + 1.7) * amp * u;
      var x = CLOTH_X0 + (CLOTH_X1 - CLOTH_X0) * u;
      top.push([x, CLOTH_TOP + w1]);
      bot.push([x, CLOTH_BOT + w2]);
    }
    return { top: top, bot: bot };
  }

  function drawBanner(ctx, it, t) {
    var pts = clothPoints(t, 2.7 + (it.own ? 0.5 : 0));
    var a, b;

    // --- cloth ------------------------------------------------------------
    ctx.beginPath();
    ctx.moveTo(pts.top[0][0], pts.top[0][1]);
    for (a = 1; a < pts.top.length; a++) ctx.lineTo(pts.top[a][0], pts.top[a][1]);
    for (b = pts.bot.length - 1; b >= 0; b--) ctx.lineTo(pts.bot[b][0], pts.bot[b][1]);
    ctx.closePath();
    ctx.fillStyle = it.color;
    ctx.fill();
    ctx.strokeStyle = it.own ? '#f3dfa1' : '#e5dfc2';
    ctx.lineWidth = it.own ? 1.2 : 0.7;
    ctx.stroke();

    // --- a soft fold along the wave, so the cloth reads as fabric ----------
    ctx.save();
    ctx.clip();
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    for (a = 0; a < pts.top.length; a++) {
      var mx = pts.top[a][0], my = (pts.top[a][1] + pts.bot[a][1]) / 2;
      if (a === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
    }
    for (b = pts.top.length - 1; b >= 0; b--) {
      var nx = pts.top[b][0], ny = pts.top[b][1] + (pts.bot[b][1] - pts.top[b][1]) / 2 + 2.4;
      ctx.lineTo(nx, ny);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // --- the ruler's surname, in black -------------------------------------
    if (it.surname) {
      var idx = Math.floor(pts.top.length / 2);
      var cx = pts.top[idx][0];
      var cy = (pts.top[idx][1] + pts.bot[idx][1]) / 2;
      ctx.save();
      ctx.font = 'bold 11px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255,253,244,.95)';
      ctx.lineWidth = 2.4;
      ctx.strokeText(it.surname, cx, cy);
      ctx.fillStyle = '#14100c';
      ctx.fillText(it.surname, cx, cy);
      ctx.restore();
    } else {
      ctx.strokeStyle = '#fff6d9c0';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(87, 13); ctx.lineTo(87, 21);
      ctx.moveTo(86, 16); ctx.lineTo(91, 16);
      ctx.stroke();
    }
  }

  // Snapshot the fully painted canvas (city + static enlarged flag) so each
  // frame can restore the exact static pixels before drawing the wavy cloth.
  function makeStaticBackup(canvas) {
    try {
      var oc = document.createElement('canvas');
      oc.width = canvas.width;
      oc.height = canvas.height;
      oc.getContext('2d').drawImage(canvas, 0, 0);
      return oc;
    } catch (e) { return null; }
  }

  function repaint(it, t) {
    var ctx = it.ctx;
    var box = it.staticBackup ? BOX : BOX_SMALL;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    var dx = box.x0 * SCALE, dy = box.y0 * SCALE;
    var dw = (box.x1 - box.x0) * SCALE, dh = (box.y1 - box.y0) * SCALE;
    ctx.clearRect(dx, dy, dw, dh);
    if (it.staticBackup) {
      // restore the exact static pixels (city + pole + ball) underneath flag
      try {
        ctx.drawImage(it.staticBackup, dx, dy, dw, dh, dx, dy, dw, dh);
      } catch (e) {}
    } else if (it.art && box.y1 > 24) {
      // fallback for legacy path without a backup
      var sy = 24, sh = box.y1 - 24;
      try {
        ctx.drawImage(it.art, box.x0, sy, box.x1 - box.x0, sh,
          dx, sy * SCALE, dw, sh * SCALE);
      } catch (e) {}
    }
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    // apply the SAME flag transform as the static draw in strategy-app.js
    if (it.staticBackup) {
      ctx.translate(FLAG_TX, FLAG_TY);
      ctx.scale(FLAG_K, FLAG_K);
      ctx.translate(-FLAG_AX, -FLAG_AY);
    }
    drawBanner(ctx, it, t);
    ctx.restore();
  }

  function visible(it) {
    try {
      var r = it.canvas.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      var vh = window.innerHeight || 800, vw = window.innerWidth || 1200;
      return r.bottom > -60 && r.top < vh + 60 && r.right > -60 && r.left < vw + 60;
    } catch (e) { return true; }
  }

  function loop(ts) {
    if (!items.length) { running = false; return; }
    if (ts - lastT < STEP) { requestAnimationFrame(loop); return; }
    lastT = ts;
    var t = ts / 1000;
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      if (!it.canvas || !it.canvas.isConnected) { items.splice(i, 1); continue; }
      if (!visible(it)) continue;
      try { repaint(it, t); } catch (e) { items.splice(i, 1); }
    }
    if (items.length) requestAnimationFrame(loop);
    else running = false;
  }

  function ensureLoop() {
    if (!running) { running = true; lastT = 0; requestAnimationFrame(loop); }
  }

  function register(canvas, opts) {
    opts = opts || {};
    var it = {
      canvas: canvas,
      ctx: canvas.getContext('2d'),
      color: opts.color || '#8fc7c5',
      own: !!opts.own,
      surname: opts.surname || '',
      art: opts.art || null,
      staticBackup: opts.art ? makeStaticBackup(canvas) : null
    };
    items = items.filter(function (x) { return x.canvas !== canvas; });
    items.push(it);
    ensureLoop();
    return it;
  }

  function unregister(canvas) {
    items = items.filter(function (x) { return x.canvas !== canvas; });
  }

  window.__nzCityFlagWave = {
    register: register,
    unregister: unregister,
    count: function () { return items.length; }
  };
})();
