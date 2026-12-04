/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/*
 * Aki splash cursor: soft dawn-coloured ink that blooms where the pointer
 * moves and drifts away. Canvas 2D with additive blending; the canvas gets a
 * CSS blur so the blobs melt together like liquid. No dependencies.
 *
 * Usage: const stop = AkiSplash.start(canvas, { idle: true });  stop();
 */
(function (global) {
  "use strict";
  const DAWN = [
    [255, 150, 136],
    [238, 127, 192],
    [170, 125, 230],
    [255, 190, 150],
  ];

  function start(canvas, opts = {}) {
    const ctx = canvas.getContext("2d");
    const reduce =
      global.matchMedia &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    const blobs = [];
    let w = 0,
      h = 0,
      raf = 0,
      last = null,
      hue = 0,
      idleT = 0,
      lastMove = 0;

    function resize() {
      const r = canvas.getBoundingClientRect();
      w = Math.max(1, r.width);
      h = Math.max(1, r.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function splash(x, y, vx, vy, scale = 1) {
      const speed = Math.min(Math.hypot(vx, vy), 60);
      const n = 2 + Math.round(speed / 12);
      for (let i = 0; i < n; i++) {
        const c = DAWN[(hue + i) % DAWN.length];
        blobs.push({
          x,
          y,
          vx: vx * 0.35 + (Math.random() - 0.5) * 3,
          vy: vy * 0.35 + (Math.random() - 0.5) * 3,
          r: (26 + speed * 1.6 + Math.random() * 20) * scale,
          life: 1,
          c,
        });
      }
      hue = (hue + 1) % DAWN.length;
      if (blobs.length > 260) {
        blobs.splice(0, blobs.length - 260);
      }
    }

    function onMove(e) {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left,
        y = e.clientY - r.top;
      if (last) {
        splash(x, y, x - last.x, y - last.y);
      }
      last = { x, y };
      lastMove = performance.now();
    }
    function onDown(e) {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left,
        y = e.clientY - r.top;
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        splash(x, y, Math.cos(ang) * 40, Math.sin(ang) * 40, 1.2);
      }
    }

    function frame(t) {
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      // Idle: a slow figure-eight so the page is alive before you move.
      if (opts.idle !== false && t - lastMove > 2500) {
        idleT += 0.006;
        const x = w * (0.5 + 0.32 * Math.sin(idleT * 1.3));
        const y = h * (0.5 + 0.22 * Math.sin(idleT * 2.1));
        if (last) {
          splash(x, y, (x - last.x) * 0.6, (y - last.y) * 0.6, 0.8);
        }
        last = { x, y };
      }
      for (let i = blobs.length - 1; i >= 0; i--) {
        const b = blobs[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.94;
        b.vy *= 0.94;
        b.r *= 1.012;
        b.life -= 0.012;
        if (b.life <= 0) {
          blobs.splice(i, 1);
          continue;
        }
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        const a = 0.11 * b.life;
        g.addColorStop(0, `rgba(${b.c[0]},${b.c[1]},${b.c[2]},${a})`);
        g.addColorStop(1, `rgba(${b.c[0]},${b.c[1]},${b.c[2]},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = global.requestAnimationFrame(frame);
    }

    resize();
    const ro = new global.ResizeObserver(resize);
    ro.observe(canvas);
    const target = opts.target || global;
    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerdown", onDown);
    if (!reduce) {
      raf = global.requestAnimationFrame(frame);
    }
    return function stop() {
      global.cancelAnimationFrame(raf);
      ro.disconnect();
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerdown", onDown);
    };
  }

  global.AkiSplash = { start };
})(typeof window !== "undefined" ? window : globalThis);
