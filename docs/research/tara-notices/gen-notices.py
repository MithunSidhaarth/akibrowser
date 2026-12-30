"""Build the crate section of THIRD-PARTY-NOTICES.txt for Tara.

Usage (from the Tara repo root, with the crates already downloaded):
    cargo metadata --format-version 1 --filter-platform x86_64-pc-windows-msvc > meta.json
    python -I gen-notices.py meta.json THIRD-PARTY-NOTICES-crates.txt

What it does: for every package in the Windows build graph (except Tara itself),
find the licence files shipped inside the crate (LICENSE*, COPYING*, UNLICENSE*),
group crates whose texts are byte-identical, and print each text once with the
crates that use it. Crates with no licence file are listed at the end so a human
can add the text (the SPDX id alone is not enough for MIT/BSD/Apache notices).
Replace with `cargo about` when it is installed; this is the no-install fallback.
"""
import json, os, re, sys, hashlib, collections

meta_path, out_path = sys.argv[1], sys.argv[2]
m = json.load(open(meta_path, encoding="utf-8"))
ids = {n["id"] for n in m["resolve"]["nodes"]}
pk = sorted((p for p in m["packages"] if p["id"] in ids and p["name"] != "tara"),
            key=lambda p: (p["name"], p["version"]))
pat = re.compile(r"^(licen[sc]e|copying|unlicense|notice)", re.I)
groups = collections.OrderedDict()   # sha -> (text, [crate labels])
missing = []
for p in pk:
    d = os.path.dirname(p["manifest_path"])
    label = f'{p["name"]} {p["version"]} ({p.get("license") or "no licence field"})'
    paths = [os.path.join(d, f) for f in sorted(os.listdir(d))
             if pat.match(f) and os.path.isfile(os.path.join(d, f))]
    ld = os.path.join(d, "LICENSES")          # REUSE-style crates (e.g. Slint) keep texts here
    if os.path.isdir(ld):
        paths += [os.path.join(ld, f) for f in sorted(os.listdir(ld))]
    if not paths:
        missing.append(label); continue
    for f in paths:
        t = open(f, encoding="utf-8", errors="replace").read().strip()
        groups.setdefault(hashlib.sha256(t.encode()).hexdigest(), (t, []))[1].append(label)
with open(out_path, "w", encoding="utf-8", newline="\n") as o:
    o.write(f"Third-party Rust crates in the Tara Windows build: {len(pk)} packages.\n")
    o.write(f"{len(groups)} distinct licence texts follow. Each lists the crates it applies to.\n\n")
    for i, (t, who) in enumerate(groups.values(), 1):
        o.write("=" * 72 + f"\nText {i} applies to:\n" + "".join(f"  - {w}\n" for w in sorted(set(who))))
        o.write("-" * 72 + "\n" + t + "\n\n")
    o.write("=" * 72 + "\nCrates with no licence file in the package (add text by hand):\n")
    o.write("".join(f"  - {w}\n" for w in missing) or "  (none)\n")
print(len(pk), "packages,", len(groups), "texts,", len(missing), "without a file")
