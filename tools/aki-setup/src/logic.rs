// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

//! Platform-neutral parts of Aki setup, kept here so they are unit tested on
//! any OS (`cargo test`).

#![cfg_attr(not(windows), allow(dead_code))]

use std::fs::File;
use std::io::{self, Read, Seek, SeekFrom, Write};
use std::path::{Path, PathBuf};

/// Folder name Aki installs into (the installer's BrandFullName).
pub const BRAND_DIR: &str = "AkiBrowser";
/// Main program inside the install folder (surfer.json binaryName).
pub const MAIN_EXE: &str = "aki.exe";

/// Trailer at the very end of aki-setup.exe, written by `wrap-installer.sh`:
/// `[setup app][full installer][installer_len u64 LE][core_bytes u64 LE][MAGIC]`.
pub const MAGIC: &[u8; 8] = b"AKISETUP";
pub const TRAILER_LEN: u64 = 24;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Payload {
    /// Where the full installer starts inside our own exe.
    pub offset: u64,
    /// Size of the full installer in bytes.
    pub len: u64,
    /// Uncompressed size of Aki's files (the installer's `core/` folder).
    /// Used to turn bytes written into a real progress figure. 0 = unknown.
    pub core_bytes: u64,
}

/// Reads the trailer of a wrapped setup exe. `None` if there is no payload
/// (a plain build of the app) or the trailer does not add up.
pub fn read_payload<R: Read + Seek>(r: &mut R) -> io::Result<Option<Payload>> {
    let total = r.seek(SeekFrom::End(0))?;
    if total < TRAILER_LEN {
        return Ok(None);
    }
    r.seek(SeekFrom::End(-(TRAILER_LEN as i64)))?;
    let mut t = [0u8; TRAILER_LEN as usize];
    r.read_exact(&mut t)?;
    if &t[16..24] != MAGIC {
        return Ok(None);
    }
    let len = u64::from_le_bytes(t[0..8].try_into().unwrap());
    let core_bytes = u64::from_le_bytes(t[8..16].try_into().unwrap());
    if len == 0 || len > total - TRAILER_LEN {
        return Ok(None);
    }
    Ok(Some(Payload { offset: total - TRAILER_LEN - len, len, core_bytes }))
}

/// Copies the embedded installer out of `exe` into `dest`.
pub fn extract_payload(exe: &Path, p: &Payload, dest: &Path) -> io::Result<()> {
    let mut src = File::open(exe)?;
    src.seek(SeekFrom::Start(p.offset))?;
    let mut out = File::create(dest)?;
    let copied = io::copy(&mut src.take(p.len), &mut out)?;
    out.flush()?;
    if copied != p.len {
        return Err(io::Error::new(io::ErrorKind::UnexpectedEof, "installer payload is cut short"));
    }
    Ok(())
}

/// The folder Aki really goes into for a folder the user picked. Mirrors the
/// NSIS guard (AkiSafeInstDir): a folder that already holds other things and
/// has no Aki in it gets an `AkiBrowser` subfolder, so Aki never lands loose
/// in a drive root or a user folder.
pub fn install_dir_for(picked: &Path) -> PathBuf {
    let has_aki = picked.join(MAIN_EXE).is_file();
    let non_empty = std::fs::read_dir(picked).map(|mut d| d.next().is_some()).unwrap_or(false);
    let already_named = picked
        .file_name()
        .map(|n| n.to_string_lossy().eq_ignore_ascii_case(BRAND_DIR))
        .unwrap_or(false);
    if has_aki || already_named {
        picked.to_path_buf()
    } else if non_empty || picked.parent().is_none() {
        picked.join(BRAND_DIR)
    } else {
        picked.to_path_buf()
    }
}

/// Total bytes of regular files under `dir` (0 if it does not exist).
/// Symlinks and junctions are not followed.
pub fn dir_bytes(dir: &Path) -> u64 {
    let mut total = 0u64;
    let mut stack = vec![dir.to_path_buf()];
    while let Some(d) = stack.pop() {
        let Ok(rd) = std::fs::read_dir(&d) else { continue };
        for e in rd.flatten() {
            let Ok(ft) = e.file_type() else { continue };
            if ft.is_symlink() {
                continue;
            } else if ft.is_dir() {
                stack.push(e.path());
            } else if let Ok(m) = e.metadata() {
                total += m.len();
            }
        }
    }
    total
}

/// Progress from what is really happening, 0..=99. 100 is only sent when the
/// installer process has exited successfully.
///
/// - First the installer unpacks itself to a temp folder; nothing lands in the
///   install folder yet, so 0–12% follows time.
/// - Then files land in the install folder: 12–96% follows bytes written
///   against the known size of Aki's files.
/// - Reinstalls over an existing Aki (bytes already there) or an unknown size
///   fall back to a time curve.
pub fn progress(elapsed_s: f64, written: u64, baseline: u64, core_bytes: u64) -> f64 {
    let unpack = 12.0 * (1.0 - (-elapsed_s / 2.5).exp());
    let reinstall = core_bytes == 0 || baseline >= core_bytes / 2;
    let p = if reinstall {
        unpack.max(96.0 * (1.0 - (-elapsed_s / 12.0).exp()))
    } else {
        let new = written.saturating_sub(baseline) as f64;
        let copy = if new > 0.0 { 12.0 + 84.0 * (new / core_bytes as f64).min(1.0) } else { 0.0 };
        unpack.max(copy)
    };
    p.clamp(0.0, 96.0)
}

/// One step of the smoothed bar: never backwards, and when the real figure
/// stalls (registry, shortcuts after the copy) it creeps toward 99.
pub fn smooth(prev: f64, target: f64) -> f64 {
    if target > prev {
        target
    } else {
        (prev + (99.0 - prev) * 0.004).min(99.0)
    }
}

pub fn status_for(p: f64) -> &'static str {
    if p < 12.0 {
        "Unpacking Aki"
    } else if p < 80.0 {
        "Placing files"
    } else if p < 96.0 {
        "Adding shortcuts"
    } else {
        "Almost there"
    }
}

/// Quote one argument for an NSIS command line (`/InstallDirectoryPath=...`).
/// NSIS takes the rest of a quoted token verbatim; a path can't hold `"`.
pub fn nsis_arg(name: &str, value: &Path) -> String {
    let v = value.to_string_lossy();
    let v = v.trim_end_matches(['\\', '/']);
    format!("\"/{name}={v}\"")
}

/// Escapes a string for use inside a JS double-quoted literal.
pub fn js_str(s: &str) -> String {
    let mut out = String::with_capacity(s.len() + 2);
    out.push('"');
    for c in s.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '<' => out.push_str("\\u003c"),
            '\u{2028}' => out.push_str("\\u2028"),
            '\u{2029}' => out.push_str("\\u2029"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

pub fn base64(data: &[u8]) -> String {
    const T: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(data.len().div_ceil(3) * 4);
    for c in data.chunks(3) {
        let n = (c[0] as u32) << 16 | (*c.get(1).unwrap_or(&0) as u32) << 8 | *c.get(2).unwrap_or(&0) as u32;
        out.push(T[(n >> 18) as usize & 63] as char);
        out.push(T[(n >> 12) as usize & 63] as char);
        out.push(if c.len() > 1 { T[(n >> 6) as usize & 63] as char } else { '=' });
        out.push(if c.len() > 2 { T[n as usize & 63] as char } else { '=' });
    }
    out
}

/// The setup page with fonts and icon inlined (no network, no files).
pub fn page_html() -> String {
    include_str!("../ui/index.html")
        .replace("{{SPACE_GROTESK}}", &base64(include_bytes!("../ui/fonts/SpaceGrotesk.woff2")))
        .replace("{{JETBRAINS_MONO}}", &base64(include_bytes!("../ui/fonts/JetBrainsMono-Regular.woff2")))
        .replace("{{ICON}}", &base64(include_bytes!("../ui/aki-icon.png")))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;

    fn wrapped(app: &[u8], inst: &[u8], core: u64) -> Vec<u8> {
        let mut v = app.to_vec();
        v.extend_from_slice(inst);
        v.extend_from_slice(&(inst.len() as u64).to_le_bytes());
        v.extend_from_slice(&core.to_le_bytes());
        v.extend_from_slice(MAGIC);
        v
    }

    fn tmp(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("aki-setup-test-{}-{name}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).unwrap();
        d
    }

    #[test]
    fn payload_round_trip() {
        let v = wrapped(b"MZapp", b"INSTALLER", 1234);
        let p = read_payload(&mut Cursor::new(&v)).unwrap().unwrap();
        assert_eq!(p, Payload { offset: 5, len: 9, core_bytes: 1234 });
        assert_eq!(&v[p.offset as usize..(p.offset + p.len) as usize], b"INSTALLER");
    }

    #[test]
    fn no_payload_or_bad_trailer() {
        assert_eq!(read_payload(&mut Cursor::new(b"MZjust an app".to_vec())).unwrap(), None);
        assert_eq!(read_payload(&mut Cursor::new(b"tiny".to_vec())).unwrap(), None);
        let mut v = wrapped(b"MZ", b"X", 1);
        v[2 + 1] = 0xff; // installer_len now huge
        assert_eq!(read_payload(&mut Cursor::new(&v)).unwrap(), None);
    }

    #[test]
    fn extract_writes_exact_installer() {
        let d = tmp("extract");
        let exe = d.join("setup.exe");
        std::fs::write(&exe, wrapped(b"MZapp", b"FULL-INSTALLER", 7)).unwrap();
        let p = read_payload(&mut File::open(&exe).unwrap()).unwrap().unwrap();
        let out = d.join("inner.exe");
        extract_payload(&exe, &p, &out).unwrap();
        assert_eq!(std::fs::read(&out).unwrap(), b"FULL-INSTALLER");
    }

    #[test]
    fn install_dir_rules() {
        let d = tmp("dirs");
        // New folder that does not exist yet: used as is.
        assert_eq!(install_dir_for(&d.join("Apps").join("Aki")), d.join("Apps").join("Aki"));
        // Empty folder: used as is.
        std::fs::create_dir_all(d.join("empty")).unwrap();
        assert_eq!(install_dir_for(&d.join("empty")), d.join("empty"));
        // Folder full of other things (a user folder, Downloads...): subfolder.
        std::fs::create_dir_all(d.join("full")).unwrap();
        std::fs::write(d.join("full").join("notes.txt"), b"x").unwrap();
        assert_eq!(install_dir_for(&d.join("full")), d.join("full").join(BRAND_DIR));
        // Existing Aki install: reinstall in place.
        std::fs::create_dir_all(d.join("old")).unwrap();
        std::fs::write(d.join("old").join(MAIN_EXE), b"x").unwrap();
        std::fs::write(d.join("old").join("xul.dll"), b"x").unwrap();
        assert_eq!(install_dir_for(&d.join("old")), d.join("old"));
        // A leftover "AkiBrowser" folder from a failed install: no nesting.
        std::fs::create_dir_all(d.join("x").join(BRAND_DIR)).unwrap();
        std::fs::write(d.join("x").join(BRAND_DIR).join("partial.dll"), b"x").unwrap();
        assert_eq!(install_dir_for(&d.join("x").join(BRAND_DIR)), d.join("x").join(BRAND_DIR));
        // A drive root (no parent) always gets the subfolder.
        assert_eq!(install_dir_for(Path::new("/")), Path::new("/").join(BRAND_DIR));
    }

    #[test]
    fn dir_bytes_counts_nested_files() {
        let d = tmp("bytes");
        std::fs::create_dir_all(d.join("a/b")).unwrap();
        std::fs::write(d.join("x"), vec![0u8; 10]).unwrap();
        std::fs::write(d.join("a/b/y"), vec![0u8; 32]).unwrap();
        assert_eq!(dir_bytes(&d), 42);
        assert_eq!(dir_bytes(&d.join("missing")), 0);
    }

    #[test]
    fn progress_is_real_and_bounded() {
        let core = 250_000_000;
        // Unpacking: time only, stays under 12%.
        assert!(progress(1.0, 0, 0, core) < 12.0);
        assert!(progress(60.0, 0, 0, core) <= 12.0);
        // Half the files written: about halfway through the copy band.
        let half = progress(10.0, core / 2, 0, core);
        assert!((half - 54.0).abs() < 0.5, "{half}");
        // Everything written: capped below 100 until the process exits.
        assert_eq!(progress(20.0, core * 2, 0, core), 96.0);
        // Reinstall (files already there) or unknown size: time curve, capped.
        assert!(progress(5.0, core, core, core) > 12.0);
        assert!(progress(600.0, core, core, core) <= 96.0);
        assert!(progress(5.0, 0, 0, 0) > 0.0);
        // Monotonic over time with a steady copy.
        let mut last = 0.0;
        for i in 0..200 {
            let p = smooth(last, progress(i as f64 * 0.15, (i as u64) * core / 150, 0, core));
            assert!(p >= last && p <= 99.0);
            last = p;
        }
    }

    #[test]
    fn smooth_never_goes_back_and_never_hits_100() {
        assert_eq!(smooth(50.0, 60.0), 60.0);
        assert!(smooth(60.0, 40.0) > 60.0);
        let mut p = 96.0;
        for _ in 0..100_000 {
            p = smooth(p, 0.0);
        }
        assert!(p <= 99.0);
    }

    #[test]
    fn quoting() {
        assert_eq!(
            nsis_arg("InstallDirectoryPath", Path::new("C:\\Program Files\\AkiBrowser\\")),
            "\"/InstallDirectoryPath=C:\\Program Files\\AkiBrowser\""
        );
        assert_eq!(js_str("a\"b\\c\n</script>"), "\"a\\\"b\\\\c\\n\\u003c/script>\"");
    }

    #[test]
    fn base64_matches_known_values() {
        assert_eq!(base64(b""), "");
        assert_eq!(base64(b"f"), "Zg==");
        assert_eq!(base64(b"fo"), "Zm8=");
        assert_eq!(base64(b"foo"), "Zm9v");
        assert_eq!(base64(b"foobar"), "Zm9vYmFy");
    }

    #[test]
    fn page_has_everything_inlined() {
        let html = page_html();
        assert!(!html.contains("{{"), "a placeholder was left in the page");
        assert!(html.contains("data:font/woff2;base64,d09GMg")); // "wOF2"
        assert!(html.contains("data:image/png;base64,iVBORw0KGgo"));
        for bad in ["src=\"http", "url(http", "href=\"http"] {
            assert!(!html.contains(bad), "page must not load anything from the network");
        }
    }
}
