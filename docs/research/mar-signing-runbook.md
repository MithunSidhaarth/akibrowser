# Owner runbook: the Aki update signing key (plain language)

Written for: the CEO, who owns the signing key. No prior signing experience
assumed. This is the companion to `docs/research/mar-updates.md` (the full
plan). **Nothing here is wired up yet** — it is what you will do once we decide
to ship real background updates. Rule 4 in CLAUDE.md (the dead update URL) is
yours to change when the host is ready; don't change it before.

---

## 1. What this key is, in one line

An **update is a file (a "MAR") that replaces parts of Aki on a user's
machine.** Before Aki installs one, it checks that the file was **signed by our
private key.** Whoever holds that private key can push code to **every Aki
install in the world.** So this key is a master key. Treat it like the master
key to every user's computer, because that is what it is.

Two consequences, and they drive everything below:

- **The private key never touches the repo, CI, chat, or email.** It lives only
  on machines you control, encrypted.
- **Only the *public* half goes in the build** (so Aki can recognise your
  signature). Publishing the public half is safe and expected.

---

## 2. One time: make the key (offline, on your own machine)

Do this on a clean laptop that is not running a build and is not shared. You
need `openssl`, and our repo checked out. The helper already exists:
`scripts/mar_sign.sh`.

```sh
# from the repo root, on your machine (NOT in CI):
bash scripts/mar_sign.sh -g
```

This writes four files into `build/signing/`:

| File | What it is | Goes where |
|---|---|---|
| `private_key.pem` | **the master key** | **nowhere public.** Back it up encrypted (step 5). Never commit. |
| `cert.pem` | the certificate (text form) | stays on your machine with the key |
| `public_key.der` | the **public** half | **this one gets committed** to the repo |
| `env/…` | base64 copies for CI | **never commit** (only used if you ever choose CI signing) |

`.gitignore` already blocks `private_key.pem`, `cert.pem`, and `env/`. The only
file you deliberately commit is `public_key.der`. To be safe, before you commit,
run `git status` and confirm the only new/changed file under `build/signing/` is
`public_key.der`. If you see `private_key.pem` or `cert.pem` listed, stop and do
not commit — tell the team.

**Record the fingerprint** (a short ID of the public cert) so we can always
check the build embeds the right one:

```sh
openssl x509 -in build/signing/public_key.der -inform DER -noout -subject -fingerprint -sha256
```

Write that fingerprint down somewhere durable (not just the repo). CI's gate
(`tools/aki/qa/check-updater-cert.mjs`) checks the shipped updater against
exactly this committed `public_key.der`.

> **Decision for you (from the plan §2.2):** make **two** keys, not one — a
> primary and a spare, kept in two different safe places. If the primary is ever
> lost or exposed, the spare lets us recover without re-contacting every user.
> Today the helper copies the *same* cert into all slots; using a real spare is
> a small change the team will make once you decide to do it. Whether the
> updater accepts *either* key alone is **not yet tested** — the team will
> confirm before relying on the spare.

---

## 3. Putting the public half into the build

You don't do this part by hand. Once `public_key.der` is committed, the Windows
build step runs `scripts/mar_sign.sh -i`, which copies your public cert into the
updater so it recognises your signature. CI then runs the gate
(`check-updater-cert.mjs`): **if the build's updater does not carry your cert,
the build fails on purpose** — better a failed build than an update users can
never install. You will see that gate only when the build is started with
"ship_updates" turned on; it is off by default.

(Right now the shipped updater carries **Zen's** certs, not ours — confirmed by
inspecting a real build. That is why this step is required before any Aki update
can work.)

---

## 4. Each release: signing an update (about 10 minutes)

The recommended way keeps the key on your machine and off GitHub. Per release:

1. **CI builds the update files unsigned** and uploads them as a download
   (the complete MAR per platform, their SHA-512 hashes, and a draft
   `update.xml`). It also prints the commit and the run URL.
2. **You check what you're about to sign.** Confirm the commit and run URL are
   the release you intended. You are the human gate against a tampered build —
   if anything looks off, don't sign.
3. **You sign locally.** With the `signmar` tool (built by CI, downloadable) and
   the NSS database the helper sets up, the shape is:

   ```sh
   # one-time per machine: build the signing DB from your key
   #   (scripts/mar_sign.sh does this for CI; the team will give you a tiny
   #    wrapper so you run one command, not these by hand)
   signmar -d <nss-dir> -n mar_sig -s  input.mar  output.mar   # sign
   signmar -d <nss-dir> -n mar_sig -v  output.mar               # verify it
   ```

4. **Recompute the hashes** of the signed MARs and put them into `update.xml`
   (the team's generator does this; never hand-edit hashes).
5. **Publish:** upload the signed MARs and `update.xml` to the GitHub release.
   The update host serves `update.xml`; the MARs live on the release.
6. **Verify before announcing:** `scripts/mar_verify.sh` checks every MAR is
   signed with your cert and that the manifest's hash/size match. It must pass.

> A **fallback** exists (store the key as encrypted GitHub secrets so CI signs
> automatically) but it puts the master key on GitHub's servers, so we only do
> it **with your explicit yes**, inside a protected environment with a required
> approver. Offline signing above is the default.

---

## 5. Backups and recovery

- Keep the private key in **two** places you control, both **encrypted** (e.g.
  two hardware-encrypted USB drives, or an offline password manager). Never
  email it, never paste it in chat, never put it on a build machine.
- Once a year, do a 10-minute drill: restore the key from a backup and sign a
  throwaway MAR, to prove the backup works.
- **If the key is lost:** you can no longer sign updates; existing installs keep
  working but stop getting updates. Recovery = ship a new manual installer that
  bakes in a new cert, and users install it once. (This is why a spare key in
  step 2 is worth it.)
- **If the key is stolen:** treat as an emergency. Stop serving updates (step
  6), generate a new key, and ship a new manual installer with the new cert.

---

## 6. The "bad release" kill switch

If a release turns out broken, you don't need to touch anyone's machine. Replace
the hosted `update.xml` with an empty one:

```xml
<?xml version="1.0"?>
<updates></updates>
```

Now no one is offered the bad update. Then publish a fixed, newer version.
(There is **no downgrade** — you always move users *forward* to a fixed build,
never back.)

---

## 7. What needs your decision before any of this ships (summary)

1. **Generate the key(s) offline** (step 2) — and whether to keep a spare.
2. **The update host/domain** — a web address we control (e.g.
   `updates.akibrowser.tech`) to serve `update.xml`. This is the blocker;
   nothing ships without it.
3. **Signing method** — offline (recommended) vs CI secrets (weaker; needs your
   explicit yes).
4. **Change CLAUDE.md rule 4** (the dead URL) — yours to make, in the same
   change that points the build at the real host.

The team handles everything else (CI steps, the manifest generator, the tests).
