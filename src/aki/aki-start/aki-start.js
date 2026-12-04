/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0 (http://mozilla.org/MPL/2.0/).
 * AkiBrowser Dawn Start Page behaviour. Self-contained; no external resources
 * (chrome:// pages cannot fetch the network). The tracker/sleep stats read
 * from AkiStats when available (wired in a privileged build) and fall back to
 * 0 otherwise. */
"use strict";
(function () {
  const $ = (id) => document.getElementById(id);

  function greet(h) {
    if (h < 5) return "The internet rests";
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    if (h < 21) return "Good evening";
    return "Winding down";
  }

  function tick() {
    const now = new Date();
    $("greeting").textContent = greet(now.getHours());
    $("time").textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    $("date").textContent = now.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });
  }

  // Starter quick links. In a privileged build these come from the user's
  // top sites; this is the default dawn set.
  const LINKS = [
    { name: "Gmail", url: "https://mail.google.com", c: "#ea4335" },
    { name: "Calendar", url: "https://calendar.google.com", c: "#4285f4" },
    { name: "GitHub", url: "https://github.com", c: "#57606a" },
    { name: "Notion", url: "https://notion.so", c: "#4b4b4b" },
    { name: "YouTube", url: "https://youtube.com", c: "#ff0000" },
    { name: "Maps", url: "https://maps.google.com", c: "#34a853" },
  ];

  function renderLinks() {
    const box = $("links");
    for (const l of LINKS) {
      const a = document.createElement("a");
      a.className = "link";
      a.href = l.url;
      const ico = document.createElement("span");
      ico.className = "ico";
      ico.style.background = l.c;
      ico.textContent = l.name[0];
      const label = document.createElement("span");
      label.textContent = l.name;
      a.append(ico, label);
      box.appendChild(a);
    }
  }

  function stats() {
    // AkiStats is injected by the browser chrome in a privileged build.
    const s = (typeof window !== "undefined" && window.AkiStats) || null;
    $("blocked").textContent = s ? s.trackersBlockedToday ?? 0 : 0;
    const mb = s ? s.megabytesSavedBySleep ?? 0 : 0;
    $("saved").textContent = `${mb} MB`;
  }

  function search(e) {
    e.preventDefault();
    const q = $("q").value.trim();
    if (!q) return;
    // In the browser this hands the query to the address bar / default engine.
    // Standalone, fall back to a direct search.
    const url = /^https?:\/\//.test(q) || /\.\w{2,}($|\/)/.test(q)
      ? (/^https?:/.test(q) ? q : "https://" + q)
      : "https://duckduckgo.com/?q=" + encodeURIComponent(q);
    location.href = url;
  }

  function spaces() {
    document.querySelectorAll(".pill:not(.add)").forEach((p) =>
      p.addEventListener("click", () => {
        document.querySelectorAll(".pill").forEach((x) => x.classList.remove("active"));
        p.classList.add("active");
      })
    );
  }

  tick();
  setInterval(tick, 10000);
  renderLinks();
  stats();
  spaces();
  $("search").addEventListener("submit", search);
})();
