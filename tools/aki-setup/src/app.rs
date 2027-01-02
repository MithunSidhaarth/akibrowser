// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

//! The Windows side: window, WebView2 page, and the silent install.

use crate::logic::*;
use std::ffi::OsStr;
use std::fs::File;
use std::os::windows::ffi::OsStrExt;
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};

use tao::dpi::LogicalSize;
use tao::event::{Event, StartCause, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy};
use tao::platform::windows::{IconExtWindows, WindowBuilderExtWindows, WindowExtWindows};
use tao::window::{Icon, Window, WindowBuilder};
use wry::{WebContext, WebView, WebViewBuilder};

use windows_sys::Win32::Foundation::{CloseHandle, GetLastError, ERROR_CANCELLED, HANDLE, WAIT_OBJECT_0};
use windows_sys::Win32::Graphics::Dwm::DwmSetWindowAttribute;
use windows_sys::Win32::System::Registry::{RegDeleteKeyValueW, RegSetKeyValueW, HKEY_CURRENT_USER, REG_DWORD};
use windows_sys::Win32::System::Threading::{GetExitCodeProcess, WaitForSingleObject, INFINITE};
use windows_sys::Win32::UI::Shell::{
    ShellExecuteExW, SEE_MASK_NOASYNC, SEE_MASK_NOCLOSEPROCESS, SHELLEXECUTEINFOW,
};
use windows_sys::Win32::UI::WindowsAndMessaging::{MessageBoxW, MB_ICONWARNING, MB_OK, SW_SHOWNORMAL};

const DWMWA_WINDOW_CORNER_PREFERENCE: u32 = 33;
const DWMWCP_ROUND: u32 = 2;
/// How often the install folder is measured while installing.
const POLL: Duration = Duration::from_millis(200);
/// Show the window even if the page never says it is ready.
const SHOW_TIMEOUT: Duration = Duration::from_secs(3);

/// Setup log: %TEMP%\aki-setup.log (kept after setup closes, for support).
fn log(msg: &str) {
    use std::io::Write;
    let path = std::env::temp_dir().join("aki-setup.log");
    if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(path) {
        let t = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);
        let _ = writeln!(f, "[{t}] {msg}");
    }
}

/// AKI_SETUP_SELFTEST=1 (CI on a Windows runner): no prompts; clicks Install
/// itself once the page is ready, then exits 0 when Aki is installed, 1 on an
/// install error, 3 if the setup window could not open, 4 on timeout.
fn selftest() -> bool {
    std::env::var_os("AKI_SETUP_SELFTEST").is_some()
}

fn exit_now(temp: &Path, code: i32) -> ! {
    log(&format!("exit {code}"));
    let _ = std::fs::remove_dir_all(temp);
    std::process::exit(code)
}

#[derive(Debug)]
enum Ev {
    Ipc(String),
    /// The full installer has been unpacked from our own exe (or not).
    Prepared(Result<PathBuf, String>),
    Progress(f64),
    Finished(Result<(), String>),
    /// The user said no to the Windows admin prompt.
    Declined,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Phase {
    Welcome,
    Installing,
    Done,
    Error,
}

struct App {
    window: Window,
    webview: WebView,
    proxy: EventLoopProxy<Ev>,
    phase: Phase,
    target: PathBuf,
    /// Unpacked full installer, once ready.
    installer: Option<Result<PathBuf, String>>,
    /// Install was clicked before unpacking finished.
    install_waiting: bool,
    /// The "check for new versions" switch.
    check_updates: bool,
    shown: bool,
    demo: bool,
    temp: PathBuf,
}

pub fn run() {
    let temp = std::env::temp_dir().join(format!("aki-setup-{}", std::process::id()));
    let _ = std::fs::create_dir_all(&temp);
    // AKI_SETUP_DEMO=1 runs the whole flow with a pretend install (no payload
    // needed, nothing is installed) for checking the look on a real machine.
    let demo = std::env::var_os("AKI_SETUP_DEMO").is_some();
    log(&format!("start {} demo={demo} selftest={}", env!("CARGO_PKG_VERSION"), selftest()));

    let event_loop = EventLoopBuilder::<Ev>::with_user_event().build();
    let proxy = event_loop.create_proxy();

    // Unpack the real installer straight away, so Install starts instantly.
    {
        let proxy = proxy.clone();
        let temp = temp.clone();
        std::thread::spawn(move || {
            let r = if demo { Ok(PathBuf::new()) } else { prepare(&temp) };
            let _ = proxy.send_event(Ev::Prepared(r));
        });
    }

    let icon = Icon::from_resource(1, None).ok();
    let window = WindowBuilder::new()
        .with_title("Aki Setup")
        .with_inner_size(LogicalSize::new(760.0, 480.0))
        .with_resizable(false)
        .with_decorations(false)
        .with_undecorated_shadow(true)
        .with_visible(false)
        .with_window_icon(icon.clone())
        .with_taskbar_icon(icon)
        .build(&event_loop)
        .expect("could not create the setup window");
    center(&window);
    round_corners(&window);

    // WebView2 keeps its profile in a data folder. Try a fresh one in temp,
    // then one in local app data, before giving up on the setup window.
    let mut data_dirs = vec![temp.join("webview")];
    if let Some(local) = std::env::var_os("LOCALAPPDATA") {
        data_dirs.push(PathBuf::from(local).join(BRAND_DIR).join("setup-webview"));
    }
    let mut webview = Err(wry::Error::MessageSender);
    let mut contexts = Vec::new();
    for dir in data_dirs {
        let _ = std::fs::create_dir_all(&dir);
        contexts.push(WebContext::new(Some(dir.clone())));
        let ctx = contexts.last_mut().unwrap();
        let ipc_proxy = proxy.clone();
        webview = WebViewBuilder::new_with_web_context(ctx)
            .with_html(page_html())
            .with_background_color((252, 251, 253, 255))
            .with_devtools(false)
            .with_hotkeys_zoom(false)
            .with_ipc_handler(move |req| {
                let _ = ipc_proxy.send_event(Ev::Ipc(req.body().clone()));
            })
            .build(&window);
        match &webview {
            Ok(_) => break,
            Err(e) => log(&format!("webview failed with data folder {}: {e:?}", dir.display())),
        }
    }

    let webview = match webview {
        Ok(w) => w,
        Err(e) => {
            // No usable WebView2 (rare: it ships with Windows 11 and current
            // Windows 10). Say why, then fall back to the classic installer.
            log(&format!("webview failed: {e:?}"));
            drop(window);
            if selftest() {
                exit_now(&temp, 3);
            }
            let text = format!(
                "Aki's setup window couldn't open, so the classic installer will run instead.\n\nReason: {e}\n\nDetails are in %TEMP%\\aki-setup.log."
            );
            let text = wide(OsStr::new(&text));
            let title = wide(OsStr::new("Aki Setup"));
            unsafe { MessageBoxW(std::ptr::null_mut(), text.as_ptr(), title.as_ptr(), MB_OK | MB_ICONWARNING) };
            classic_fallback(&temp, demo);
            let _ = std::fs::remove_dir_all(&temp);
            return;
        }
    };
    log("webview ok");

    let mut app = App {
        window,
        webview,
        proxy,
        phase: Phase::Welcome,
        target: default_target(),
        installer: None,
        install_waiting: false,
        check_updates: true,
        shown: false,
        demo,
        temp: temp.clone(),
    };
    let started = Instant::now();
    if selftest() {
        let temp = temp.clone();
        std::thread::spawn(move || {
            std::thread::sleep(Duration::from_secs(600));
            log("selftest timed out");
            exit_now(&temp, 4);
        });
    }

    event_loop.run(move |event, _, flow| {
        *flow = if app.shown { ControlFlow::Wait } else { ControlFlow::WaitUntil(started + SHOW_TIMEOUT) };
        match event {
            Event::NewEvents(StartCause::ResumeTimeReached { .. }) => {
                if !app.shown {
                    log("page did not report ready in time; showing the window anyway");
                }
                app.show_window();
            }
            Event::WindowEvent { event: WindowEvent::CloseRequested, .. } => {
                // The silent installer can't be stopped safely halfway.
                if app.phase != Phase::Installing {
                    *flow = ControlFlow::Exit;
                }
            }
            Event::UserEvent(ev) => {
                if app.handle(ev) {
                    *flow = ControlFlow::Exit;
                }
            }
            Event::LoopDestroyed => {
                let _ = std::fs::remove_dir_all(&temp);
            }
            _ => {}
        }
    });
}

impl App {
    /// Returns true when setup should close.
    fn handle(&mut self, ev: Ev) -> bool {
        match ev {
            Ev::Ipc(msg) => return self.on_ipc(&msg),
            Ev::Prepared(r) => {
                log(&format!("prepared: {:?}", r.as_ref().map(|p| p.display().to_string())));
                self.installer = Some(r);
                if self.install_waiting {
                    self.install_waiting = false;
                    self.start_install();
                }
            }
            Ev::Progress(p) => {
                if self.phase == Phase::Installing {
                    self.js(&format!("aki.progress({p:.2},{})", js_str(status_for(p))));
                }
            }
            Ev::Finished(Ok(())) => {
                log(&format!("installed into {}", self.target.display()));
                if !self.demo {
                    save_update_choice(self.check_updates);
                }
                self.phase = Phase::Done;
                self.js("aki.show('done',{sub:'Aki is installed.'})");
                self.selftest_exit(0);
            }
            Ev::Finished(Err(e)) => {
                log(&format!("install failed: {e}"));
                self.fail(&e);
                self.selftest_exit(1);
            }
            Ev::Declined => {
                log("admin prompt declined");
                self.selftest_exit(1);
                self.phase = Phase::Welcome;
                self.js(&format!(
                    "aki.show('welcome',{{sub:{}}})",
                    js_str("Windows needs your OK to install Aki.\nClick Install to try again.")
                ));
            }
        }
        false
    }

    fn on_ipc(&mut self, msg: &str) -> bool {
        if msg != "drag" {
            log(&format!("page: {msg}"));
        }
        match msg {
            "ready" => {
                self.js(&format!(
                    "aki.show('welcome',{{path:{},sub:''}})",
                    js_str(&self.target.display().to_string())
                ));
                self.show_window();
                if selftest() {
                    // Switch the update check off, so CI can see the choice is saved.
                    let _ = self.proxy.send_event(Ev::Ipc("updates-off".into()));
                    let _ = self.proxy.send_event(Ev::Ipc("install".into()));
                }
            }
            "install" if matches!(self.phase, Phase::Welcome | Phase::Error) => {
                self.phase = Phase::Installing;
                self.js("aki.show('installing',{sub:''})");
                match &self.installer {
                    None => self.install_waiting = true,
                    Some(_) => self.start_install(),
                }
            }
            "pick" if matches!(self.phase, Phase::Welcome | Phase::Error) => {
                let start = self.target.parent().map(Path::to_path_buf).unwrap_or_else(|| self.target.clone());
                let picked = rfd::FileDialog::new()
                    .set_title("Choose where to install Aki")
                    .set_directory(&start)
                    .set_parent(&self.window)
                    .pick_folder();
                if let Some(p) = picked {
                    self.target = install_dir_for(&p);
                    self.js(&format!(
                        "aki.show('welcome',{{path:{},sub:''}})",
                        js_str(&self.target.display().to_string())
                    ));
                }
            }
            "launch" if self.phase == Phase::Done => {
                if self.demo {
                    return true;
                }
                let exe = self.target.join(MAIN_EXE);
                // We run as the user (not elevated), so Aki does too.
                match std::process::Command::new(&exe).current_dir(&self.target).spawn() {
                    Ok(_) => return true,
                    Err(e) => {
                        let sub = format!("Aki is installed, but it didn't open ({e}).\nOpen it from the Start menu.");
                        self.js(&format!("aki.show('done',{{sub:{}}})", js_str(&sub)));
                    }
                }
            }
            "updates-on" => self.check_updates = true,
            "updates-off" => self.check_updates = false,
            // Explorer hands a web address to the default browser.
            "privacy" => {
                if let Err(e) = std::process::Command::new("explorer.exe").arg(PRIVACY_URL).spawn() {
                    log(&format!("couldn't open the privacy page: {e}"));
                }
            }
            "close" => return self.phase != Phase::Installing,
            "minimize" => self.window.set_minimized(true),
            "drag" => {
                let _ = self.window.drag_window();
            }
            _ => {}
        }
        false
    }

    fn start_install(&mut self) {
        let installer = match &self.installer {
            Some(Ok(p)) => p.clone(),
            Some(Err(e)) => return self.fail(&e.clone()),
            None => return,
        };
        let proxy = self.proxy.clone();
        let target = self.target.clone();
        let hwnd = self.window.hwnd() as isize;
        let demo = self.demo;
        std::thread::spawn(move || {
            let r = if demo { demo_install(&proxy) } else { install(&installer, &target, hwnd, &proxy) };
            let _ = proxy.send_event(r);
        });
    }

    /// In a self-test, leave the screen up a few seconds (for screenshots), then exit.
    fn selftest_exit(&self, code: i32) {
        if selftest() {
            let temp = self.temp.clone();
            std::thread::spawn(move || {
                std::thread::sleep(Duration::from_secs(4));
                exit_now(&temp, code);
            });
        }
    }

    fn fail(&mut self, e: &str) {
        self.phase = Phase::Error;
        self.js(&format!("aki.show('error',{{sub:{}}})", js_str(e)));
    }

    fn show_window(&mut self) {
        if !self.shown {
            self.shown = true;
            self.window.set_visible(true);
            self.window.set_focus();
        }
    }

    fn js(&self, code: &str) {
        let _ = self.webview.evaluate_script(code);
    }
}

/// Unpacks the full installer from the end of our own exe.
fn prepare(temp: &Path) -> Result<PathBuf, String> {
    let incomplete = || "This setup file is incomplete.\nDownload Aki again and run the new file.".to_string();
    let exe = std::env::current_exe().map_err(|_| incomplete())?;
    let payload = File::open(&exe)
        .and_then(|mut f| read_payload(&mut f))
        .map_err(|_| incomplete())?
        .ok_or_else(incomplete)?;
    let out = temp.join("AkiBrowser-Installer.exe");
    extract_payload(&exe, &payload, &out).map_err(|e| format!("Couldn't unpack Aki ({e}).\nCheck there's free space on your drive."))?;
    CORE_BYTES.store(payload.core_bytes, std::sync::atomic::Ordering::Relaxed);
    Ok(out)
}

static CORE_BYTES: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);

fn wide(s: &OsStr) -> Vec<u16> {
    s.encode_wide().chain(std::iter::once(0)).collect()
}

/// Starts `exe` with `params`; `verb` "runas" asks Windows for admin.
fn shell_execute(verb: &str, exe: &Path, params: &str, hwnd: isize) -> Result<HANDLE, u32> {
    let verb = wide(OsStr::new(verb));
    let file = wide(exe.as_os_str());
    let params = wide(OsStr::new(params));
    let dir = exe.parent().map(|d| wide(d.as_os_str()));
    let mut info: SHELLEXECUTEINFOW = unsafe { std::mem::zeroed() };
    info.cbSize = std::mem::size_of::<SHELLEXECUTEINFOW>() as u32;
    info.fMask = SEE_MASK_NOCLOSEPROCESS | SEE_MASK_NOASYNC;
    info.hwnd = hwnd as _;
    info.lpVerb = verb.as_ptr();
    info.lpFile = file.as_ptr();
    info.lpParameters = params.as_ptr();
    info.lpDirectory = dir.as_ref().map_or(std::ptr::null(), |d| d.as_ptr());
    info.nShow = SW_SHOWNORMAL;
    let ok = unsafe { ShellExecuteExW(&mut info) };
    if ok == 0 {
        return Err(unsafe { GetLastError() });
    }
    if info.hProcess.is_null() {
        return Err(0);
    }
    Ok(info.hProcess)
}

/// Leaves a "no update check" choice for Aki to pick up on its first start.
/// On means "nothing to change": an upgrade must not switch the check back on
/// for someone who turned it off in Aki's Settings.
fn save_update_choice(check: bool) {
    let key = wide(OsStr::new(CHOICE_KEY));
    let value = wide(OsStr::new(CHOICE_VALUE));
    let off = 0u32;
    let r = unsafe {
        if check {
            // Removes a choice left by an earlier run; "not found" is fine.
            RegDeleteKeyValueW(HKEY_CURRENT_USER, key.as_ptr(), value.as_ptr());
            0
        } else {
            let data = &off as *const u32 as *const _;
            RegSetKeyValueW(HKEY_CURRENT_USER, key.as_ptr(), value.as_ptr(), REG_DWORD, data, 4)
        }
    };
    log(&format!("update check {} (code {r})", if check { "on" } else { "off" }));
}

/// Runs the full installer silently into `target` and reports real progress.
fn install(installer: &Path, target: &Path, hwnd: isize, proxy: &EventLoopProxy<Ev>) -> Ev {
    let had_aki = target.join(MAIN_EXE).is_file();
    let params = format!("/S {}", nsis_arg("InstallDirectoryPath", target));
    let process = match shell_execute("runas", installer, &params, hwnd) {
        Ok(h) => h,
        Err(ERROR_CANCELLED) => return Ev::Declined,
        Err(code) => return Ev::Finished(Err(format!("Windows couldn't start the installer (error {code})."))),
    };

    let core = CORE_BYTES.load(std::sync::atomic::Ordering::Relaxed);
    let baseline = dir_bytes(target);
    let start = Instant::now();
    let mut shown = 0.0;
    loop {
        let r = unsafe { WaitForSingleObject(process, POLL.as_millis() as u32) };
        if r == WAIT_OBJECT_0 {
            break;
        }
        let target_p = progress(start.elapsed().as_secs_f64(), dir_bytes(target), baseline, core);
        shown = smooth(shown, target_p);
        let _ = proxy.send_event(Ev::Progress(shown));
    }
    let mut code: u32 = 1;
    unsafe {
        GetExitCodeProcess(process, &mut code);
        CloseHandle(process);
    }

    let has_aki = target.join(MAIN_EXE).is_file();
    if has_aki && (code == 0 || !had_aki) {
        Ev::Finished(Ok(()))
    } else if !has_aki {
        Ev::Finished(Err(format!(
            "Aki wasn't installed (code {code}).\nCheck there's free space, or choose another folder."
        )))
    } else {
        Ev::Finished(Err(format!("The installer stopped with code {code}.\nClick Try again.")))
    }
}

/// Pretend install for AKI_SETUP_DEMO: same timings as a real one.
fn demo_install(proxy: &EventLoopProxy<Ev>) -> Ev {
    let start = Instant::now();
    let core = 250_000_000u64;
    let mut shown = 0.0;
    while start.elapsed() < Duration::from_secs(14) {
        std::thread::sleep(POLL);
        let t = start.elapsed().as_secs_f64();
        let written = if t < 3.0 { 0 } else { ((t - 3.0) / 9.0 * core as f64) as u64 };
        shown = smooth(shown, progress(t, written, 0, core));
        let _ = proxy.send_event(Ev::Progress(shown));
    }
    Ev::Finished(Ok(()))
}

/// No WebView2: run the classic installer window and wait for it.
fn classic_fallback(temp: &Path, demo: bool) {
    if demo {
        return;
    }
    if let Ok(installer) = prepare(temp) {
        if let Ok(h) = shell_execute("open", &installer, "", 0) {
            unsafe {
                WaitForSingleObject(h, INFINITE);
                CloseHandle(h);
            }
        }
    }
}

fn default_target() -> PathBuf {
    let base = std::env::var_os("ProgramW6432")
        .or_else(|| std::env::var_os("ProgramFiles"))
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from(r"C:\Program Files"));
    base.join(BRAND_DIR)
}

fn center(window: &Window) {
    if let Some(m) = window.current_monitor() {
        let ms = m.size();
        let mp = m.position();
        let ws = window.outer_size();
        let x = mp.x + (ms.width as i32 - ws.width as i32) / 2;
        let y = mp.y + (ms.height as i32 - ws.height as i32) / 2;
        window.set_outer_position(tao::dpi::PhysicalPosition::new(x, y));
    }
}

/// Windows 11 rounds the corners; older Windows ignores this.
fn round_corners(window: &Window) {
    let pref = DWMWCP_ROUND;
    unsafe {
        DwmSetWindowAttribute(
            window.hwnd() as _,
            DWMWA_WINDOW_CORNER_PREFERENCE,
            &pref as *const u32 as *const _,
            std::mem::size_of::<u32>() as u32,
        );
    }
}
