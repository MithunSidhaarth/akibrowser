// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

fn main() {
    println!("cargo:rerun-if-changed=aki-setup.rc");
    println!("cargo:rerun-if-changed=aki-setup.manifest");
    println!("cargo:rerun-if-changed=../../configs/branding/release/firefox.ico");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") {
        embed_resource::compile("aki-setup.rc", embed_resource::NONE)
            .manifest_required()
            .unwrap();
    }
}
