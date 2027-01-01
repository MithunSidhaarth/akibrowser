# csage: keep the conversation going when the account switches

Research only, no code. Written 2027-01-02. Read: csage `2d86b1e` (main, shallow clone) `docs/architecture.md`, `docs/session-mode.md`, `docs/auto-switch.md`, `src/csage/session.py`, `claude_locks.py`, `process_detection.py`, module docstrings of `autoswitch.py`. I did **not** open `credentials.py`, `oauth.py`, `macos_keychain.py` or any credential file, and ran nothing against real accounts. Claude Code facts come from code.claude.com (cli-reference, sessions, hooks, settings, env-vars, authentication, errors), read through a fetch helper; each is marked **stated** (page says so) or **unconfirmed**.

CEO's problem: "whenever the account is switched the agent loses context and has to re-login or continue in a copy."

## 1. Short answer

There are three different failures that look like one. Fixing the first removes the need for the other two.

1. **A live session is tied to the login that started it.** `csage switch` / `csage auto` rewrite the *default* login (credential + `oauthAccount` in `.claude.json`) under a session that is already open. Claude Code records which sign-in a session started with and refuses or asks when the login changes under it. csage's own doc says so (`auto-switch.md`, "Running alongside Claude Code"): "Claude Code can stop it with 'This session belongs to another account' until you answer". This is the **"continue in a copy"** symptom most likely: the prompt is a choice between carrying on under the new account and starting over. (**Unconfirmed** which options the dialog shows; the Claude Code docs I could reach do not mention the dialog. See section 6, item 1.)
2. **Two live copies of one refresh token.** A refresh token works once. If a `csage run` profile and the default login both hold account N, whichever refreshes first invalidates the other, and the loser shows "Login expired" and asks for `/login`. csage warns about this and allows it (`session-mode.md`, "Tokens"). This is the most likely cause of **"has to re-login"**. It needs no switch to happen except the switch that lands the default login on an account a profile is already running.
3. **Not a duplicate conversation: a parked file.** csage's shared `projects/` junction does not create copies (section 4). Its merge can *hide* the losing side of a diverged transcript in `history-conflicts/`.

**Recommended design (details in section 5):** stop swapping the login under a live session. Run every session through `csage run <N>` (per-session profile, shared history), and on a limit hit end that session cleanly and relaunch the **same session id** with `claude --resume <id>` under the next account's profile. Until that exists, the one-line mitigation csage already ships is `csage config set claude.disableAccountDialog true`, and the CEO can try it today.

## 2. What happens to a running session when the login is swapped

Facts from csage source/docs (**verified by reading**, not run):

- `_perform_switch` takes three locks in order (csage, Claude Code credential lock, Claude Code config lock), backs up the outgoing login, writes the target credential to the live store, replaces `oauthAccount` in `.claude.json`, records the slot. Rolled back on failure. (`architecture.md`, "A switch".)
- The locks copy Claude Code's `proper-lockfile` protocol: lock is a **directory**, `<config-home>/.oauth_refresh.lock` then `~/.claude.lock`, stale after 60 s, touched every 5 s. Purpose: a swap must not land inside a running Claude's "read, refresh over network, save" window, or the refreshed *old* token would overwrite the swap (`claude_locks.py` docstring).
- Auto-switch switches **proactively**, before the limit, "so the old account is still valid while a running Claude Code picks the new one up". It also freshens the target token (refresh if it expires within 10 min) so a running Claude's under-lock re-read sees a fresh token and skips its own refresh.

What that means for an open session:

| Question | Answer |
|---|---|
| Does the open session read the new credential? | **Unconfirmed.** Claude Code docs say nothing on whether OAuth tokens are re-read from the store or held in memory. csage's design assumes a running Claude re-reads under the lock when it refreshes (and notes a ~30 s macOS Keychain cache). One **stated** hint: the errors page says that when "the token expired or was rotated by another session, Claude Code refreshes the token and retries the request once", so the store is shared between processes. |
| Does the session keep its identity? | **Stated indirectly.** A session records the sign-in it started with: `--allow-account-switch` exists for `claude -p --resume/--continue` when it "stops with a `This session was started with` message", and the errors page lists "This conversation ran under organization …". Interactive behaviour is **unconfirmed**. |
| Why a "re-login"? | Cause 2 above (two holders of one refresh token), or the old account's token dying after csage's rotation/quarantine. Claude Code shows "Login expired" and waits for `/login` (**stated**). |
| Why a "copy"? | Most likely the account dialog; less likely a resume under a different profile with unshared history (section 4). |

There is also a platform wrinkle: `--resume <id>` from another login *works* (the transcript is shared), but the session then sends its history to the new account. csage's doc states this is why Claude Code asks, and why `disableAccountDialog` is a privacy choice ("leave the check on if your accounts should not see each other's work"). For the CEO's own accounts that is acceptable; for club or shared accounts it is not.

## 3. What `--resume`, `--continue`, `--fork-session` and ids do

From code.claude.com, **stated** unless marked:

- `--continue` / `-c`: loads the most recent conversation **in the current directory**. Skips `-p`/SDK and `/loop` sessions.
- `--resume <id|name|transcript-path>`: by session id, name or absolute path to a `.jsonl`. Works from any directory: searches the current project first, then others, and only resolves a cross-project match when exactly one project matches.
- `--fork-session`: "When resuming, create a new session ID instead of reusing the original". **So a fork is the only flag documented to make a "copy".**
- Plain `--resume` reuses the session id and transcript: two concurrent resumes "both write to one transcript" and "To keep both conversations, add `--fork-session`". That is **inferred** from this wording, not stated as a rule.
- Transcripts: `<config-dir>/projects/<project>/<session-id>.jsonl`, `<project>` = cwd with non-alphanumerics turned into `-` (long paths truncated plus hash). `CLAUDE_CONFIG_DIR` moves the whole tree. The Windows encoding of `C:\...` is **not spelled out**.
- Restored on resume: conversation, model, permission mode. **Not** restored, pass again: `--mcp-config`, `--plugin-dir`, `--add-dir`, `--settings`, `--fallback-model`, tool flags.
- `--session-id <uuid>`: says UUID required (summary); what happens if it exists is **unconfirmed**.
- **Hooks** (**stated** in the events table; field lists partly summary): `SessionStart` (matcher `startup|resume|clear|compact|fork`), `SessionEnd` (has `reason`, matcher includes `logout`; default 1.5 s timeout), `Stop`, and `StopFailure` with an `error` field whose values include `rate_limit`, `authentication_failed`, `account_on_hold`, `cloud_credential_error`. The examples show `session_id`, `transcript_path`, `cwd`, `hook_event_name` in the payload; that all events carry them is **unconfirmed**. There is **no separate rate-limit event**: a limit shows up as `StopFailure` with `error: rate_limit`.
- **Limit behaviour** (**stated**): "You've hit your session limit · resets 3:45pm" / "weekly limit"; "Claude Code blocks further requests until the reset time", and "In an interactive session signed in with a claude.ai subscription, Claude Code can also wait in the open session and continue the interrupted task shortly after the reset." Whether the CLI exits, prompts or waits, and the CLI setting to turn auto-continue off, are **unconfirmed** (I did not reach the interactive-mode page). Unattended retry knobs exist: `CLAUDE_CODE_RETRY_WATCHDOG`, `..._MAX_USAGE_LIMIT_WAIT_MS`, `..._USAGE_LIMIT_RECHECK_MS`.
- **Not documented anywhere I could reach:** `CLAUDE_CODE_DISABLE_ACCOUNT_DIALOG` (csage documents it; it is absent from the full settings page and the first 40k of env-vars), the "belongs to another account" dialog, and what `/login` does to an open session (only `CLAUDE_CODE_OAUTH_TOKEN` + `/login` is stated: "switches the current session to the new login"). Treat csage's description as a working claim to test, not as Claude Code's contract. Its own doc says "This behaviour is recent and still changing".

## 4. Can csage's shared history create a duplicate "copy"?

Reading `session.py` and `session-mode.md`:

- **Sharing is by link, never by copy**, on purpose: "a copy would fork history rather than share it". `projects/` is a symlink (macOS/Linux) or a **junction on Windows** (no privilege needed). `history.jsonl` (prompt history only, not transcripts) is a symlink where allowed and **otherwise stays per-account on Windows**, never copied.
- With sharing on, account A and account B read and write the *same* `projects/<cwd>/<id>.jsonl`. `--resume <id>` under either opens the one file. **No duplicate is created by the link.**
- The merge happens on the **first shared launch** of a profile that already has its own history (it was launched with `--no-share-history`, or before sharing existed). Files only on the profile side are moved into `~/.claude`. If the *same* conversation file exists on both sides with **different contents**, one is kept and the other is parked in `<backup>/history-conflicts/`, and the launch says so.
  - Effect: a conversation that was continued separately under two profiles gets **one** winner in `--resume`; the other branch's later turns vanish from the list. That looks like "lost context" even though nothing was deleted.
  - The merge **waits while another Claude is running in that profile**, so a first launch during a live session keeps its own history "for now". Result: the profile's `--resume` list lacks conversations until a later launch. Another "where is my conversation" path.
- Windows: `history.jsonl` not linked without Developer Mode means up-arrow prompt history differs per account; transcripts are unaffected.
- `--continue` is cwd-scoped. A relaunch from a different directory finds the wrong (or no) conversation; `--resume <id>` does not have that problem.
- **Conclusion:** shared `projects/` does not by itself create a "copy". A "copy" is created by (a) `--fork-session`, (b) an account dialog option (unconfirmed), or (c) running with `--no-share-history` and then resuming, so the second account starts fresh. Check (c) with `csage config` (`run.shareHistory`) before anything else; it is a one-minute test.

## 5. Candidate fixes, ranked by safety

All assume the CEO's own accounts (same person on every account). Ranked: safest first.

**A. Do not swap the login under a live session: per-session profiles (recommended base).**
Launch every Claude Code through `csage run <N>` (or `csage run` with `csage map`). Each session has its own profile and its own token copy; the default login is then only what the plain `claude` and the VS Code extension use. Auto-switch keeps moving the *default* login, and no `csage run` session sees a login change, so failure 1 cannot happen. Already built. Cost: the CEO must stop starting plain `claude`. Risk: failure 2 if auto-switch lands the default login on the account a profile is running; csage refuses `switch` only when the session "has already refreshed past the stored backup". Mitigation is section 5 item D (guard).

**B. Clean handover on a limit: same session id, next account.**
When a session hits a limit, end it cleanly and start `claude --resume <same-id>` in the same directory under the next account's `csage run` profile (shared `projects/`, so the transcript is the one file). New pieces, none written:
1. **Capture the id.** A `SessionStart` hook (matchers `startup|resume`) writes `{session_id, cwd, transcript_path, account, pid}` to a small state file in the csage backup dir, keyed by pid. csage already lists live sessions from `~/.claude/sessions/{pid}.json` (`process_detection.py`: `pid`, `session_id`, `cwd`, `kind`, `status`), so the hook is only needed for profiles and as a cross-check.
2. **Detect the limit.** A `StopFailure` hook with `error == rate_limit` (stated event), or csage's own usage reading crossing its line. The hook only writes a marker; it does not switch anything (hooks run inside the session, and csage's own rule is that account-changing commands refuse inside a session terminal).
3. **Relaunch.** A small supervisor (`csage run --follow`, or a wrapper script) runs claude as a child, and when the child exits or the marker appears, asks the engine for the next account and runs `csage run <next> -- --resume <id>` in the saved cwd. Windows already uses a child process (`subprocess.run`) rather than `exec` (`session.py:1096`), so a supervisor loop fits; POSIX uses `execvpe`, which would have to change.
4. **Flags to re-pass**, because resume does not restore them: `--settings`, `--mcp-config`, `--add-dir`, tool flags. The wrapper must store and reuse the original argv.
Risks: the resumed session may hit the same "started with a different sign-in" check (unconfirmed interactively, see section 6). Fixes: set `CLAUDE_CODE_DISABLE_ACCOUNT_DIALOG` for the *relaunched* process only (env var on the child, not global), and for `-p` use `--allow-account-switch` (v2.1.341+, stated). If Claude is waiting in the open session for the reset (stated feature), the supervisor must decide: wait, or hand over. Default: hand over only if the next account is below its line and the reset is more than a few minutes away.

**C. Carry on in place: `claude.disableAccountDialog true`.**
Already in csage. Sets `CLAUDE_CODE_DISABLE_ACCOUNT_DIALOG=1` in `~/.claude/settings.json` `env`; applies to sessions started afterwards. Lowest effort, and the only option that keeps a plain `claude` session alive across an auto-switch. Risks: **unconfirmed by Claude Code docs**; history of the session is sent to the new account; does not fix failure 2. Try first by hand (section 7), because if it works the CEO may need nothing else.

**D. Guard against two live copies of one login (needed by A and B).**
Before any switch or handover, refuse (or choose another target) when the target account is running in a live profile. csage already warns and refuses in one case; the recommendation is to make the *auto-switch engine* treat "account with a live `csage run` session" as **not a candidate** for the default login, and the supervisor treat "account whose default login is live in another terminal" as not a candidate for a session. Both directions use the same check (`scan_sessions` + `sessions/<num>-<email>` profiles). Cheap, and it removes the re-login cause.

**E. A terminal wrapper that swaps the credential inside the live session.**
Reject. It needs process injection or Claude Code internals, and nothing in the docs supports swapping a login under a live session except `CLAUDE_CODE_OAUTH_TOKEN` with `/login`. Fragile, and the two-copies problem returns.

**F. `--fork-session` or `--continue` as the handover.**
Reject. Fork makes exactly the "copy" the CEO dislikes. `--continue` is cwd-scoped and picks the "most recent", which is wrong if two sessions share a directory. Use `--resume <id>`.

**Recommended order:** D first (it is a guard, no behaviour change), A as the way of working, B as the build, C as the stop-gap the CEO tries today.

## 6. Risks and unknowns (why B needs a hand check)

1. **The dialog text and choices** are not in any Claude Code doc I could reach. If "continue in a copy" is one of its options, option C turns it off, and that would confirm the cause. One screenshot from the CEO settles it.
2. **Whether `--resume <id>` under a different account is allowed interactively**, and whether the id and transcript file stay the same or a new id is minted. The sessions page implies reuse; not stated.
3. **Two live copies of one login.** Any design that starts account N in a profile while the default login is on N risks invalidating one of the two. Guard D is mandatory, not optional.
4. **Hook reliability on a limit.** `StopFailure` fires "when the turn ends due to an API error", but it is **unconfirmed** it fires when Claude is waiting for the reset, or that it carries `session_id` (the `Stop`/`StopFailure` field lists I read do not show it; the session id may have to come from the `SessionStart` hook).
5. **`SessionEnd` has a 1.5 s default timeout**; a hook that does real work there will be cut off. Write a marker file only.
6. **Privacy.** A handover or option C sends one account's conversation to another account. Fine for the CEO's own; do not enable for shared club accounts.
7. **Auto-continue overlap.** Claude Code may wait and resume by itself after a limit (stated). A supervisor that also hands over could double-run a turn on two accounts. Needs one owner of the decision.
8. **Windows.** `projects/` junction is fine; `history.jsonl` may stay per-account; supervisor loop already matches the Windows spawn path.

## 7. Test plan that needs no real account or token

Use a throwaway `HOME`, the csage test guard (`tests/conftest.py` refuses writes under the real paths), and dummy strings such as `fake-refresh-aaa` for tokens. Nothing calls the network.

1. **Fake `claude`.** A 20-line script on `PATH` that records `argv`, `cwd`, `CLAUDE_CONFIG_DIR`, filtered env; writes `<config>/sessions/<pid>.json` and `<config>/projects/<enc-cwd>/<id>.jsonl` (one line appended per run); exits with a code.
2. **Handover test.** Run the supervisor with two fake accounts. Fake claude #1 writes id X and exits as "limit hit". Assert the second launch is exactly `--resume X`, same cwd, a different `CLAUDE_CONFIG_DIR`, the same `projects/` target (link checks via `fsutil.is_link`), and that **no second transcript file appears and X's file grew by one line**.
3. **No-copy assertions.** Assert `--fork-session` and `--continue` never appear in argv; the session id never changes; `history-conflicts/` stays empty.
4. **Hook payload fixtures.** Pipe saved JSON (`SessionStart` with `source: startup`, `StopFailure` with `error: rate_limit`, one without `session_id`) into the capture script. Assert: good payload writes a state file; missing id means **no relaunch**, a visible message, and the session left alone.
5. **Two-copies guard.** Build fake `sessions/<num>-<email>/` profiles and fake `sessions/<pid>.json` records for a live pid (the test's own pid). Assert auto-switch and the supervisor exclude the conflicting account, and that with a dead pid (plus the PID-reuse check on `procStart`) the account is allowed.
6. **Merge cases.** Two trees with the same file name and different contents: assert one winner, the other in `history-conflicts/`, none deleted. Live pid in the profile: assert merge deferred and the launch says "for now".
7. **Windows-only.** Junction created for `projects/`, symlink absent: assert `history.jsonl` stays per-account and is **not copied**.
8. **Env hygiene.** Assert the relaunched child gets `CLAUDE_CODE_DISABLE_ACCOUNT_DIALOG=1` only if the user set `claude.disableAccountDialog`, and that `ANTHROPIC_API_KEY` and the OAuth token variables are stripped (csage already does this).

## 8. What the CEO must check by hand (real accounts, 15 minutes)

Do these yourself; I will not run anything on your accounts.

1. `csage config` and look for `run.shareHistory`. If it is `false`, that alone explains "continue in a copy" after a `csage run` launch. Set it to `true` and retry.
2. With `claude.disableAccountDialog` **false**: start a session, send one message, run `csage switch <other>` from another terminal, send a second message. Screenshot whatever Claude Code shows (this is the missing dialog text). Note whether it offers a copy/fork.
3. Repeat with it **true**. Does the session carry on? Which account does `/status` show afterwards?
4. In a `csage run 2` terminal, note the session id (from `claude --resume` picker, or `~/.claude/sessions/<pid>.json`), exit, then `csage run 3 -- --resume <id>`. Check that the conversation continues, that the id and file name stay the same, and that no new transcript appears in `projects/`.
5. On the next real limit hit, watch whether Claude **exits, prompts or waits**, and whether it offers to auto-continue after the reset. This decides whether B needs a supervisor or only a hook.
6. If a "Login expired" appears, first check `csage list` for an account shown in both a live session and as the default login. That is cause 2.

Do not paste tokens or credential files anywhere while doing this.

## 9. Source notes

- csage is public at github.com/MithunSidhaarth/csage, clone `2d86b1e`. Scratch clone is deleted after this note.
- Claude Code docs read through a fetch helper; about half of the hooks, env-vars and errors pages were read verbatim and the rest as summaries. Items flagged **unconfirmed** above are the ones I could not see in the text.
- Not read on purpose: `credentials.py`, `oauth.py`, `macos_keychain.py`, any credential or token file.
