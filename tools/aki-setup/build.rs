// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

/// The release version in surfer.json. The first "displayVersion" is the release
/// brand's; the twilight one comes after it.
fn aki_version() -> String {
    let json = std::fs::read_to_string("../../surfer.json").expect("surfer.json not found");
    let rest = json.split("\"displayVersion\"").nth(1).expect("no displayVersion in surfer.json");
    let v = rest.split('"').nth(1).unwrap_or_default();
    assert!(
        v.split('.').count() == 3 && v.split('.').all(|n| n.parse::<u16>().is_ok()),
        "displayVersion {v:?} in surfer.json is not like 2.0.1"
    );
    v.to_string()
}

fn main() {
    println!("cargo:rerun-if-changed=../../surfer.json");
    println!("cargo:rerun-if-changed=aki-setup.rc");
    println!("cargo:rerun-if-changed=aki-setup.manifest");
    println!("cargo:rerun-if-changed=../../configs/branding/release/firefox.ico");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") {
        let version = aki_version();
        let macros = [
            format!("AKI_VERSION={version}"),
            format!("AKI_VERSION_COMMAS={},0", version.replace('.', ",")),
        ];
        embed_resource::compile("aki-setup.rc", &macros)
            .manifest_required()
            .unwrap();
    }
}
