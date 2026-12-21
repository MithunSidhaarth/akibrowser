/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Settings > Appearance: the v2 curated customization picker.
 * Design: docs/upgrade/design/features/v2-customize.html. Data + the pure
 * apply/reset/diff logic live in src/aki/customize/ (unit-tested); this builds
 * the DOM from that model and drives it live via Services.prefs.
 *
 * Quality bar (quality-bar.md v2 north star): live apply (no Apply button, no
 * dialog), ≥32 px hit targets, the Reset slot is always reserved so rows don't
 * jump, motion is CSS compositor-only (see aki-customize.css), and the Dawn
 * accent is never used as a fill on the pane.
 *
 * STATUS: written; the pane and live apply are UNVERIFIED until a build. All
 * seven dials (theme/accent/sidebar/compact/windowDots/corners/blur) write Zen
 * prefs that have consumers today. Density, Interface-text-size and the
 * Sidebar "Auto" mode are WITHHELD from the UI until their token/behaviour
 * consumers land, so the pane never shows a dial that does nothing.
 */

import {
  GROUPS,
  DIALS,
  ACCENTS,
  PRESETS,
  PRESET_IDS,
  DEFAULT_PRESET,
} from "chrome://browser/content/aki/customize/aki-customize-model.mjs";
import {
  writesFor,
  presetWrites,
  resetWrites,
  resetAllWrites,
  editedDials,
  optionFromPrefs,
  normalizePreset,
} from "chrome://browser/content/aki/customize/aki-customize-apply.mjs";

const kPresetPref = "aki.customize.preset";

// Roving tabindex for a radiogroup: mark the matching control checked and the
// only tab stop; if none matches (e.g. a custom accent the picker can't name),
// leave the FIRST control focusable so the group still has a tab stop (#6 —
// an empty radiogroup with every tabIndex -1 is unreachable by keyboard).
function roveTabindex(controls, isOn) {
  let any = false;
  for (const c of controls) {
    const on = isOn(c);
    c.classList.toggle("on", on);
    c.setAttribute("aria-checked", String(on));
    c.tabIndex = on ? 0 : -1;
    if (on) {
      any = true;
    }
  }
  if (!any && controls[0]) {
    controls[0].tabIndex = 0;
  }
}

export class ZenSettingsCustomize {
  #root = null;
  #controls = new Map(); // dialId -> { setSelected(optionId), reset }
  #title = null;
  #titleName = null;
  #titleEdited = null;
  #presets = null;

  constructor(settings) {
    this.settings = settings;
    this.#root = document.getElementById("aki-customize");
    if (!this.#root) {
      return;
    }
    this.#build();
    const prefs = [
      ...new Set(DIALS.flatMap(d => [d.pref, ...(d.also || [])])),
      kPresetPref,
    ];
    this.settings.watchPrefs(prefs, () => this.#reflect());
  }

  // --- typed pref access -------------------------------------------------
  #read = pref => {
    const p = Services.prefs;
    switch (p.getPrefType(pref)) {
      case p.PREF_BOOL:
        return p.getBoolPref(pref, false);
      case p.PREF_INT:
        return p.getIntPref(pref, 0);
      case p.PREF_STRING:
        return p.getStringPref(pref, "");
      default:
        return null;
    }
  };

  #write(pref, value) {
    const p = Services.prefs;
    if (typeof value === "boolean") {
      p.setBoolPref(pref, value);
    } else if (typeof value === "number") {
      p.setIntPref(pref, value);
    } else {
      p.setStringPref(pref, String(value));
    }
  }

  #preset() {
    // The stored pref is untrusted (hand-edited about:config, a renamed preset
    // on upgrade/downgrade). An unknown id would throw in editedDials inside
    // the synchronous watchPrefs callback and blank the whole Settings window,
    // so clamp to a real preset here.
    return normalizePreset(
      Services.prefs.getStringPref(kPresetPref, DEFAULT_PRESET)
    );
  }

  #applyWrites(writes) {
    for (const w of writes) {
      this.#write(w.pref, w.value);
    }
  }

  // --- actions -----------------------------------------------------------
  #chooseOption(dialId, optionId) {
    // A dial edit keeps the selected preset; #reflect recomputes "edited".
    this.#applyWrites(writesFor(dialId, optionId));
  }

  #choosePreset(presetId) {
    this.#write(kPresetPref, presetId);
    this.#applyWrites(presetWrites(presetId));
  }

  #resetDial(dialId) {
    this.#applyWrites(resetWrites(this.#preset(), dialId));
  }

  #resetAll() {
    this.#write(kPresetPref, DEFAULT_PRESET);
    this.#applyWrites(resetAllWrites());
  }

  // --- build the DOM -----------------------------------------------------
  #el(tag, className, l10n) {
    const el = document.createElement(tag);
    if (className) {
      el.className = className;
    }
    if (l10n) {
      document.l10n.setAttributes(el, l10n);
    }
    return el;
  }

  #build() {
    // Heading row: title + "Reset all".
    const head = this.#el("div", "aki-customize-head");
    const title = this.#el("h3");
    title.id = "aki-customize-title";
    // Preset name + a separate "edited: N" badge (Fluent can't pick a message
    // by variable, so the name and the count are two spans, not one string).
    this.#titleName = this.#el("b", "aki-customize-title-name");
    this.#titleEdited = this.#el("span", "aki-customize-title-edited");
    this.#titleEdited.hidden = true;
    title.append(this.#titleName, this.#titleEdited);
    this.#title = title;
    const resetAll = this.#el("button", "aki-customize-reset-all", "aki-customize-reset-all");
    resetAll.addEventListener("click", () => this.#resetAll());
    head.append(title, resetAll);

    const lede = this.#el("p", "aki-customize-lede", "aki-customize-lede");

    // Preset cards.
    const presets = this.#el("div", "aki-customize-presets");
    presets.setAttribute("role", "radiogroup");
    document.l10n.setAttributes(presets, "aki-customize-presets-label");
    for (const id of PRESET_IDS) {
      const card = this.#el("button", "aki-customize-preset");
      card.dataset.preset = id;
      card.setAttribute("role", "radio");
      const thumb = this.#el("span", `aki-customize-thumb aki-customize-thumb-${id}`);
      thumb.setAttribute("aria-hidden", "true");
      const name = this.#el("b", null, `aki-customize-preset-${id}`);
      const tag = this.#el("span", null, `aki-customize-preset-${id}-tag`);
      card.append(thumb, name, tag);
      card.addEventListener("click", () => this.#choosePreset(id));
      presets.appendChild(card);
    }
    // #6: arrow-key navigation across the preset radiogroup.
    presets.addEventListener("keydown", e => {
      const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!delta) {
        return;
      }
      const cards = [...presets.querySelectorAll(".aki-customize-preset")];
      const next = cards[cards.indexOf(document.activeElement) + delta];
      if (next) {
        e.preventDefault();
        next.focus();
        this.#choosePreset(next.dataset.preset);
      }
    });
    this.#presets = presets;

    this.#root.append(head, lede, presets);

    // One section per group, dials in model order.
    for (const group of GROUPS) {
      const section = this.#el("div", "aki-customize-group");
      section.appendChild(this.#el("h5", null, `aki-customize-group-${group}`));
      for (const d of DIALS.filter(x => x.group === group)) {
        section.appendChild(this.#buildDial(d));
      }
      this.#root.appendChild(section);
    }
  }

  #buildDial(d) {
    const row = this.#el("div", "aki-customize-dial");
    const text = this.#el("div", "aki-customize-dial-text");
    const label = this.#el("b", null, `aki-customize-dial-${d.id}`);
    const labelId = `aki-customize-lbl-${d.id}`;
    label.id = labelId;
    text.append(label, this.#el("span", null, `aki-customize-dial-${d.id}-desc`));

    const controls = this.#el("div", "aki-customize-dial-controls");
    const control =
      d.kind === "bool"
        ? this.#buildToggle(d, labelId)
        : d.kind === "swatch"
          ? this.#buildSwatches(d, labelId)
          : this.#buildSegments(d, labelId);

    // Reset slot is ALWAYS present (reserved) so rows never jump; only shown
    // when this dial differs from the active preset.
    const reset = this.#el("button", "aki-customize-reset", "aki-customize-reset");
    reset.addEventListener("click", () => this.#resetDial(d.id));

    controls.append(control.node, reset);
    row.append(text, controls);
    this.#controls.set(d.id, { setSelected: control.setSelected, reset });
    return row;
  }

  #buildSegments(d, labelId) {
    const group = this.#el("div", "aki-customize-seg");
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-labelledby", labelId);
    const segs = d.options.map(o => {
      const seg = this.#el("span", null, `aki-customize-opt-${d.id}-${o.id}`);
      seg.setAttribute("role", "radio");
      seg.dataset.option = o.id;
      seg.tabIndex = -1;
      seg.addEventListener("click", () => this.#chooseOption(d.id, o.id));
      group.appendChild(seg);
      return seg;
    });
    group.addEventListener("keydown", e => {
      const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      const i = segs.indexOf(document.activeElement);
      const next = segs[i + delta];
      if (delta && next) {
        e.preventDefault();
        next.focus();
        this.#chooseOption(d.id, next.dataset.option);
      }
    });
    return {
      node: group,
      setSelected: optionId => roveTabindex(segs, seg => seg.dataset.option === optionId),
    };
  }

  #buildSwatches(d, labelId) {
    const group = this.#el("div", "aki-customize-swatches");
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-labelledby", labelId);
    const swatches = ACCENTS.map(a => {
      const sw = this.#el("button", "aki-customize-swatch");
      sw.dataset.option = a.id;
      sw.setAttribute("role", "radio");
      sw.tabIndex = -1;
      const dot = this.#el("i");
      dot.style.background = a.fill;
      const label = this.#el("b", null, `aki-customize-accent-${a.id}`);
      sw.append(dot, label);
      sw.addEventListener("click", () => this.#chooseOption(d.id, a.id));
      group.appendChild(sw);
      return sw;
    });
    // #6: the accent swatches need the same arrow-key navigation the segments
    // have, or the dial is unreachable/uncontrollable by keyboard.
    group.addEventListener("keydown", e => {
      const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      const i = swatches.indexOf(document.activeElement);
      const next = swatches[i + delta];
      if (delta && next) {
        e.preventDefault();
        next.focus();
        this.#chooseOption(d.id, next.dataset.option);
      }
    });
    return {
      node: group,
      setSelected: optionId => roveTabindex(swatches, sw => sw.dataset.option === optionId),
    };
  }

  #buildToggle(d, labelId) {
    const toggle = document.createElement("moz-toggle");
    toggle.className = "aki-customize-toggle";
    toggle.setAttribute("aria-labelledby", labelId);
    toggle.addEventListener("toggle", () =>
      this.#chooseOption(d.id, toggle.pressed)
    );
    return {
      node: toggle,
      setSelected: value => {
        toggle.pressed = value === true;
      },
    };
  }

  // --- reflect prefs -> UI ----------------------------------------------
  #reflect() {
    const preset = this.#preset();
    const current = {};
    for (const d of DIALS) {
      current[d.id] = optionFromPrefs(d.id, this.#read);
    }
    const edited = editedDials(preset, current);

    // Heading: preset name always; "edited: N" badge only when a dial differs.
    document.l10n.setAttributes(this.#titleName, `aki-customize-preset-${preset}`);
    this.#titleEdited.hidden = !edited.length;
    if (edited.length) {
      document.l10n.setAttributes(this.#titleEdited, "aki-customize-edited", {
        count: edited.length,
      });
    }

    // Preset cards: selected only when nothing is edited. Roving tabindex so
    // the group is one tab stop with arrow nav (and still reachable when
    // "edited" leaves no card checked).
    const cards = [...this.#presets.querySelectorAll(".aki-customize-preset")];
    roveTabindex(cards, card => card.dataset.preset === preset && !edited.length);

    // Dials: selected option + reset visibility (only dials the preset sets
    // and that currently differ from it).
    const setByPreset = new Set(
      Object.keys(PRESETS[preset] || PRESETS[DEFAULT_PRESET])
    );
    for (const d of DIALS) {
      const ctl = this.#controls.get(d.id);
      ctl.setSelected(current[d.id]);
      const resettable = setByPreset.has(d.id) && edited.includes(d.id);
      ctl.reset.classList.toggle("is-shown", resettable);
      ctl.reset.tabIndex = resettable ? 0 : -1;
      ctl.reset.setAttribute("aria-hidden", String(!resettable));
    }
  }
}
