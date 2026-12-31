# Tara widget page generator (owner: Dev 3)

Builds tara/v3/w-{focus,countdown,month,clock,system}.html from one shared shell.

    python gen.py .. focus countdown month clock system     # run from this folder

- shell.html: control bar, wallpapers, kit pane, helpers (spring, digit roll), ?bare=1 embed mode,
  the postMessage listener ({taraPhase, taraMode} from the parent frame only, allowlisted values).
- <name>.part: @@TITLE / @@DEF / @@BAR / @@SEGS / @@CSS / @@BODY / @@JS / @@NOTE sections for one widget.
- chk.mjs: contrast (worst case at the specular peak) + collision check. `node chk.mjs ..`; env ONLY, WALLS, TINT.
  The shared copy for other widgets is docs/upgrade/design/_tools/tara-widget-check.mjs.
- shoot.mjs: retakes the shots-w-*.png set. `node shoot.mjs ..`; env ONLY.

Edit the .part or shell here, then regenerate. Never hand-edit the w-*.html files: the next build overwrites them.
