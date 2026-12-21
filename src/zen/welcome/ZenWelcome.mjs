// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

{
  let lazy = {};

  ChromeUtils.defineESModuleGetters(lazy, {
    AddonManager: "resource://gre/modules/AddonManager.sys.mjs",
    SearchService: "moz-src:///toolkit/components/search/SearchService.sys.mjs",
  });

  const kZenElementsToIgnore = [
    "zen-browser-background",
    "zen-toast-container",
  ];

  const kEssentialApps = [
    { url: "https://obsidian.md", icon: "obsidian", color: "#7c3aed" },
    { url: "https://discord.com", icon: "discord", color: "#5865f2" },
    { url: "https://trello.com", icon: "trello", color: "#0052cc" },
    { url: "https://slack.com", icon: "slack", color: "#e01e5a" },
    { url: "https://github.com", icon: "github", color: "#57606a" },
    { url: "https://app.tuta.com/", icon: "tuta", color: "#c00002" },
    { url: "https://notion.com", icon: "notion", color: "#37352f" },
    { url: "https://calendar.google.com", icon: "calendar", color: "#4285f4" },
    { url: "https://figma.com", icon: "figma", color: "#f24e1e" },
  ];

  const kAdBlockerId = "uBlock0@raymondhill.net";

  const gChoices = {
    setDefaultBrowser: false,
    essentials: new Set(),
    blockAds: true,
  };

  // uBlock Origin ships with Aki (distribution/extensions + policies.json,
  // see src/zen/distribution/moz.build), so this page never installs
  // anything: it only turns the bundled copy on or off.
  let _adBlocker;

  async function fetchAdBlocker() {
    if (_adBlocker !== undefined) {
      return _adBlocker;
    }
    try {
      _adBlocker = (await lazy.AddonManager.getAddonByID(kAdBlockerId)) || null;
    } catch (ex) {
      console.error(ex);
      _adBlocker = null;
    }
    return _adBlocker;
  }

  // The shipped policy is normal_installed: uBlock Origin installs by default
  // but the user CAN turn it off, so this question has a real effect. The page
  // is skipped only if the add-on cannot be turned off (for example a
  // different policy forbids disabling it): asking a question whose answer
  // does nothing would be dishonest. Gecko clears PERM_CAN_DISABLE then
  // (XPIDatabase.sys.mjs, permissions()).
  function canToggleAdBlocker() {
    return !!(
      _adBlocker &&
      (_adBlocker.permissions & lazy.AddonManager.PERM_CAN_DISABLE)
    );
  }

  function clearBrowserElements() {
    for (const element of document.getElementById("browser").children) {
      if (kZenElementsToIgnore.includes(element.id)) {
        continue;
      }
      element.style.display = "none";
    }
  }

  function getMotion() {
    return gZenUIManager.motion;
  }

  function animate(...args) {
    return getMotion().animate(...args);
  }

  function parseXUL(xul) {
    return window.MozXULElement.parseXULToFragment(xul);
  }

  /**
   * Aki: small interactions on the start stage. The crystal tilts toward the
   * pointer with a moving highlight, the button is magnetic, the title
   * re-scrambles on hover, and Enter starts. All undone when the stage ends.
   */
  function initAkiWelcomeInteractions() {
    const browser = document.getElementById("browser");
    const crystal = document.getElementById("aki-welcome-crystal");
    const button = document.getElementById("zen-welcome-start-button");
    const title = document.getElementById("zen-welcome-title");
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const onMove = event => {
      const rect = browser.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      if (crystal && !reduce) {
        crystal.style.setProperty("--aki-ry", `${(nx * 28).toFixed(2)}deg`);
        crystal.style.setProperty("--aki-rx", `${(-ny * 28).toFixed(2)}deg`);
      }
      crystal?.style.setProperty("--aki-sx", `${(50 + nx * 90).toFixed(1)}%`);
      crystal?.style.setProperty("--aki-sy", `${(40 + ny * 90).toFixed(1)}%`);
      crystal?.style.setProperty("--aki-bx", `${(50 - nx * 120).toFixed(1)}%`);
      if (button && !reduce) {
        const b = button.getBoundingClientRect();
        const dx = event.clientX - (b.left + b.width / 2);
        const dy = event.clientY - (b.top + b.height / 2);
        const pull = Math.max(0, 1 - Math.hypot(dx, dy) / 140);
        button.style.translate = `${(dx * 0.25 * pull).toFixed(1)}px ${(dy * 0.35 * pull).toFixed(1)}px`;
      }
    };
    const kGlyphs = kAkiGlyphs;
    let lastScramble = 0;
    const onTitleEnter = () => {
      const now = performance.now();
      if (reduce || now - lastScramble < 1200) {
        return;
      }
      lastScramble = now;
      const chars = [...title.querySelectorAll(".zen-welcome-char")];
      chars.forEach((el, i) => {
        el.dataset.akiChar ??= el.textContent;
        const until = now + 220 + i * 40;
        const spin = t => {
          if (t >= until || !el.isConnected) {
            el.textContent = el.dataset.akiChar;
            el.classList.remove("aki-scramble");
            return;
          }
          el.textContent = kGlyphs[(Math.random() * kGlyphs.length) | 0];
          el.classList.add("aki-scramble");
          window.requestAnimationFrame(spin);
        };
        window.requestAnimationFrame(spin);
      });
    };
    const onKey = event => {
      if (
        event.key === "Enter" &&
        !event.repeat &&
        document.getElementById("zen-welcome-start")
      ) {
        button?.click();
      }
    };
    // Liquid fill blooms from where the pointer enters or leaves the button.
    const setFillOrigin = event => {
      const b = button.getBoundingClientRect();
      button.style.setProperty("--aki-px", `${event.clientX - b.left}px`);
      button.style.setProperty("--aki-py", `${event.clientY - b.top}px`);
    };
    button?.addEventListener("pointerenter", setFillOrigin);
    button?.addEventListener("pointerleave", setFillOrigin);
    browser.addEventListener("pointermove", onMove);
    title?.addEventListener("pointerenter", onTitleEnter);
    window.addEventListener("keydown", onKey);
    // Undone by the start handler in animateInitialStage().
    return () => {
      browser.removeEventListener("pointermove", onMove);
      title?.removeEventListener("pointerenter", onTitleEnter);
      window.removeEventListener("keydown", onKey);
    };
  }

  let gAkiStopWelcomeInteractions = null;

  const kAkiGlyphs = "\u2593\u2591\u2592/\\<>_-=+*#~";

  function akiReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /**
   * Aki: the "logo to corner" exit. Title letters lift away and blur, the
   * button fades, then the crystal glides to the small logo in the top-left
   * corner, shrinks into it and the corner logo pops back. Uses the Web
   * Animations API directly so the crystal's own tilt transform is the start.
   */
  async function akiLogoToCorner() {
    const crystal = document.getElementById("aki-welcome-crystal");
    const corner = document.querySelector(".aki-welcome-mini-logo");
    const easeIn = "cubic-bezier(.6,0,.8,.2)";
    const chars = [
      ...document.querySelectorAll("#zen-welcome-title .zen-welcome-char"),
    ];
    if (akiReducedMotion() || !crystal || !corner) {
      await animate(
        "#aki-welcome-glass",
        { opacity: [1, 0] },
        { duration: 0.2 }
      );
      return;
    }
    chars.forEach((el, i) =>
      el.animate(
        [
          { opacity: 1 },
          { opacity: 0, transform: "translateY(-18px)", filter: "blur(6px)" },
        ],
        { duration: 320, delay: i * 16, easing: easeIn, fill: "forwards" }
      )
    );
    for (const el of document.querySelectorAll(
      "#aki-welcome-kicker, #aki-welcome-key, #zen-welcome-start-button"
    )) {
      el.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.94)" }], {
        duration: 240,
        easing: easeIn,
        fill: "forwards",
      });
    }
    const from = crystal.getBoundingClientRect();
    const to = corner.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    // The mark inside the crystal is ~46% of its width.
    const k = to.width / (from.width * 0.46);
    const start = getComputedStyle(crystal).transform;
    crystal.style.animation = "none";
    crystal.style.transition = "none";
    corner.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 160,
      fill: "forwards",
    });
    const fly = crystal.animate(
      [
        { transform: start === "none" ? "none" : start },
        {
          transform: `translate(${dx * 0.55}px, ${dy * 0.55}px) scale(${(1 + k) / 2.2}) rotate(-6deg)`,
          offset: 0.55,
        },
        { transform: `translate(${dx}px, ${dy}px) scale(${k})` },
      ],
      {
        duration: 720,
        delay: 180,
        easing: "cubic-bezier(.55,0,.15,1)",
        fill: "forwards",
      }
    );
    for (const sel of [
      ".aki-welcome-face",
      ".aki-welcome-edge",
      ".aki-welcome-spec",
    ]) {
      crystal.querySelector(sel)?.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 380,
        delay: 420,
        fill: "forwards",
      });
    }
    document
      .getElementById("aki-welcome-splash")
      ?.animate([{ opacity: 1 }, { opacity: 0.45 }], {
        duration: 900,
        fill: "forwards",
      });
    await fly.finished;
    corner.getAnimations().forEach(a => a.cancel());
    corner.animate(
      [
        { opacity: 0, transform: "scale(1.4)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: 380, easing: "cubic-bezier(.3,1.6,.4,1)" }
    );
    await crystal.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 160,
      fill: "forwards",
    }).finished;
  }

  /** Aki: re-type a heading from glyphs, like the welcome title. */
  function akiDecode(el) {
    const text = el.textContent;
    if (!text || akiReducedMotion()) {
      return;
    }
    el.removeAttribute("data-l10n-id");
    el.setAttribute("aria-label", text);
    el.replaceChildren(
      ...[...text].map(c => {
        const span = document.createElement("span");
        span.className = "aki-glyph";
        span.textContent = c === " " ? "\u00a0" : "";
        return span;
      })
    );
    const cells = [...el.children];
    const t0 = performance.now();
    const tick = now => {
      let done = true;
      cells.forEach((cell, i) => {
        if (text[i] === " ") {
          return;
        }
        if (now >= t0 + 120 + i * 26) {
          cell.textContent = text[i];
          cell.classList.remove("aki-scramble");
        } else {
          done = false;
          if (now >= t0 + i * 10) {
            cell.textContent =
              kAkiGlyphs[(Math.random() * kAkiGlyphs.length) | 0];
            cell.classList.add("aki-scramble");
          }
        }
      });
      if (!done && el.isConnected) {
        window.requestAnimationFrame(tick);
      } else if (done) {
        // Back to plain text so selection and a11y read normally.
        el.textContent = text;
      }
    };
    window.requestAnimationFrame(tick);
  }

  function initializeZenWelcome() {
    document.documentElement.setAttribute("zen-welcome-stage", "true");
    const XUL = `
      <html:canvas id="aki-welcome-splash"></html:canvas>
      <html:div id="zen-welcome">
        <html:div id="aki-welcome-dawnline"></html:div>
        <html:div class="aki-welcome-corner aki-welcome-tl">
          <html:div class="aki-welcome-mini-logo"></html:div>
          <html:span>aki</html:span>
        </html:div>
        <html:div class="aki-welcome-corner aki-welcome-tr" id="aki-welcome-step">01</html:div>
        <html:div class="aki-welcome-corner aki-welcome-bl">
          <html:span class="aki-welcome-dot"></html:span>
          <html:span data-l10n-id="aki-welcome-private"></html:span>
        </html:div>
        <html:div id="zen-welcome-start">
          <html:div id="aki-welcome-glass">
            <html:div id="aki-welcome-crystal">
              <html:div class="aki-welcome-edge"></html:div>
              <html:div class="aki-welcome-face"></html:div>
              <html:div id="aki-welcome-logo"></html:div>
              <html:div class="aki-welcome-spec"></html:div>
            </html:div>
            <html:h1 id="zen-welcome-title"></html:h1>
            <html:p id="aki-welcome-kicker" data-l10n-id="aki-welcome-kicker"></html:p>
            <html:button id="zen-welcome-start-button" class="aki-welcome-cta">
              <html:span class="aki-cta-fill"></html:span>
              <html:span class="aki-cta-shine"></html:span>
              <html:span class="aki-cta-label" data-l10n-id="aki-welcome-get-started"></html:span>
              <html:span class="aki-cta-icon"></html:span>
            </html:button>
            <html:p id="aki-welcome-key" data-l10n-id="aki-welcome-press-enter"></html:p>
          </html:div>
        </html:div>
        <html:div id="zen-welcome-pages">
          <html:div id="zen-welcome-page-sidebar">
            <html:button id="zen-welcome-back" data-l10n-id="zen-welcome-back"></html:button>
            <html:div id="zen-welcome-page-sidebar-content"></html:div>
            <html:div id="zen-welcome-page-sidebar-buttons"></html:div>
          </html:div>
          <html:div id="zen-welcome-page-content"></html:div>
        </html:div>
      </html:div>
    `;
    document.getElementById("browser").appendChild(parseXUL(XUL));
    // Aki: a WebGL dawn-ink splash cursor on white, behind a clear glass
    // card, replaces Zen's background video. See src/aki/welcome/.
    // Windows turns on prefers-reduced-motion whenever "Animation effects" is
    // off, which is common on laptops; skipping the splash then left a plain
    // white page. The ink only moves where the user moves the pointer, so we
    // keep it under reduced motion and just calm it down (less swirl, shorter
    // trail, no click bursts).
    try {
      const calm = akiReducedMotion();
      Services.scriptloader.loadSubScript(
        "chrome://browser/content/aki/aki-splash.js",
        window
      );
      window.gAkiStopWelcomeSplash = window.AkiSplash.start(
        document.getElementById("aki-welcome-splash"),
        {
          target: document.getElementById("browser"),
          colors: ["#FF9688", "#EE7FC0", "#AA7DE6"],
          rainbow: false,
          theme: "light",
          intensity: 0.7,
          size: 0.9,
          swirl: calm ? 1 : 4,
          trail: calm ? 0.8 : 1.2,
          clickSplash: !calm,
          intro: true,
        }
      );
    } catch (e) {
      console.error("Aki: welcome splash failed to start", e);
    }
    gAkiStopWelcomeInteractions = initAkiWelcomeInteractions();
    window.MozXULElement.insertFTLIfNeeded("browser/zen-welcome.ftl");
    window.MozXULElement.insertFTLIfNeeded("browser/migrationWizard.ftl");
    window.MozXULElement.insertFTLIfNeeded("browser/zen-migration.ftl");
  }

  var _iconToData = {};

  async function getIconData(iconURL) {
    if (_iconToData[iconURL]) {
      return _iconToData[iconURL];
    }
    const response = await fetch(iconURL);
    if (!response.ok) {
      console.error(`Failed to fetch icon: ${iconURL}`);
      return null;
    }
    const blob = await response.blob();
    const reader = new FileReader();
    const data = await new Promise(resolve => {
      reader.onloadend = () => {
        const base64Data = reader.result.split(",")[1];
        _iconToData[iconURL] = `data:${blob.type};base64,${base64Data}`;
        resolve(_iconToData[iconURL]);
      };
      reader.readAsDataURL(blob);
    });
    return data;
  }

  function createIconWrapper(url) {
    const iconWrapper = document.createElement("div");
    iconWrapper.className = "engine-icon-wrapper";
    const iconBackdrop = document.createElement("img");
    iconBackdrop.className = "engine-icon-backdrop";
    const icon = document.createElement("img");
    icon.className = "engine-icon";
    icon.width = icon.height = 40;
    if (url) {
      icon.src = url;
      iconBackdrop.src = url;
    }
    iconWrapper.append(iconBackdrop, icon);
    return iconWrapper;
  }

  function createOption({ id, group, checked, l10n, text, extra }) {
    const label = document.createElement("label");
    label.className = "zen-welcome-option";
    label.setAttribute("for", id);
    const input = document.createElement("input");
    input.type = "radio";
    input.id = id;
    input.name = group;
    input.checked = !!checked;
    label.appendChild(input);
    const radio = document.createElement("span");
    radio.className = "zen-welcome-option-radio no-squircles";
    label.appendChild(radio);
    if (extra) {
      label.appendChild(extra);
    }
    const labelText = document.createElement("span");
    labelText.className = "zen-welcome-option-label";
    if (l10n) {
      document.l10n.setAttributes(labelText, l10n);
    } else {
      labelText.textContent = text;
    }
    label.appendChild(labelText);
    return label;
  }

  function removeVideoBackground() {
    // Aki: the background is the splash canvas, not a video.
    const splash = document.getElementById("aki-welcome-splash");
    if (!splash) {
      return;
    }
    animate(splash, { opacity: 0 }, { duration: 0.6, ease: "easeOut" }).then(
      () => {
        window.gAkiStopWelcomeSplash?.();
        splash.remove();
      }
    );
  }

  const kSpring = { type: "spring", bounce: 0.35, visualDuration: 0.35 };
  const kExit = { duration: 0.12, ease: "easeIn" };
  const kFade = { duration: 0.25, ease: "easeOut" };

  class nsZenWelcomePages {
    #index = -1;
    #pages;
    #content = null;
    #renderToken = 0;
    #buttonsToken = 0;
    #finished = false;

    constructor(pages) {
      this.#pages = pages;
      this.init();
      this.next();
    }

    get textContainer() {
      return document.getElementById("zen-welcome-page-sidebar-content");
    }

    get contentContainer() {
      return document.getElementById("zen-welcome-page-content");
    }

    get buttonsContainer() {
      return document.getElementById("zen-welcome-page-sidebar-buttons");
    }

    get backButton() {
      return document.getElementById("zen-welcome-back");
    }

    get currentPage() {
      return this.#pages[this.#index];
    }

    get content() {
      return this.#content;
    }

    #onKey = event => {
      // Aki: Enter moves on, unless a control has focus and handles it.
      if (
        event.key !== "Enter" ||
        event.repeat ||
        event.target.closest?.("button, input, label, select, textarea")
      ) {
        return;
      }
      this.buttonsContainer.querySelector(".primary")?.click();
    };

    #onPointerDown = event => {
      // Aki: the dawn fill of an option blooms from where it was pressed.
      const option = event.target.closest?.(".zen-welcome-option");
      if (!option) {
        return;
      }
      const rect = option.getBoundingClientRect();
      option.style.setProperty("--aki-px", `${event.clientX - rect.left}px`);
      option.style.setProperty("--aki-py", `${event.clientY - rect.top}px`);
    };

    init() {
      document.getElementById("zen-welcome-start").remove();
      const pages = document.getElementById("zen-welcome-pages");
      pages.style.display = "flex";
      animate(pages, { opacity: [0, 1] }, { ...kFade, duration: 0.45 });
      this.backButton.addEventListener("click", () => this.back());
      window.addEventListener("keydown", this.#onKey);
      pages.addEventListener("pointerdown", this.#onPointerDown);
    }

    #updateProgress(index) {
      const total = this.#pages.length + 1;
      const pad = n => String(n).padStart(2, "0");
      const step = document.getElementById("aki-welcome-step");
      if (step) {
        step.textContent = `${pad(Math.min(index + 2, total))} / ${pad(total)}`;
      }
      document
        .getElementById("zen-welcome")
        ?.style.setProperty(
          "--aki-progress",
          `${Math.min(100, ((index + 1) / this.#pages.length) * 100).toFixed(1)}%`
        );
    }

    next() {
      this.currentPage?.commit?.(this.#content);
      this.#show(this.#index + 1, 1);
    }

    back() {
      if (this.#index <= 0) {
        return;
      }
      this.#show(this.#index - 1, -1);
    }

    #show(index, direction) {
      const previous = this.currentPage;
      while (this.#pages[index]?.skip?.()) {
        index += direction;
      }
      if (index < 0) {
        return;
      }
      this.#index = index;
      const page = this.currentPage;
      if (!page) {
        this.finish();
        return;
      }
      previous?.leave?.();
      this.#exit(this.textContainer, { x: [0, -80 * direction] });
      this.#exit(this.contentContainer, {});
      this.backButton.toggleAttribute("disabled", index === 0);
      this.#updateProgress(index);
      this.updateButtons();
      this.#renderText(page, direction);
      this.#renderContent(page);
    }

    #exit(container, keyframes) {
      for (const element of container.children) {
        if (element.hasAttribute("exiting")) {
          continue;
        }
        element.setAttribute("exiting", "");
        animate(element, { opacity: [1, 0], ...keyframes }, kExit).then(() =>
          element.remove()
        );
      }
    }

    async #renderText(page, direction) {
      const token = ++this.#renderToken;
      const text = document.createElement("div");
      text.className = "zen-welcome-text";
      const title = document.createElement("h1");
      document.l10n.setAttributes(title, page.title);
      text.appendChild(title);
      for (const id of page.descriptions ?? []) {
        const p = document.createElement("p");
        document.l10n.setAttributes(p, id);
        text.appendChild(p);
      }
      await document.l10n.translateFragment(text);
      if (token !== this.#renderToken) {
        return;
      }
      this.textContainer.appendChild(text);
      // Aki: the heading re-types itself from glyphs; text rises in softly.
      akiDecode(title);
      animate(
        [...text.children],
        { opacity: [0, 1], y: [10 * direction, 0] },
        {
          ...kSpring,
          bounce: 0.2,
          visualDuration: 0.4,
          delay: getMotion().stagger(0.04),
        }
      );
    }

    #renderContent(page) {
      const content = document.createElement("div");
      content.className = "zen-welcome-page";
      if (page.id) {
        content.setAttribute("page", page.id);
      }
      page.render(content, this);
      this.contentContainer.appendChild(content);
      this.#content = content;
      animate(content, { opacity: [0, 1] }, kFade);
    }

    async updateButtons() {
      const token = ++this.#buttonsToken;
      const fragment = document.createDocumentFragment();
      for (const button of this.currentPage.buttons) {
        const element = document.createElement("button");
        element.className = button.primary
          ? "zen-big-accent-button primary"
          : "zen-big-accent-button";
        if (button.primary) {
          // Aki: the same liquid-glass pill as "Get started".
          element.classList.add("aki-welcome-cta");
          const fill = document.createElement("span");
          fill.className = "aki-cta-fill";
          const label = document.createElement("span");
          label.className = "aki-cta-label";
          document.l10n.setAttributes(label, button.l10n);
          const icon = document.createElement("span");
          icon.className = "aki-cta-icon";
          element.append(fill, label, icon);
          const setOrigin = event => {
            const rect = element.getBoundingClientRect();
            element.style.setProperty(
              "--aki-px",
              `${event.clientX - rect.left}px`
            );
            element.style.setProperty(
              "--aki-py",
              `${event.clientY - rect.top}px`
            );
          };
          element.addEventListener("pointerenter", setOrigin);
          element.addEventListener("pointerleave", setOrigin);
        } else {
          document.l10n.setAttributes(element, button.l10n);
        }
        element.addEventListener("click", () => {
          // Aki: one activation per page. A double-click used to advance
          // twice, which skipped a page or ran finish() twice (two
          // "aki basics" folders, essentials pinned twice).
          if (token !== this.#buttonsToken || this.#finished) {
            return;
          }
          if (button.onclick?.(this) !== false) {
            ++this.#buttonsToken;
            this.next();
          }
        });
        fragment.appendChild(element);
      }
      await document.l10n.translateFragment(fragment);
      if (token === this.#buttonsToken) {
        this.buttonsContainer.replaceChildren(fragment);
      }
    }

    async finish() {
      if (this.#finished) {
        return;
      }
      this.#finished = true;
      window.removeEventListener("keydown", this.#onKey);
      removeVideoBackground();
      ++this.#buttonsToken;
      this.buttonsContainer.replaceChildren();
      this.backButton.toggleAttribute("disabled", true);
      gZenWorkspaces.reorganizeTabsAfterWelcome();
      const promises = [this.#applyChoices()];
      await animate("#zen-welcome", { opacity: [1, 0] });
      this.contentContainer.remove();
      await Promise.all(promises);
      _iconToData = undefined; // Unload icon data
      document.getElementById("zen-welcome").remove();
      document.documentElement.removeAttribute("zen-welcome-stage");
      unlockWindowSize();
      for (const element of document.getElementById("browser").children) {
        if (kZenElementsToIgnore.includes(element.id)) {
          continue;
        }
        element.style.opacity = 0;
        element.style.removeProperty("display");
      }
      window.requestAnimationFrame(() => {
        window.dispatchEvent(new window.Event("resize")); // To recalculate the layout
      });
      gZenFolders.relayoutCollapsedFolders();
      let elementsToIgnore = kZenElementsToIgnore
        .map(id => `#${id}`)
        .join(", ");
      await animate(`#browser > *:not(${elementsToIgnore})`, {
        opacity: [0, 1],
      });
      _adBlocker = undefined;
    }

    async #applyChoices() {
      // Aki: seed the profile (essentials + the one "aki basics" folder) ONCE
      // per profile. The welcome screen legitimately replays on a
      // kAkiWelcomeVersion bump or when always-show is on, and
      // finish() -> #applyChoices() runs on every replay; without this guard
      // each replay added another "aki basics" folder (CEO bug: three
      // folders). The #finished guard is per-window only, so it does not cover
      // relaunches. Set the flag before any await so a re-entrant call can't
      // double-seed.
      const kSeededPref = "aki.welcome.seeded";
      if (Services.prefs.getBoolPref(kSeededPref, false)) {
        return;
      }
      Services.prefs.setBoolPref(kSeededPref, true);
      await this.#pinEssentials();
      let tabsToGroup = [];
      if (!gBrowser.selectedTab.hasAttribute("zen-empty-tab")) {
        tabsToGroup.push(gBrowser.selectedTab);
      }
      // One folder, created once. Label/content copy ("aki basics", and whether
      // to add starter tabs) is pending Designer confirmation.
      gZenFolders.createFolder(tabsToGroup, {
        renameFolder: false,
        label: "aki basics",
      });
    }

    async #pinEssentials() {
      const apps = kEssentialApps.filter(app =>
        gChoices.essentials.has(app.url)
      );
      if (!apps.length) {
        return;
      }
      await PlacesUtils.history.insertMany(
        apps.map(app => ({
          url: app.url,
          visits: [{ transition: PlacesUtils.history.TRANSITIONS.TYPED }],
        }))
      );
      const { TabStateCache } = ChromeUtils.importESModule(
        "moz-src:///browser/components/sessionstore/TabStateCache.sys.mjs"
      );
      for (const app of apps) {
        const tab = window.gBrowser.addTrustedTab(app.url, {
          inBackground: true,
          createLazyBrowser: true,
        });
        const icon = await getIconData(
          `chrome://browser/content/zen-images/favicons/${app.icon}.svg`
        );
        // Update the persistent tab state cache with |tabData| information.
        TabStateCache.update(tab.linkedBrowser.permanentKey, {
          history: { entries: [{ url: app.url }], index: 0 },
          image: icon,
        });
        gBrowser.setIcon(tab, icon);
        tab.removeAttribute("pending"); // Make it appear loaded
        gZenPinnedTabManager.addToEssentials(tab);
      }
    }
  }

  class ZenSearchEngineStore {
    constructor() {
      this._engines = [];
    }

    async init() {
      const visibleEngines = await lazy.SearchService.getVisibleEngines();
      this.initSpecificEngine(visibleEngines);
    }

    getEngines() {
      return this._engines.filter(
        engine =>
          !(
            engine.name.toLowerCase().includes("wikipedia") ||
            engine.name.toLowerCase().includes("ebay")
          )
      );
    }

    initSpecificEngine(engines) {
      for (const engine of engines) {
        try {
          this._engines.push(this._cloneEngine(engine));
        } catch (e) {
          // Ignore engines that throw an exception when cloning.
          console.error(e);
        }
      }
    }

    getEngineByName(aName) {
      return this._engines.find(engine => engine.name == aName);
    }

    _cloneEngine(aEngine) {
      const clonedObj = {};

      for (const i of ["name", "alias", "_iconURI", "hidden"]) {
        clonedObj[i] = aEngine[i];
      }

      clonedObj.originalEngine = aEngine;

      return clonedObj;
    }

    async getDefaultEngine() {
      let engineName = await lazy.SearchService.getDefault();
      return this.getEngineByName(engineName._name);
    }

    async setDefaultEngine(engine) {
      await lazy.SearchService.setDefault(
        engine.originalEngine,
        lazy.SearchService.CHANGE_REASON.USER
      );
    }
  }

  const kNextButton = { l10n: "zen-generic-next", primary: true };

  const kDefaultBrandImage = "chrome://global/skin/icons/defaultFavicon.svg";

  /**
   * Browsers with data to import, most recently used first.
   *
   * @returns {Promise<object[]>} Sources with `key`, `name`, `image` and
   *   `profiles`, the browser's profiles (`{ id, name }`) or `[null]` for a
   *   browser without any.
   */
  async function getImportableBrowsers() {
    const l10n = new Localization([
      "branding/brand.ftl",
      "browser/migrationWizard.ftl",
      "browser/zen-migration.ftl",
    ]);
    const sources = [];
    await Promise.all(
      MigrationUtils.availableMigratorKeys.map(async key => {
        try {
          const migrator = await MigrationUtils.getMigrator(key);
          if (!migrator?.enabled) {
            return;
          }
          const hasPermissions = await migrator.hasPermissions();
          if (!hasPermissions && !(await migrator.canGetPermissions())) {
            return;
          }
          let profiles = hasPermissions
            ? await migrator.getSourceProfiles()
            : [null];
          if (Array.isArray(profiles) && !profiles.length) {
            return;
          }
          if (!Array.isArray(profiles)) {
            // Single profile browsers report no profile list.
            profiles = [null];
          }
          const nameId = migrator.constructor.displayNameL10nID;
          let displayName = nameId;
          try {
            displayName = (await l10n.formatValue(nameId)) || nameId;
          } catch {}
          const lastUsed = (await migrator.getLastUsedDate()).getTime();
          sources.push({
            key,
            name: displayName,
            image: migrator.constructor.brandImage || kDefaultBrandImage,
            lastUsed,
            profiles,
          });
        } catch (ex) {
          console.error(`Could not check the ${key} migrator`, ex);
        }
      })
    );
    return sources.sort((a, b) => b.lastUsed - a.lastUsed);
  }

  /**
   * A browser's card on the import page, followed by its profiles to pick
   * from when it has more than one.
   *
   * @param {object} source One of getImportableBrowsers' entries
   * @param {number} index Its position in the list
   */
  function createImportSource(source, index) {
    const container = document.createElement("div");
    container.className = "zen-welcome-import-source";
    const option = createOption({
      id: "zen-welcome-import-" + index,
      group: "zen-welcome-import",
      text: source.name,
      extra: createIconWrapper(source.image),
    });
    option.querySelector("input").dataset.sourceIndex = index;
    container.appendChild(option);
    if (source.profiles.length > 1) {
      const profiles = document.createElement("div");
      profiles.className = "zen-welcome-import-profiles";
      const list = document.createElement("div");
      list.className = "zen-welcome-import-profiles-list";
      source.profiles.forEach((profile, profileIndex) => {
        const row = document.createElement("label");
        row.className = "zen-welcome-import-profile";
        const input = document.createElement("input");
        input.type = "radio";
        input.name = `zen-welcome-import-profile-${index}`;
        input.value = profileIndex;
        input.checked = profileIndex === 0;
        const check = document.createElement("span");
        check.className = "zen-welcome-import-profile-check no-squircles";
        const text = document.createElement("span");
        text.className = "zen-welcome-import-profile-name";
        text.textContent = profile?.name || profile?.id || source.name;
        row.append(input, check, text);
        list.appendChild(row);
      });
      profiles.appendChild(list);
      container.appendChild(profiles);
    }
    return container;
  }

  function updateExpandedImportSource(content) {
    for (const source of content.querySelectorAll(
      ".zen-welcome-import-source"
    )) {
      source.toggleAttribute(
        "expanded",
        source.querySelector("input[name='zen-welcome-import']").checked
      );
    }
  }

  async function setDefaultBrowser() {
    const shellSvc =
      AppConstants.HAVE_SHELL_SERVICE && window.getShellService();
    if (!shellSvc) {
      return;
    }
    try {
      await shellSvc.setDefaultBrowser(false);
    } catch (ex) {
      console.error(ex);
    }
  }

  function getWelcomePages() {
    return [
      {
        id: "import",
        title: "zen-welcome-import-title",
        descriptions: ["zen-welcome-import-description"],
        buttons: [kNextButton],
        async render(content) {
          content.appendChild(
            createOption({
              id: "zen-welcome-import-no",
              group: "zen-welcome-import",
              l10n: "zen-welcome-import-no",
              checked: true,
            })
          );
          const sources = await getImportableBrowsers();
          if (!content.isConnected) {
            return;
          }
          content.importSources = sources;
          sources.forEach((source, index) => {
            content.appendChild(createImportSource(source, index));
          });
          content.addEventListener("change", event => {
            if (event.target.name === "zen-welcome-import") {
              updateExpandedImportSource(content);
            }
          });
          updateExpandedImportSource(content);
        },
        commit(content) {
          const checked = content.querySelector(
            "input[name='zen-welcome-import']:checked"
          );
          const source = content.importSources?.[checked?.dataset.sourceIndex];
          if (!source) {
            return;
          }
          const profileIndex =
            checked
              .closest(".zen-welcome-import-source")
              .querySelector("input[type='radio'][value]:checked")?.value ?? 0;
          const profile = source.profiles[profileIndex];
          MigrationUtils.showMigrationWizard(window, {
            entrypoint: MigrationUtils.MIGRATION_ENTRYPOINTS.FIRSTRUN,
            isStartupMigration: true,
            migratorKey: source.key,
            profileId: profile?.id,
          });
        },
      },
      {
        id: "colors",
        title: "zen-welcome-workspace-colors-title",
        descriptions: ["zen-welcome-workspace-colors-description"],
        buttons: [kNextButton],
        render(content) {
          // Aki: the dawn ink stays behind every setup step; it is removed
          // in finish() instead of here.
          const anchor = document.createElement("div");
          anchor.id = "zen-welcome-workspace-colors-anchor";
          content.appendChild(anchor);
          const panel = gZenThemePicker.panel;
          panel.setAttribute("noautohide", "true");
          panel.setAttribute("consumeoutsideclicks", "false");
          panel.setAttribute("nonnative", "");
          panel.addEventListener(
            "popupshowing",
            () => {
              const panelRect = panel.getBoundingClientRect();
              // 20 is the shadow width * 2
              anchor.style.height =
                panelRect.height -
                (AppConstants.platform == "macosx" ? -90 : 20) +
                "px";
              anchor.style.width = panelRect.width - 20 + "px";
            },
            { once: true }
          );
          PanelMultiView.openPopup(panel, anchor, { position: "overlap" });
        },
        leave() {
          const panel = gZenThemePicker.panel;
          panel.removeAttribute("noautohide");
          panel.removeAttribute("consumeoutsideclicks");
          panel.removeAttribute("nonnative");
          animate(panel, { opacity: [1, 0] }, kExit).then(() => {
            panel.hidePopup();
            panel.removeAttribute("style");
          });
        },
      },
      {
        id: "search",
        title: "zen-welcome-default-search-title",
        descriptions: ["zen-welcome-default-search-description"],
        buttons: [kNextButton],
        async render(content) {
          const engineStore = new ZenSearchEngineStore();
          await engineStore.init();
          const defaultEngine = await lazy.SearchService.getDefault();
          for (const engine of engineStore.getEngines()) {
            const iconWrapper = createIconWrapper();
            engine.originalEngine.getIconURL(96).then(url => {
              for (const img of iconWrapper.children) {
                img.src = url;
              }
            });
            const option = createOption({
              id: "zen-welcome-engine-" + engine.name.replace(/\s+/g, "-"),
              group: "zen-welcome-search-engine",
              text: engine.name,
              checked: engine.name === defaultEngine.name,
              extra: iconWrapper,
            });
            option
              .querySelector("input")
              .addEventListener("change", () =>
                engineStore.setDefaultEngine(engine)
              );
            content.appendChild(option);
          }
        },
      },
      {
        id: "block-ads",
        title: "zen-welcome-block-ads-title",
        descriptions: ["zen-welcome-block-ads-description"],
        buttons: [kNextButton],
        // Skip once we know there is nothing to switch (see canToggleAdBlocker).
        // While the lookup is still running, render() decides instead.
        skip() {
          return _adBlocker !== undefined && !canToggleAdBlocker();
        },
        async render(content, pages) {
          content.appendChild(
            createOption({
              id: "zen-welcome-block-ads-yes",
              group: "zen-welcome-block-ads",
              l10n: "zen-welcome-block-ads-yes",
              checked: gChoices.blockAds,
            })
          );
          content.appendChild(
            createOption({
              id: "zen-welcome-block-ads-no",
              group: "zen-welcome-block-ads",
              l10n: "zen-welcome-block-ads-no",
              checked: !gChoices.blockAds,
            })
          );
          // Shown only after choosing No: tracking protection still runs, so
          // "No" does not leave the user unprotected (honesty, strings-rc1).
          const noNote = document.createElement("p");
          noNote.className = "zen-welcome-note";
          document.l10n.setAttributes(noNote, "zen-welcome-block-ads-no-note");
          const yes = content.querySelector("#zen-welcome-block-ads-yes");
          const no = content.querySelector("#zen-welcome-block-ads-no");
          const syncNote = () => {
            noNote.hidden = !no.checked;
          };
          yes.addEventListener("change", syncNote);
          no.addEventListener("change", syncNote);
          syncNote();
          content.appendChild(noNote);
          // The lookup is warmed at startup, so this usually settled long ago.
          await fetchAdBlocker();
          if (!canToggleAdBlocker() && content.isConnected) {
            pages.next();
          }
        },
        commit(content) {
          gChoices.blockAds = content.querySelector(
            "#zen-welcome-block-ads-yes"
          ).checked;
          // NO really turns it off (it used to be ignored), YES turns it back on.
          if (canToggleAdBlocker()) {
            const change = gChoices.blockAds
              ? _adBlocker.enable()
              : _adBlocker.disable();
            change.catch(console.error);
          }
        },
      },
      {
        id: "essentials",
        title: "zen-welcome-essentials-title",
        descriptions: ["zen-welcome-essentials-description"],
        buttons: [
          kNextButton,
          {
            l10n: "zen-welcome-skip",
            onclick(pages) {
              for (const button of pages.content.querySelectorAll(
                ".zen-welcome-essential[selected]"
              )) {
                button.removeAttribute("selected");
              }
            },
          },
        ],
        render(content) {
          content.appendChild(
            parseXUL(`
              <html:div class="zen-welcome-mock-browser">
                <html:div class="zen-welcome-mock-browser-sidebar">
                  <html:div class="zen-welcome-mock-browser-dots">
                    <html:div class="no-squircles"></html:div>
                    <html:div class="no-squircles"></html:div>
                    <html:div class="no-squircles"></html:div>
                  </html:div>
                  <html:div id="zen-welcome-essentials"></html:div>
                  <html:div class="zen-welcome-mock-tab"></html:div>
                  <html:div class="zen-welcome-mock-tab"></html:div>
                </html:div>
              </html:div>
            `)
          );
          const grid = content.querySelector("#zen-welcome-essentials");
          for (const app of kEssentialApps) {
            const button = document.createElement("button");
            button.className = "zen-welcome-essential";
            button.dataset.url = app.url;
            button.style.setProperty(
              "--zen-welcome-app-icon",
              `url("chrome://browser/content/zen-images/favicons/${app.icon}.svg")`
            );
            button.style.setProperty("--zen-welcome-app-color", app.color);
            button.toggleAttribute(
              "selected",
              gChoices.essentials.has(app.url)
            );
            button.addEventListener("click", () => {
              button.toggleAttribute("selected");
            });
            grid.appendChild(button);
          }
        },
        commit(content) {
          gChoices.essentials = new Set(
            [
              ...content.querySelectorAll(".zen-welcome-essential[selected]"),
            ].map(button => button.dataset.url)
          );
        },
      },
      {
        id: "default-browser",
        title: "zen-welcome-default-browser-title",
        descriptions: ["zen-welcome-default-browser-description"],
        buttons: [kNextButton],
        render(content) {
          content.appendChild(
            createOption({
              id: "zen-welcome-set-default-browser",
              group: "zen-welcome-default-browser",
              l10n: "zen-welcome-set-default-browser",
              checked: gChoices.setDefaultBrowser,
            })
          );
          content.appendChild(
            createOption({
              id: "zen-welcome-dont-set-default-browser",
              group: "zen-welcome-default-browser",
              l10n: "zen-welcome-dont-set-default-browser",
              checked: !gChoices.setDefaultBrowser,
            })
          );
        },
        commit(content) {
          gChoices.setDefaultBrowser = content.querySelector(
            "#zen-welcome-set-default-browser"
          ).checked;
          if (gChoices.setDefaultBrowser) {
            setDefaultBrowser();
          }
        },
      },
      {
        id: "finish",
        title: "zen-welcome-start-browsing-title",
        descriptions: ["zen-welcome-start-browsing-description-1"],
        buttons: [{ l10n: "zen-welcome-start-browsing", primary: true }],
        render() {},
      },
    ];
  }

  async function animateInitialStage() {
    // Aki: listen for "Get started" before the intro animation runs. It used
    // to be attached only after the title finished animating, so an early
    // click or Enter tore down the stage interactions (Enter, tilt, magnet)
    // without starting anything, and the welcome then ignored Enter.
    const button = document.getElementById("zen-welcome-start-button");
    let started = false;
    button.addEventListener("click", async () => {
      if (started) {
        return;
      }
      started = true;
      gAkiStopWelcomeInteractions?.();
      gAkiStopWelcomeInteractions = null;
      try {
        await akiLogoToCorner();
      } catch (e) {
        console.error("Aki: welcome exit animation failed", e);
      }
      new nsZenWelcomePages(getWelcomePages());
    });
    const [title1, title2] = await document.l10n.formatValues([
      { id: "zen-welcome-title-line1" },
      { id: "zen-welcome-title-line2" },
    ]);
    const titleElement = document.getElementById("zen-welcome-title");
    for (const line of [title1, title2]) {
      const lineElement = document.createElement("span");
      for (const char of line) {
        if (char === " ") {
          lineElement.append(" ");
          continue;
        }
        const charElement = document.createElement("span");
        charElement.className = "zen-welcome-char";
        charElement.textContent = char;
        lineElement.appendChild(charElement);
      }
      titleElement.appendChild(lineElement);
    }
    const chars = titleElement.querySelectorAll(".zen-welcome-char");
    animate(
      "#aki-welcome-glass",
      { opacity: [0, 1], y: [24, 0], scale: [0.97, 1] },
      { type: "spring", bounce: 0.2, visualDuration: 0.7, delay: 0.3 }
    );
    await animate(
      chars,
      { opacity: [0, 1], y: [50, 0] },
      {
        delay: getMotion().stagger(0.035, { startDelay: 0.8 }),
        type: "spring",
        bounce: 0.3,
        visualDuration: 0.45,
      }
    );
    if (started) {
      return;
    }
    await animate(
      button,
      { opacity: [0, 1], y: [20, 0], filter: ["blur(2px)", "blur(0px)"] },
      {
        delay: 0.1,
        type: "spring",
        stiffness: 300,
        damping: 20,
        mass: 1.8,
      }
    );
  }

  const kSizeLockProperties = [
    "min-width",
    "max-width",
    "min-height",
    "max-height",
  ];

  function lockWindowSize(width, height) {
    const style = document.documentElement.style;
    style.setProperty("min-width", `${width}px`, "important");
    style.setProperty("max-width", `${width}px`, "important");
    style.setProperty("min-height", `${height}px`, "important");
    style.setProperty("max-height", `${height}px`, "important");
  }

  function unlockWindowSize() {
    const style = document.documentElement.style;
    for (const property of kSizeLockProperties) {
      style.removeProperty(property);
    }
  }

  function centerWindowOnScreen() {
    window.addEventListener(
      "MozAfterPaint",
      function () {
        const width = Math.min(1200, screen.availWidth);
        const height = Math.min(720, screen.availHeight);
        window.resizeTo(width, height);
        window.focus();
        const appWin = window.docShell.treeOwner
          .QueryInterface(Ci.nsIInterfaceRequestor)
          .getInterface(Ci.nsIAppWindow);
        appWin.rollupAllPopups();
        window.moveTo(
          screen.availLeft + (screen.availWidth - width) / 2,
          screen.availTop + (screen.availHeight - height) / 2
        );
        lockWindowSize(width, height);
      },
      { once: true }
    );
  }

  function startZenWelcome() {
    fetchAdBlocker();
    clearBrowserElements();
    centerWindowOnScreen();
    initializeZenWelcome();
    animateInitialStage();
  }

  startZenWelcome();
}
