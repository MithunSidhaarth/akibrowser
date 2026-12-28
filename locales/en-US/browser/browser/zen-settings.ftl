# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.

zen-settings-window-title =
    .title = Settings

zen-settings-window-restart-note = Takes effect after restarting { -brand-short-name }

## Sidebar

zen-settings-window-pane-general = General
zen-settings-window-pane-appearance = Appearance
zen-settings-window-pane-tabs = Tabs
zen-settings-window-pane-containers = Containers
zen-settings-window-pane-links = Links
zen-settings-window-pane-search = Search
zen-settings-window-pane-language = Language
zen-settings-window-pane-shortcuts = Shortcuts
zen-settings-window-pane-advanced = Advanced
zen-settings-window-filter =
    .placeholder = Search
zen-settings-window-filter-results = Search Results
zen-settings-window-filter-no-results = No settings match your search.
zen-settings-window-filter-more = Search in More Settings
zen-settings-window-link-privacy = Privacy & Security
zen-settings-window-link-passwords = Passwords & Autofill
zen-settings-window-link-permissions = Permissions
zen-settings-window-link-accessibility = Accessibility
zen-settings-window-link-mods = Mods
zen-settings-window-link-more = More Settings
zen-settings-window-link-donate = Donate
zen-settings-window-link-about = About { -brand-short-name }

## General

zen-settings-window-default-browser = { -brand-short-name } works best as your default browser
zen-settings-window-default-browser-button = Set { -brand-short-name } as Default
zen-settings-window-startup-header = Startup
zen-settings-window-launch-on-login = Open { -brand-short-name } automatically when your computer starts up
zen-settings-window-restore-session = Open previous windows and tabs
zen-settings-window-continue-where-left-off = Continue where you left off
zen-settings-window-check-default-browser = Always check if { -brand-short-name } is your default browser
zen-settings-window-downloads-header = Downloads
zen-settings-window-download-location = Download location
zen-settings-window-download-location-other =
    .label = Other…
zen-settings-window-download-location-ask =
    .label = Ask every time
zen-settings-window-download-location-picker = Choose Download Folder

zen-settings-window-updates-header = Updates
zen-settings-window-update-version = Version { $version }
zen-settings-window-update-check = Check for Updates…
zen-settings-window-update-history = Update history
zen-settings-window-update-history-button = Show…

aki-settings-update-check = Check for new versions
aki-settings-update-check-description = Once a day, Aki asks GitHub whether a newer release exists. It never downloads or installs on its own — you get a quiet badge and a link. Turn this off to stop the check.

## Appearance

zen-settings-window-layout-header = Layout
zen-settings-window-layout = Toolbar layout
zen-settings-window-layout-single = Single toolbar
zen-settings-window-layout-multiple = Multiple toolbars
zen-settings-window-layout-collapsed = Collapsed sidebar
zen-settings-window-tabs-right = Show tabs on the right
zen-settings-window-newtab-button = Show the new tab button in the tab list
zen-settings-window-newtab-button-top = Keep the new tab button above the tabs
zen-settings-window-backdrop-header = Window
zen-settings-window-backdrop = Window backdrop
zen-settings-window-backdrop-description = The material Windows draws behind { -brand-short-name }’s windows
zen-settings-window-backdrop-mica =
    .label = Mica
zen-settings-window-backdrop-mica-alt =
    .label = Mica Alt
zen-settings-window-backdrop-acrylic =
    .label = Acrylic

## Tabs

zen-settings-window-tabs-header = Behavior
zen-settings-window-tabs-links-in-tabs = Open links in tabs instead of new windows
zen-settings-window-tabs-switch-to-new = When opening links or media in a new tab, switch to it immediately
zen-settings-window-tabs-app-links-next-to-active = Open links from apps next to your active tab
zen-settings-window-tabs-recently-used-on-close = Go to the most recently used tab when closing a tab
zen-settings-window-tabs-close-on-back = Close a tab when going back with no history
zen-settings-window-tabs-warn-on-close = Ask before closing multiple tabs
zen-settings-window-tabs-warn-on-quit =
    { PLATFORM() ->
        [macos] Warn before quitting with ⌘Q
        [windows] Warn before quitting with Ctrl+Shift+Q
       *[other] Warn before quitting with Ctrl+Q
    }
zen-settings-window-ctrl-tab-header = Ctrl+Tab
zen-settings-window-tabs-ctrl-tab-recent = Cycle through tabs in recently used order
zen-settings-window-tabs-ctrl-tab-ignore-pending = Skip tabs that aren’t loaded
zen-settings-window-tabs-ctrl-tab-ignore-essentials = Skip Essentials
zen-settings-window-pinned-header = Pinned Tabs
zen-settings-window-pinned-restore = Restore pinned tabs to their pinned page on startup
zen-settings-window-pinned-separate-essentials = Keep separate Essentials for each container
zen-settings-window-spaces-header = Spaces
zen-settings-window-spaces-sync-pinned-only = Only sync pinned tabs between windows
zen-settings-window-spaces-force-container = Switch to the space where a container is set as default when opening container tabs
zen-settings-window-spaces-hide-default-container = Hide the container indicator for a space’s default container

## Containers

zen-settings-window-containers-description = Containers keep cookies and logins separate. Drag to reorder them.
zen-settings-window-containers-add = Add Container…
zen-settings-window-containers-edit =
    .title = Edit
zen-settings-window-containers-remove =
    .title = Remove
zen-settings-window-containers-remove-title = Remove this container?
# Variables:
#   $count (Number): number of tabs that will be closed
zen-settings-window-containers-remove-body =
    { $count ->
        [one] Removing this container closes { $count } container tab.
       *[other] Removing this container closes { $count } container tabs.
    }
zen-settings-window-containers-remove-confirm = Remove
zen-settings-window-containers-remove-cancel = Cancel

## Links

zen-settings-window-little-header = Little { -brand-short-name }
zen-settings-window-little-description = Little { -brand-short-name } is a smaller, simpler { -brand-short-name } window, perfect for links from other apps or temporary links you don’t want in the main { -brand-short-name } window.
zen-settings-window-little-global-shortcut = Open Little { -brand-short-name } with its shortcut from any app
# Variables:
#   $shortcut (String): the keyboard shortcut, e.g. ⌥⌘N
zen-settings-window-little-global-shortcut-key = Open Little { -brand-short-name } when I press { $shortcut } in any app
zen-settings-window-little-external-links = Links from other apps open in Little { -brand-short-name }
zen-settings-window-glance-header = Glance
zen-settings-window-glance-description = Glance opens a link in a preview on top of the current tab. It’s perfect for quick lookups.
zen-settings-window-glance-trigger = Open Glance when clicking on links with { $shortcut } held
zen-settings-window-glance-external-links = Open Glance when clicking on links to other sites
zen-settings-window-glance-external-links-note = This only affects Essentials and pinned tabs
zen-settings-window-space-routing = Choose where links open inside { -brand-short-name }.
zen-settings-window-space-routing-button = Space Routing…

## Search

zen-settings-window-search-engine = Default search engine
zen-settings-window-search-suggestions = Show search suggestions
zen-settings-window-search-suggestions-private = Show search suggestions in private windows
zen-settings-window-search-engines-header = Search Engines
zen-settings-window-search-engines-description = Type an engine’s keyword in the address bar to search with it. Turn an engine off to hide it from search.
zen-settings-window-search-keyword =
    .placeholder = Keyword
    .aria-label = Keyword
zen-settings-window-search-engine-remove =
    .title = Remove
zen-settings-window-search-add = Add Search Engine…
zen-settings-window-search-restore = Restore Defaults

## Language

zen-settings-window-language = { -brand-short-name } language
zen-settings-window-language-note = Changing it could make it easier for websites to track you.
zen-settings-window-language-more =
    .label = More Languages…
zen-settings-window-website-languages = Preferred languages for websites
zen-settings-window-website-languages-button = Choose…
zen-settings-window-translations-header = Translations
zen-settings-window-translations-enabled = Translate web pages
zen-settings-window-translations-offer = Offer to translate pages in other languages
zen-settings-window-translations-languages = Languages to always or never translate
zen-settings-window-translations-button = Translation Settings…
zen-settings-window-spelling-header = Spell check
zen-settings-window-spellcheck = Check your spelling as you type
zen-settings-window-dictionaries = Dictionaries
zen-settings-window-dictionaries-download = Download Dictionaries…

## Shortcuts

zen-settings-window-shortcuts-search =
    .placeholder = Type a feature name or shortcut
zen-settings-window-shortcuts-header = Keyboard Shortcuts
zen-settings-window-shortcuts-description = Select a shortcut, then click its keys to record new ones. Press Delete to remove it or Escape to cancel.
zen-settings-window-shortcuts-customized = Your Shortcuts
zen-settings-window-shortcuts-conflict =
    .aria-label = When a website uses the same shortcut
zen-settings-window-shortcuts-conflict-both =
    .label = Use Both
zen-settings-window-shortcuts-conflict-zen =
    .label = Prefer { -brand-short-name }
zen-settings-window-shortcuts-conflict-website =
    .label = Prefer Website
zen-settings-window-shortcuts-conflict-both-description = Press a shortcut once to use the website’s shortcut. Press it twice to use { -brand-short-name }’s shortcut.
zen-settings-window-shortcuts-conflict-zen-description = When a website uses the same shortcut, { -brand-short-name }’s shortcut always runs.
zen-settings-window-shortcuts-conflict-website-description = When a website uses the same shortcut, the website’s shortcut always runs.
zen-settings-window-shortcuts-conflict-reserved-description = { -brand-short-name } always runs this shortcut, so websites can’t take it over.
zen-settings-window-shortcuts-reset-one = Reset Shortcut to Default
zen-settings-window-shortcuts-more = •••
    .title = More
zen-settings-window-shortcuts-menu-remove =
    .label = Remove Shortcut
zen-settings-window-shortcuts-menu-reset-all =
    .label = Reset All Shortcuts
zen-settings-window-shortcuts-menu-extensions =
    .label = Extension Shortcuts…
zen-settings-window-shortcuts-unassigned = ---
zen-settings-window-shortcuts-recording = Press keys…
zen-settings-window-shortcuts-no-window = Open a { -brand-short-name } window to see and change its shortcuts.
zen-settings-window-shortcuts-no-results = No shortcuts match your search.

## Sync

zen-settings-window-sync-signed-out = Take { -brand-short-name } with you
zen-settings-window-sync-signed-out-description = Sign in to sync your spaces, bookmarks, passwords and more across devices.
zen-settings-window-sync-sign-in = Sign In…
zen-settings-window-sync-account-header = Account
zen-settings-window-sync-manage-account = Manage Account
zen-settings-window-sync-not-verified = This account needs to be verified
zen-settings-window-sync-login-failed = Sign in again to keep syncing
zen-settings-window-sync-sign-in-again = Sign In Again…
zen-settings-window-sync-header = Sync
zen-settings-window-sync-settings = Sync Settings…
zen-settings-window-dialog-done = Done
zen-settings-window-dialog-close =
    .title = Close
    .aria-label = Close
zen-settings-window-sync-off = Sync is turned off
zen-settings-window-sync-turn-on = Turn On Sync…
zen-settings-window-sync-status = Status
zen-settings-window-sync-status-syncing = Syncing…
zen-settings-window-sync-status-never = Not synced yet
zen-settings-window-sync-status-just-now = Updated just now
# Variables:
#   $date (Date): when the last sync finished
zen-settings-window-sync-status-date = Updated { DATETIME($date, dateStyle: "medium", timeStyle: "short") }
zen-settings-window-sync-now = Sync Now
zen-settings-window-sync-engine-spaces = Spaces
zen-settings-window-sync-spaces-unpinned = Include unpinned tabs
zen-settings-window-sync-spaces-unpinned-description = Also sync the regular tabs of each space, not just your pinned tabs and folders.
zen-settings-window-sync-engine-bookmarks = Bookmarks
zen-settings-window-sync-engine-history = History
zen-settings-window-sync-engine-tabs = Open tabs
zen-settings-window-sync-engine-passwords = Passwords
zen-settings-window-sync-engine-addons = Add-ons
zen-settings-window-sync-engine-prefs = Settings
zen-settings-window-sync-note = Synced data is end-to-end encrypted.
zen-settings-window-sync-connect-device = Connect Another Device…
zen-settings-window-sync-sign-out = Sign Out…
zen-settings-window-sync-more = More Sync Settings…

## Advanced

zen-settings-window-browsing-header = Browsing
zen-settings-window-smooth-scroll = Use smooth scrolling
zen-settings-window-autoscroll = Use autoscrolling
zen-settings-window-caret-browsing = Always use the cursor keys to navigate within pages
zen-settings-window-find-as-you-type = Search for text when you start typing
zen-settings-window-media-header = Media
zen-settings-window-drm = Play DRM-controlled content
zen-settings-window-pip-toggle = Show picture-in-picture video controls
zen-settings-window-pip-auto = Enable picture-in-picture when you leave a video tab
zen-settings-window-window-header = Window
zen-settings-window-haptic-feedback = Haptic feedback when reordering tabs
zen-settings-window-drag-from-content = Drag the window from the top of the page
zen-settings-window-compact-flash-popup = Briefly show the toolbar when switching tabs in compact mode
zen-settings-window-performance-header = Performance
zen-settings-window-more-settings = More Settings…

## Aki: Appearance → Start page

aki-settings-startpage-header = Start page
aki-settings-startpage = Start page theme
aki-settings-startpage-description = Shown on new tabs and the home page. Hover a theme to preview it.
aki-settings-startpage-newtab = Use the Aki start page for new tabs
aki-settings-mcp-header = AI assistant
aki-settings-mcp = Let an AI assistant change my start page
aki-settings-mcp-description = Off by default. When on, Aki runs a small local server (127.0.0.1 only) that an AI assistant can use to restyle your start page — and nothing else. It needs a one-time token you copy from here, and every change can be undone.
aki-settings-window-controls-mac = Mac-style window buttons
aki-settings-window-controls-autohide = Hide window buttons until you point at them
aki-settings-startpage-launchpad = Launchpad
aki-settings-startpage-quiet = Quiet
aki-settings-startpage-columns = Space columns
aki-settings-startpage-workbench = Workbench
aki-settings-ai-header = AI
aki-settings-ai-enabled = Turn on AI features — Ask this page, TL;DR, Recall, Tidy tabs, Screenshot & ask. Off by default. Nothing is sent anywhere until you ask.
aki-settings-ai-provider = Your AI
aki-settings-ai-provider-description = Screenshot & ask, Rewrite and "Send to" open this site in a new tab and fill in the message for you. You use your own login there, and nothing is sent until you press Enter.
aki-settings-ai-recall = Recall: remember pages I visit so I can find them in plain words (kept on this device, never in private windows)
aki-settings-ai-recall-clear-text = Forget every page Recall remembers
aki-settings-ai-recall-clear = Clear Recall
aki-settings-ai-recall-cleared = Cleared
aki-settings-media-header = Now playing
aki-settings-media-waveform = Show a moving bar graph and controls on tabs playing audio or video
aki-settings-media-pill = Show a now-playing pill in the address bar

## Aki v2 (src/aki/v2)
aki-settings-look-header = Look
aki-settings-look-line-icons = Use thin line icons in the toolbars
aki-settings-look-site-tint = Tint the sidebar with the current site's colour
aki-settings-v2-header = Aki tools and safety
aki-settings-dark = Dark everywhere
aki-settings-dark-description = Darken light pages that have no dark theme. Alt+Shift+D changes one site.
aki-settings-dark-system = Follow my system theme
aki-settings-dark-always = Always
aki-settings-dark-off = Off
aki-settings-perm = Camera, mic and location access lasts
aki-settings-perm-description = When you let a site remember access, Aki takes it back after this long.
aki-settings-perm-visit = Until I close Aki
aki-settings-perm-hour = One hour
aki-settings-perm-day = One day
aki-settings-perm-never = Until I remove it
aki-settings-v2-undo-text = Keep what I type in long text boxes for an hour, encrypted, so I can get it back
aki-settings-v2-snapshots = Take a snapshot of every space each evening
aki-settings-v2-deadlink = Offer an archived copy when a page is gone
aki-settings-v2-unwrap = Skip tracking redirects on links
aki-settings-v2-risky = Warn me about downloads that can run programs
aki-settings-v2-video-keys = Change video speed with S, D and R
aki-settings-v2-shelf = Show the Shelf when I drag something

# Aki v2 customization picker (Settings > Appearance). Copy from the Designer's
# v2-customize.html. Presets set every dial; editing one shows "edited: N".
aki-customize-lede = Presets set every dial below. Change one and the preset reads “edited”; nothing is lost.
aki-customize-presets-label =
    .aria-label = Presets
aki-customize-reset-all = Reset all
aki-customize-reset = Reset
# Rendered as a badge after the preset name, e.g. "Focus, edited: 1 change".
aki-customize-edited = , edited: { $count } { $count ->
    [one] change
   *[other] changes
  }

aki-customize-preset-quiet = Quiet
aki-customize-preset-quiet-tag = Default. Follows your system.
aki-customize-preset-focus = Focus
aki-customize-preset-focus-tag = Rail, compact, no blur.
aki-customize-preset-roomy = Roomy
aki-customize-preset-roomy-tag = Expanded, larger rows and text.
aki-customize-preset-high-contrast = High contrast
aki-customize-preset-high-contrast-tag = Sharp corners, ink accent.

aki-customize-group-look = Look
aki-customize-group-layout = Layout
aki-customize-group-window = Window

aki-customize-dial-theme = Theme
aki-customize-dial-theme-desc = Light, dark, or follow the system.
aki-customize-dial-accent = Accent
aki-customize-dial-accent-desc = Used for the focus ring and links.
aki-customize-dial-sidebar = Sidebar
aki-customize-dial-sidebar-desc = Rail or expanded.
aki-customize-dial-compact = Compact mode
aki-customize-dial-compact-desc = Hide the sidebar until you reach the edge.
aki-customize-dial-windowDots = Window dots
aki-customize-dial-windowDots-desc = Right, left, or hidden.
aki-customize-dial-corners = Corners
aki-customize-dial-corners-desc = 6, 10 or 14 px.
aki-customize-dial-blur = Blur
aki-customize-dial-blur-desc = Frosted sidebar. Off saves battery.

aki-customize-opt-theme-system = System
aki-customize-opt-theme-light = Light
aki-customize-opt-theme-dark = Dark
aki-customize-opt-sidebar-rail = Rail
aki-customize-opt-sidebar-expanded = Expanded
aki-customize-opt-windowDots-right = Right
aki-customize-opt-windowDots-left = Left
aki-customize-opt-windowDots-hidden = Hidden
aki-customize-opt-corners-sharp = Sharp
aki-customize-opt-corners-soft = Soft
aki-customize-opt-corners-round = Round

aki-customize-accent-coral = Coral
aki-customize-accent-pink = Pink
aki-customize-accent-violet = Violet
aki-customize-accent-cyan = Cyan
aki-customize-accent-moss = Moss
aki-customize-accent-graphite = Graphite
aki-customize-accent-ink = Ink
