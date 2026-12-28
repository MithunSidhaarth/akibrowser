/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Quiet: search, up to 8 quick tabs, one status line (trackers blocked, hidden if 0 or unreadable). */
(function () {
  const L = window.AkiLive;
  const $ = (id) => document.getElementById(id);
  const MAX = 8;
  let sig = "";

  function say(t) { $("msg").textContent = t; }

  function tile(q) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "tile"; b.setAttribute("role", "listitem");
    const lt = document.createElement("span"); lt.className = "lt"; lt.setAttribute("aria-hidden", "true");
    if (q.icon) { const i = document.createElement("img"); i.alt = ""; i.src = q.icon; i.addEventListener("error", () => { i.remove(); lt.textContent = q.letter; }); lt.appendChild(i); }
    else lt.textContent = q.letter;
    const nm = document.createElement("span"); nm.className = "nm"; nm.textContent = q.name;
    b.append(lt, nm);
    if (q.key) { const k = document.createElement("span"); k.className = "k"; k.textContent = q.key; b.appendChild(k); }
    L.wireTile(b, q);
    return b;
  }

  function render(force) {
    const list = L.quick.list().slice(0, MAX);
    const next = L.quick.signature();
    if (!force && next === sig) return;
    sig = next;
    const box = $("qt");
    box.textContent = "";
    list.forEach((q) => box.appendChild(tile(q)));
    $("none").hidden = list.length > 0 || !$("addform").hidden;
    const addable = L.quick.list().length < MAX;
    if (addable) { const p = document.createElement("button"); p.type = "button"; p.className = "tile"; p.setAttribute("aria-label", "Add quick tab"); const pl = document.createElement("span"); pl.className = "lt"; pl.setAttribute("aria-hidden", "true"); pl.textContent = "+"; const pn = document.createElement("span"); pn.className = "nm"; pn.textContent = "Add"; p.append(pl, pn); p.addEventListener("click", showAdd); box.appendChild(p); }
  }
  function showAdd() { $("addform").hidden = false; $("none").hidden = true; $("addin").focus(); }

  // Empty-state line: "Ad blocking is on", plus the real 7-day tracker count
  // when (and only when) the bridge gives a true weekly number. The bridge
  // currently exposes today's count only, not a 7-day total, so the phrase
  // stays hidden — the spec says never estimate.
  function adblock() {
    let t = "Ad blocking is on";
    const s = L.live ? L.stats() : null;
    const week = s && !s.sample ? Number(s.trackersWeek) : NaN;
    if (Number.isFinite(week) && week > 0) {
      t += " · Trackers stopped, last 7 days: " + week.toLocaleString();
    }
    $("adblock").textContent = t;
  }
  $("addform").addEventListener("submit", (e) => {
    e.preventDefault();
    const r = L.quick.add($("addin").value);
    if (!r.ok) { say(r.err); return; }
    $("addin").value = ""; $("addform").hidden = true; say(""); render(true);
  });

  function status() {
    // Only read stats when a real browser bridge is present. In preview/sample
    // there is no live data, so the line stays hidden (no invented data).
    if (!L.live) { $("status").hidden = true; return; }
    const s = L.stats();
    const n = s && !s.sample ? Number(s.trackersBlocked) : 0;
    $("status").hidden = !(n > 0);
    if (n > 0) $("stext").textContent = n.toLocaleString() + (n === 1 ? " tracker connection" : " tracker connections") + " blocked today";
  }

  L.wireBar($("q"), $("sugs"));
  L.wireKeys($("q"));
  $("barform").addEventListener("submit", (e) => e.preventDefault());
  render(true); status(); adblock();
  L.onChange(() => { render(); status(); adblock(); });
})();
