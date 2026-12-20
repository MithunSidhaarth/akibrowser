/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { adblockPanelState, adblockView } from "../../../src/aki/v2/aki-v2-logic.mjs";

const H = state => ({ state });

test("adblockPanelState maps the health machine + flags to the five panel states", () => {
  // Faults win over pause/stale: nothing is being blocked, so those do not apply.
  assert.equal(adblockPanelState(H("missing"), { paused: true, listsStale: true }), "not-running");
  assert.equal(adblockPanelState(H("broken"), { paused: true }), "not-running");
  // The user's own choice.
  assert.equal(adblockPanelState(H("off")), "turned-off");
  // Transient read failure is neither "on" nor a fault.
  assert.equal(adblockPanelState(H("unknown")), "unknown");
  // Running: pause beats stale beats plain on.
  assert.equal(adblockPanelState(H("ok"), { paused: true, listsStale: true }), "paused");
  assert.equal(adblockPanelState(H("ok"), { listsStale: true }), "lists-stale");
  assert.equal(adblockPanelState(H("ok")), "on");
  // private-off still counts as running.
  assert.equal(adblockPanelState(H("private-off")), "on");
});

test("on: exact copy, plural, and a readable count", () => {
  const v = adblockView({
    health: H("ok"),
    blocked: 18,
    trackers7d: 1204,
    filterUpdated: "today, 08:14",
    privateWindows: true,
    fmt: n => n.toLocaleString("en-IN"),
  });
  assert.equal(v.state, "on");
  assert.equal(v.header, "Ad blocking is on");
  assert.equal(v.body, "18 requests blocked on this page by uBlock Origin");
  assert.deepEqual(v.rows, [
    ["Trackers stopped, last 7 days", "1,204"],
    ["Filter lists", "Updated today, 08:14"],
    ["Private windows", "Included"],
  ]);
  assert.equal(v.button, "Pause on this site");
  assert.equal(v.link, "Blocker settings");
  assert.equal(v.shield.filled, true);
  assert.equal(v.shield.label, "Ad blocking is on. uBlock Origin blocked 18 requests on this page.");
});

test("on: singular request line at a count of one", () => {
  const v = adblockView({ health: H("ok"), blocked: 1 });
  assert.equal(v.body, "1 request blocked on this page by uBlock Origin");
});

test("honesty: an unreadable count is hidden, never shown as clean", () => {
  const v = adblockView({ health: H("ok"), blocked: null, trackers7d: null, filterUpdated: null });
  assert.equal(v.state, "on");
  assert.equal(v.body, null); // no "0 requests", no invented number
  assert.deepEqual(v.rows, []); // no 7-day row, no filter-list row without data
  assert.equal(v.shield.filled, false); // outline shield when nothing is known
  assert.equal(v.shield.count, null);
  assert.equal(v.shield.label, "Ad blocking is on.");
});

test("honesty: zero blocked is a real count, not hidden, and the shield stays an outline", () => {
  const v = adblockView({ health: H("ok"), blocked: 0 });
  assert.equal(v.body, "0 requests blocked on this page by uBlock Origin");
  assert.equal(v.shield.filled, false); // fill only when blocked > 0
});

test("private-off: running, but no false 'Included' claim", () => {
  const v = adblockView({ health: H("private-off"), blocked: 5, privateWindows: false });
  assert.equal(v.state, "on");
  assert.ok(!v.rows.some(r => r[0] === "Private windows"));
});

test("paused: names the host and keeps other sites protected", () => {
  const v = adblockView({ health: H("ok"), paused: true, host: "github.com" });
  assert.equal(v.header, "Paused on github.com");
  assert.equal(v.body, "Ads and trackers can load on this site until you resume.");
  assert.deepEqual(v.rows, [["Other sites", "Still protected"]]);
  assert.equal(v.button, "Resume on this site");
  assert.equal(v.link, "Blocker settings");
  assert.equal(v.shield.label, "Ad blocking is paused on this site.");
});

test("turned off by you is a neutral choice, with Settings", () => {
  const v = adblockView({ health: H("off") });
  assert.equal(v.header, "Ad blocking is off");
  assert.equal(v.body, "You turned it off. Ads and trackers can load on every site. Tracking protection is still on.");
  assert.deepEqual(v.rows, [["Tracking protection", "Still on"]]);
  assert.equal(v.button, "Turn on");
  assert.equal(v.link, "Settings");
});

test("lists out of date keeps the count and says blocking is still on", () => {
  const v = adblockView({ health: H("ok"), listsStale: true, blocked: 18, staleDays: 6 });
  assert.equal(v.header, "Filter lists are out of date");
  assert.equal(v.body, "18 requests blocked on this page by uBlock Origin");
  assert.deepEqual(v.rows, [
    ["Last update", "6 days ago"],
    ["Blocking", "Still on, using the last good lists"],
  ]);
  assert.equal(v.button, "Update now");
  assert.equal(v.link, "Blocker settings");
});

test("not running is a fault: danger copy that admits ads may load, with Repair", () => {
  const v = adblockView({ health: H("broken") });
  assert.equal(v.header, "uBlock Origin is not running");
  assert.equal(v.body, "Ads may load on this page. Tracking protection is still on.");
  assert.deepEqual(v.rows, [
    ["Cause", "The blocker did not start"],
    ["Tracking protection", "Still on"],
  ]);
  assert.equal(v.button, "Repair");
  assert.equal(v.link, "Settings");
  assert.equal(v.shield.label, "Ad blocking is not running.");
});
