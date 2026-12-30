# Tara: does Slint 1.19.1 fall back to a system font for Kannada, Devanagari, Tamil, Telugu?

Written for: Dev 1 and Dev 3. Date: 2026-12-31. Branch `research/tara-release`. Not run: I have not built Tara.
Tags: **[V]** read in source today. **[D]** memory. Paths are under `C:\Users\Mithun Sidhaarth AM\.cargo\registry\src\index.crates.io-1949cf8c6b5b557f\`.

## Answer first

**By the source: yes.** On Windows, Slint 1.19.1 asks DirectWrite's own system font fallback for a font that covers each script, per text segment. It does not hard-code Nirmala UI or Segoe UI. Whether the machine then returns Nirmala UI for Kannada, Devanagari, Tamil and Telugu is Windows behaviour, which I believe is the case but did **not** observe **[D]**. So: expect it to work, and run the test below to prove it.

Why: the chain is Slint, then parley, then fontique's DirectWrite backend, then `IDWriteFontFallback::MapCharacters`.

## The chain, with file:line [V]

1. **Slint builds the family list**: the requested family, then `FALLBACK_FAMILIES` (SystemUi, SansSerif). `i-slint-core-1.19.1/graphics.rs:139` and `i-slint-core-1.19.1/textlayout/sharedparley/shaping.rs:93-109`.
2. **Parley sets a per-script fallback key for each segment**: `parley-0.12.0/src/shape/mod.rs:311` calls `self.query.set_fallbacks(fontique::FallbackKey::new(segment.script, options.language.as_ref()))`. So a Kannada run is looked up as script `Knda`.
3. **Fontique's Windows backend answers that key** with DirectWrite: `fontique-0.12.0/src/backend/dwrite.rs:114-123` (`fn fallback`). Its comment says DirectWrite has no "default font for a script" call, so it passes a **sample string of the script** (`key.script().sample()`) and asks which family DirectWrite would use.
4. **That question is `MapCharacters`**: `dwrite.rs:198-229` (`family_name_for_text`), with the call at about line 215. It uses the system font fallback (`GetSystemFontFallback`, `dwrite.rs:149-151`) and returns the family name of the mapped font.
5. **Script samples exist for all four scripts**: `fontique-0.12.0/src/script.rs:79` (Deva), `:142` (Knda), `:240` (Taml), `:246` (Telu).
6. **Skia only draws**: `i-slint-renderer-skia-1.19.1` loads the chosen typeface from the data fontique gives it; I found no family matching there (checked by the earlier source pass at `internal/renderers/skia/font_cache.rs`, v1.19.1 on GitHub).

For reference, fontique's Windows defaults are SystemUi = "Segoe UI" and SansSerif = "Arial" (`dwrite.rs:37`), which do not cover these scripts **[D]**. The per-script step above is what rescues them.

**Not verified:** (a) what `MapCharacters` returns on a real Windows 10/11 machine (Nirmala UI is documented by Microsoft as bundled with those scripts, source: learn.microsoft.com Nirmala UI page, read earlier); (b) that the fallback result is used when the *first* family in the list exists but lacks the glyph (parley's selection order is documented in the code I skimmed, not traced end to end); (c) vertical metrics: Indic scripts are tall, so line height may clip.

## The exact test (needs a Windows build)

Tara lists apps from the Start menu (`scan_apps`, `src/platform/windows.rs`), so a Start-menu shortcut with an Indic name is a real end-to-end test. Run this in PowerShell on the **test machine** (it creates five shortcuts to Notepad in your own Start menu; delete them afterwards):

```powershell
$dir = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\TaraFontTest'
New-Item -ItemType Directory -Force $dir | Out-Null
$sh = New-Object -ComObject WScript.Shell
$names = @(
  'ಕನ್ನಡ ಪರೀಕ್ಷೆ',        # Kannada
  'हिन्दी जाँच',            # Devanagari (Hindi)
  'தமிழ் சோதனை',          # Tamil
  'తెలుగు పరీక్ష',         # Telugu
  'Notes ಕನ್ನಡ mixed'      # Latin + Kannada in one label
)
foreach ($n in $names) {
  $lnk = $sh.CreateShortcut((Join-Path $dir "$n.lnk"))
  $lnk.TargetPath = "$env:WINDIR\System32\notepad.exe"
  $lnk.Save()
}
# Cleanup later: Remove-Item -Recurse "$dir"
```

If the file is saved without a UTF-8 BOM, Windows PowerShell 5.1 can mangle the names. Save the script as UTF-8 **with** BOM, or run it in PowerShell 7.

Then: start Tara, let it rescan, and also make a custom group named `ಕನ್ನಡ` in Customize (the name goes into `config.json`, UTF-8).

**Check at 100% and 150% DPI, dark and light looks, in all four layouts:**

| Where | Pass | Fail |
|---|---|---|
| Tile label under each icon | Letters are the real script shapes, readable, with conjuncts joined (e.g. ಕ್ಯಾ) | Empty boxes (tofu), blanks, or question marks |
| Search: type `ಕನ್ನಡ` (paste it) | Search box shows the letters and the app is found | Box shows tofu, or no result (search may lowercase or split on non-ASCII; `src/search.rs` is untested for this) |
| Folder title for the custom `ಕನ್ನಡ` group | Readable | Tofu or clipped |
| Mixed label `Notes ಕನ್ನಡ mixed` | Latin stays in Tara's font (Geist); only the Kannada part changes font | The whole label switches font, or Latin glyphs change shape |
| Vertical fit | Tall marks (Kannada, Telugu) are not cut at top or bottom of the label or the search field | Marks clipped or touching the next line |

**Verdict rule:** all five rows pass on all four scripts means the fallback works and no embedded Indic font is needed. Any tofu means: add `font-family` fallback naming `Nirmala UI` in the Slint text styles, rebuild and retest; if still tofu, embed a Noto Indic face (size cost, **not measured**; payload cap is 1.5 MB).

Record: Windows build number, DPI, and a screenshot of each row. A pass on one machine is not proof for others: also try one Windows 10 machine if Windows 10 is ever to be claimed (it is not claimed now).
