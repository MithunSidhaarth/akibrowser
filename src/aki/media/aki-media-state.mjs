/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/*
 * Pure helpers for Aki's "now playing" UI (tab waveform + address bar pill).
 * No DOM or Gecko globals here, so tools/aki/tests can run them in Node.
 */

// Media longer than this is treated as a live stream: no progress line.
// Same threshold Zen's media card uses.
export const LIVE_THRESHOLD_S = 900_000;

/**
 * Where playback is now, estimated from the last position report.
 * @param {{position:number,duration:number,rate:number,at:number,playing:boolean}} s
 * @param {number} now ms timestamp
 * @returns {number|null} 0..1, or null when there is nothing sensible to show
 */
export function progressAt(s, now) {
  if (!s || !(s.duration > 0) || s.duration >= LIVE_THRESHOLD_S) {
    return null;
  }
  let pos = Number(s.position) || 0;
  if (s.playing && s.at) {
    pos += ((now - s.at) / 1000) * (s.rate || 1);
  }
  return Math.min(1, Math.max(0, pos / s.duration));
}

/** "3:07", "1:02:09". */
export function formatTime(seconds) {
  if (!seconds || !isFinite(seconds) || seconds < 0) {
    return "0:00";
  }
  const t = Math.floor(seconds);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = String(t % 60).padStart(2, "0");
  return h ? h + ":" + String(m).padStart(2, "0") + ":" + s : m + ":" + s;
}

/** Shorten a title for the address bar pill, on a word boundary when possible. */
export function shortTitle(title, max = 22) {
  const t = String(title || "").replace(/\s+/g, " ").trim();
  if (t.length <= max) {
    return t;
  }
  const cut = t.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  return (sp > max * 0.5 ? cut.slice(0, sp) : cut).replace(/[\s\-–—·|:,]+$/, "") + "…";
}

/**
 * Pick the title to show: media metadata first, then the tab label with the
 * usual site suffixes ("- YouTube") and notification counts ("(3) ") removed.
 */
export function mediaTitle(meta, tabLabel) {
  const m = meta && String(meta.title || "").trim();
  if (m) {
    return m;
  }
  return String(tabLabel || "")
    .replace(/^\(\d+\+?\)\s*/, "")
    .replace(/\s+[-–—|·]\s+(YouTube|YouTube Music|Spotify|SoundCloud|Twitch|Netflix|Prime Video|Vimeo)\s*$/i, "")
    .trim();
}

/**
 * Order media entries for the pill and its panel: playing before paused,
 * then the one that started (or last changed) most recently first.
 * @param {Array<{playing:boolean, since:number}>} list
 */
export function orderEntries(list) {
  return list.slice().sort((a, b) => (b.playing - a.playing) || (b.since - a.since));
}
