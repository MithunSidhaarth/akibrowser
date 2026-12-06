// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

//! Aki setup ("Dawn Line"): a small borderless window that runs the full Aki
//! installer silently underneath and shows its real progress.
//! See tools/aki-setup/README.md.

#![cfg_attr(windows, windows_subsystem = "windows")]

mod logic;

#[cfg(windows)]
mod app;

#[cfg(windows)]
fn main() {
    app::run();
}

#[cfg(not(windows))]
fn main() {
    eprintln!("aki-setup runs on Windows. `cargo test` checks its logic on any OS.");
    std::process::exit(1);
}
