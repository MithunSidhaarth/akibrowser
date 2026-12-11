/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Capture studio editor. Gets its picture from the browser window that
// opened it (AkiV2.takeCapture), then lets you mark it up locally.

const $ = id => document.getElementById(id);
const canvas = $("c");
const ctx = canvas.getContext("2d");
const status = t => ($("status").textContent = t);
let tool = "arrow";
let base = null; // ImageBitmap of the original
const ops = [];
let drag = null;

function getBlob() {
  const id = location.hash.slice(1);
  for (const w of Services.wm.getEnumerator("navigator:browser")) {
    const b = w.AkiV2?.takeCapture?.(id);
    if (b) {
      return b;
    }
  }
  return null;
}

function draw() {
  if (!base) {
    return;
  }
  ctx.drawImage(base, 0, 0);
  for (const op of ops) {
    paint(op);
  }
  if (drag) {
    paint(drag);
  }
}

function paint(op) {
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = op.color;
  ctx.lineWidth = Math.max(3, canvas.width / 400);
  ctx.lineCap = ctx.lineJoin = "round";
  if (op.tool === "box") {
    ctx.strokeRect(op.x0, op.y0, op.x1 - op.x0, op.y1 - op.y0);
  } else if (op.tool === "arrow") {
    const a = Math.atan2(op.y1 - op.y0, op.x1 - op.x0);
    const head = ctx.lineWidth * 5;
    ctx.beginPath();
    ctx.moveTo(op.x0, op.y0);
    ctx.lineTo(op.x1, op.y1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(op.x1, op.y1);
    ctx.lineTo(op.x1 - head * Math.cos(a - 0.45), op.y1 - head * Math.sin(a - 0.45));
    ctx.lineTo(op.x1 - head * Math.cos(a + 0.45), op.y1 - head * Math.sin(a + 0.45));
    ctx.closePath();
    ctx.fill();
  } else if (op.tool === "text") {
    ctx.font = `600 ${Math.max(18, canvas.width / 60)}px system-ui, sans-serif`;
    ctx.fillText(op.text, op.x0, op.y0);
  } else if (op.tool === "blur") {
    // Pixelate the box so text underneath cannot be read back.
    const x = Math.min(op.x0, op.x1);
    const y = Math.min(op.y0, op.y1);
    const w = Math.abs(op.x1 - op.x0);
    const h = Math.abs(op.y1 - op.y0);
    if (w > 2 && h > 2) {
      const cell = Math.max(8, Math.round(canvas.width / 120));
      const tmp = new OffscreenCanvas(Math.max(1, Math.round(w / cell)), Math.max(1, Math.round(h / cell)));
      tmp.getContext("2d").drawImage(base, x, y, w, h, 0, 0, tmp.width, tmp.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, x, y, w, h);
    }
  }
  ctx.restore();
}

function pos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * canvas.width) / r.width, y: ((e.clientY - r.top) * canvas.height) / r.height };
}

canvas.addEventListener("mousedown", e => {
  const p = pos(e);
  if (tool === "text") {
    const input = document.createElement("input");
    input.className = "aki-text-input";
    input.style.left = e.clientX + "px";
    input.style.top = e.clientY - 14 + "px";
    document.body.appendChild(input);
    input.focus();
    const commit = () => {
      if (input.value.trim()) {
        ops.push({ tool, color: $("color").value, x0: p.x, y0: p.y, text: input.value.trim() });
        draw();
      }
      input.remove();
    };
    input.addEventListener("keydown", ev => ev.key === "Enter" && commit());
    input.addEventListener("blur", commit);
    return;
  }
  drag = { tool, color: $("color").value, x0: p.x, y0: p.y, x1: p.x, y1: p.y };
});
canvas.addEventListener("mousemove", e => {
  if (drag) {
    const p = pos(e);
    drag.x1 = p.x;
    drag.y1 = p.y;
    draw();
  }
});
window.addEventListener("mouseup", () => {
  if (drag) {
    ops.push(drag);
    drag = null;
    draw();
  }
});

for (const b of document.querySelectorAll("[data-tool]")) {
  b.addEventListener("click", () => {
    tool = b.dataset.tool;
    for (const o of document.querySelectorAll("[data-tool]")) {
      o.setAttribute("aria-pressed", String(o === b));
    }
  });
}

$("undo").addEventListener("click", () => {
  ops.pop();
  draw();
});
window.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key === "z") {
    ops.pop();
    draw();
  }
});

const toBlob = () => new Promise(r => canvas.toBlob(r, "image/png"));

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": await toBlob() })]);
    status("Copied");
  } catch (e) {
    status("Couldn't copy: " + e.message);
  }
});

$("save").addEventListener("click", async () => {
  const { Downloads } = ChromeUtils.importESModule("resource://gre/modules/Downloads.sys.mjs");
  const dir = await Downloads.getPreferredDownloadsDirectory();
  const path = PathUtils.join(dir, `Aki capture ${new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")}.png`);
  await IOUtils.write(path, new Uint8Array(await (await toBlob()).arrayBuffer()));
  status("Saved to " + path);
});

(async () => {
  const blob = getBlob();
  if (!blob) {
    status("This capture is no longer available. Take a new one with Alt+Shift+C.");
    return;
  }
  base = await createImageBitmap(blob);
  canvas.width = base.width;
  canvas.height = base.height;
  draw();
})();
