/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Aki: dot/pill accent for a default space whose theme carries no colour
// (empty gradient — the paper default), derived from its persistent icon.
const lazyAkiFill = {};
ChromeUtils.defineESModuleGetters(lazyAkiFill, {
  defaultSpaceAccent: "resource:///modules/aki/aki-default-fill.mjs",
  carrierDarkAccent: "resource:///modules/aki/aki-default-fill.mjs",
});

class nsZenWorkspaceIcons extends MozXULElement {
  #hasConnected = false;

  connectedCallback() {
    if (this.delayConnectedCallback() || this.#hasConnected) {
      return;
    }

    this.#hasConnected = true;
    window.addEventListener("ZenWorkspacesUIUpdate", this, true);
    // Aki: the switcher is a tablist with one tab stop; Left/Right move,
    // Home/End jump (spaces hand-off, accessibility).
    this.setAttribute("role", "tablist");
    this.addEventListener("keydown", e => this.#onKeyDown(e));

    this.initDragAndDrop();
    this.addEventListener("mouseover", e => {
      if (e.shiftKey || this.isReorderMode) {
        return;
      }
      const target = e.target.closest("toolbarbutton[zen-workspace-id]");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", inline: "nearest" });
      }
    });
  }

  initDragAndDrop() {
    let dragStart = 0;
    let draggedTab = null;

    this.addEventListener("mousedown", e => {
      const target = e.target.closest("toolbarbutton[zen-workspace-id]");
      if (!target || e.button != 0 || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }

      const isVertical =
        document.documentElement.getAttribute("zen-sidebar-expanded") != "true";
      const clientPos = isVertical ? "clientY" : "clientX";

      this.isReorderMode = false;
      dragStart = e[clientPos];
      draggedTab = target;
      draggedTab.setAttribute("dragged", "true");

      e.stopPropagation();

      const mouseMoveHandler = moveEvent => {
        if (Math.abs(moveEvent[clientPos] - dragStart) > 5) {
          this.isReorderMode = true;
        }

        if (this.isReorderMode) {
          const tabs = [...this.children];
          const mouse = moveEvent[clientPos];

          for (const tab of tabs) {
            if (tab === draggedTab) {
              continue;
            }
            const rect = tab.getBoundingClientRect();
            if (
              mouse > rect[isVertical ? "top" : "left"] &&
              mouse < rect[isVertical ? "bottom" : "right"]
            ) {
              const nextSibling = draggedTab.nextSibling;
              if (
                mouse <
                rect[isVertical ? "top" : "left"] +
                  rect[isVertical ? "height" : "width"] / 2
              ) {
                this.insertBefore(draggedTab, tab);
              } else {
                this.insertBefore(draggedTab, tab.nextSibling);
              }
              if (nextSibling !== draggedTab.nextSibling) {
                /* eslint-disable mozilla/valid-services */
                Services.zen.playHapticFeedback();
              }
            }
          }
        }
      };

      const mouseUpHandler = () => {
        document.removeEventListener("mousemove", mouseMoveHandler);
        document.removeEventListener("mouseup", mouseUpHandler);

        draggedTab.removeAttribute("dragged");

        this.reorderWorkspaceToIndex(
          draggedTab,
          Array.from(this.children).indexOf(draggedTab)
        );

        draggedTab = null;
        this.isReorderMode = false;
      };

      document.addEventListener("mousemove", mouseMoveHandler);
      document.addEventListener("mouseup", mouseUpHandler);
    });
  }

  #createWorkspaceIcon(workspace) {
    const button = document.createXULElement("toolbarbutton");
    button.setAttribute("class", "subviewbutton toolbarbutton-1");
    button.setAttribute("zen-workspace-id", workspace.uuid);
    button.setAttribute("context", "zenWorkspaceMoreActions");
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", "false");
    button.setAttribute("tabindex", "-1");
    button.addEventListener("command", this);
    this.#updateWorkspaceIcon(button, workspace);
    return button;
  }

  /**
   * Syncs the parts of a workspace button that can change between updates, so
   * an existing button can be reused instead of rebuilt.
   *
   * @param {Element} button - The button standing in for the workspace
   * @param {object} workspace - The workspace it represents
   */
  #updateWorkspaceIcon(button, workspace) {
    button.setAttribute("tooltiptext", workspace.name);
    button.setAttribute("aria-label", workspace.name);
    // Aki: expose the space's primary colour so aki-sidebar.css can tint the
    // switcher pill. Gradient colours are stored as [r, g, b] or a CSS string.
    const primary =
      workspace.theme?.gradientColors?.find(color => color.isPrimary) ??
      workspace.theme?.gradientColors?.[0];
    if (Array.isArray(primary?.c)) {
      button.style.setProperty(
        "--aki-space-color",
        `rgb(${primary.c.join(", ")})`
      );
    } else if (typeof primary?.c === "string") {
      button.style.setProperty("--aki-space-color", primary.c);
    } else {
      // No theme colour (paper default): fall back to the icon's accent so the
      // default spaces keep their dot (Job pink / Work coral / Home violet).
      const accent = lazyAkiFill.defaultSpaceAccent(workspace.icon);
      if (accent) {
        button.style.setProperty("--aki-space-color", accent);
      } else {
        button.style.removeProperty("--aki-space-color");
      }
    }

    // Aki: a visible name next to the icon. aki-sidebar.css shows it only in
    // the expanded sidebar; everywhere else it stays hidden.
    let name = button.querySelector("label.aki-space-name");
    if (!name) {
      name = document.createXULElement("label");
      name.setAttribute("class", "aki-space-name");
      button.appendChild(name);
    }
    if (name.textContent !== workspace.name) {
      name.textContent = workspace.name;
    }

    const isSvgIcon = !!workspace.icon?.endsWith(".svg");
    const hasIcon = gZenWorkspaces.workspaceHasIcon(workspace);

    let image = button.querySelector("img.zen-workspace-icon");
    if (hasIcon && isSvgIcon) {
      if (!image) {
        image = document.createElement("img");
        image.classList.add("zen-workspace-icon");
        button.appendChild(image);
      }
      if (image.getAttribute("src") !== workspace.icon) {
        image.src = workspace.icon;
      }
    } else {
      image?.remove();
    }

    let icon = button.querySelector("label.zen-workspace-icon");
    if (isSvgIcon) {
      icon?.remove();
      return;
    }
    if (!icon) {
      icon = document.createXULElement("label");
      icon.setAttribute("class", "zen-workspace-icon no-squircles");
      button.appendChild(icon);
    }
    if (hasIcon) {
      icon.removeAttribute("no-icon");
      icon.textContent = workspace.icon;
    } else {
      icon.setAttribute("no-icon", true);
      icon.textContent = "";
    }
  }

  async #updateIcons() {
    const workspaces = gZenWorkspaces.getWorkspaces();
    const reusable = new Map();
    for (const button of this.children) {
      const uuid = button.getAttribute("zen-workspace-id");
      if (uuid) {
        reusable.set(uuid, button);
      }
    }

    let slot = this.firstElementChild;
    for (const workspace of workspaces) {
      const existing = reusable.get(workspace.uuid);
      if (existing) {
        reusable.delete(workspace.uuid);
        this.#updateWorkspaceIcon(existing, workspace);
      }
      const button = existing ?? this.#createWorkspaceIcon(workspace);
      if (button === slot) {
        slot = slot.nextElementSibling;
      } else if (existing) {
        this.moveBefore(button, slot);
      } else {
        this.insertBefore(button, slot);
      }
    }
    for (const button of reusable.values()) {
      button.remove();
    }

    if (workspaces.length <= 1) {
      this.setAttribute("dont-show", "true");
    } else {
      this.removeAttribute("dont-show");
    }
    gZenWorkspaces.onWindowResize();
  }

  on_command(event) {
    const button = event.target;
    const uuid = button.getAttribute("zen-workspace-id");
    if (uuid) {
      gZenWorkspaces.changeWorkspaceWithID(uuid);
    }
  }

  async on_ZenWorkspacesUIUpdate(event) {
    await this.#updateIcons();
    this.activeIndex = event.detail.activeIndex;
  }

  set activeIndex(uuid) {
    const buttons = this.querySelectorAll("toolbarbutton");
    if (!buttons.length) {
      return;
    }
    let i = 0;
    let selected = -1;
    for (const button of buttons) {
      if (button.getAttribute("zen-workspace-id") == uuid) {
        selected = i;
      } else if (button.hasAttribute("active")) {
        button.removeAttribute("active");
      }
      i++;
    }
    if (selected == -1) {
      return;
    }
    buttons[selected].setAttribute("active", true);
    // Aki: the active space's colour, for the selected-tab edge in
    // aki-sidebar.css (kept apart from --zen-primary-color, which the dawn
    // time-of-day accent overrides).
    const spaceColor =
      buttons[selected].style.getPropertyValue("--aki-space-color");
    if (spaceColor) {
      document.documentElement.style.setProperty(
        "--aki-active-space-color",
        spaceColor
      );
      // The dark-surface carrier accent for the selected-tab edge (used only in
      // OS dark by aki-looks.css); maps a default space to its tuned value.
      document.documentElement.style.setProperty(
        "--aki-active-carrier-dark",
        lazyAkiFill.carrierDarkAccent(spaceColor)
      );
    } else {
      document.documentElement.style.removeProperty("--aki-active-space-color");
      document.documentElement.style.removeProperty("--aki-active-carrier-dark");
    }
    window.promiseDocumentFlushed(() => {
      buttons[selected].scrollIntoView({
        behavior: "smooth",
        inline: "nearest",
      });
    });
    this.setAttribute("selected", selected);
    // Aki: one highlight glides to translateX(index * 100%) (aki-sidebar.css),
    // and only the active tab is in the tab order.
    this.style.setProperty("--aki-space-index", selected);
    this.style.setProperty("--aki-space-count", buttons.length);
    buttons.forEach((b, n) => {
      b.setAttribute("aria-selected", n == selected ? "true" : "false");
      b.setAttribute("tabindex", n == selected ? "0" : "-1");
    });
  }

  #onKeyDown(e) {
    const buttons = [...this.querySelectorAll("toolbarbutton")];
    const at = buttons.indexOf(document.activeElement);
    if (at < 0) {
      return;
    }
    const rtl = window.getComputedStyle(this).direction == "rtl";
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
    let to = -1;
    if (step) {
      to = (at + step + buttons.length) % buttons.length;
    } else if (e.key == "Home") {
      to = 0;
    } else if (e.key == "End") {
      to = buttons.length - 1;
    }
    if (to < 0) {
      return;
    }
    e.preventDefault();
    buttons[to].focus();
    buttons[to].doCommand();
  }

  get activeIndex() {
    const selected = this.getAttribute("selected");
    const buttons = this.querySelectorAll("toolbarbutton");
    let i = 0;
    for (const button of buttons) {
      if (i == selected) {
        return button.getAttribute("zen-workspace-id");
      }
      i++;
    }
    return null;
  }

  get isReorderMode() {
    return this.hasAttribute("reorder-mode");
  }

  set isReorderMode(value) {
    if (value) {
      this.setAttribute("reorder-mode", "true");
    } else {
      this.removeAttribute("reorder-mode");
      this.style.removeProperty("--zen-workspace-icon-width");
      this.style.removeProperty("--zen-workspace-icon-height");
    }
  }

  reorderWorkspaceToIndex(draggedTab, index) {
    const workspaceId = draggedTab.getAttribute("zen-workspace-id");
    gZenWorkspaces.reorderWorkspace(workspaceId, index);
  }
}

customElements.define("zen-workspace-icons", nsZenWorkspaceIcons);
