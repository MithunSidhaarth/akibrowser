# csage usage store: what Tara may read (schemaVersion 2)

Source read: `csage/usage_store.py` only (in the CEO's uv tool install, `...\uv\tools\csage\Lib\site-packages\csage\`). I did not open `credentials.py`, `oauth.py`, any keychain file, `settings.py`, or the cache itself, and I print no account names. Everything below comes from that one file's code and docstrings. Not run.

## Answer first
- **File:** `<cache_dir>/usage.json`, with a lock file `<cache_dir>/.usage.lock`. **`cache_dir` is not set in this file** (`UsageStore(cache_dir, ...)` receives it). Where it lives needs a look at csage's settings, or the CEO telling us. I have not looked.
- **Format:** one JSON object `{"schemaVersion": 2, "accounts": { "<slot number as string>": { ...row } } }`.
- **Safe to read lock-free:** writes are atomic replaces (`atomic_write_json`), and readers in csage itself read without the lock. Tara must **only read, never write or take the lock**.
- **Privacy problem to design around:** each row stores `email` and `organizationUuid`. Tara's usage widget must never show, log or copy them (the Reviewer's "hide account names" default ON is right; make it a code rule, not only a UI default).

## Reading rules (copy csage's own)
1. Parse as UTF-8 JSON. On any error (missing file, bad JSON, bad UTF-8): treat as **empty**, calmly ("csage not found / no data").
2. If `schemaVersion != 2` (a legacy file has none; a future one is higher): treat as **empty**. Never guess at other versions.
3. `accounts` must be a dict; otherwise empty. Each row must be a dict; skip bad rows. Keys are slot numbers as strings.
4. Every field is optional. Numbers may be absent or the wrong type: accept `int`/`float` only, else treat as missing. (csage's `_num_or_none` does exactly this.)
5. Treat the file as untrusted input: cap its size (suggest 1 MB), cap the row count, never `unwrap`. A hand-edited `Infinity` literal can appear: csage notes `json.dumps` writes it for an infinite value, so a strict JSON parser may reject the whole file. Handle it as "empty", not a crash.

## Row fields (per slot)
| Field | Type | Meaning | Use in Tara |
|---|---|---|---|
| `email`, `organizationUuid` | string | Identity the slot maps to | **Never show or log.** Use the slot number only |
| `lastGood` | object | Last successful measurement (shape from csage's `oauth.build_usage_result`, **not in the file I read**: it holds usage windows such as 5-hour and 7-day, with `resets_at` times, and possibly per-model windows) | The numbers to draw. Read defensively: unknown shape until Dev 1 sees a sample with names removed |
| `fetchedAt` | epoch seconds (float) | When `lastGood` was measured | Compute age = now − `fetchedAt`; show "x min ago" |
| `lastAttemptAt` | epoch s | Last fetch try | Ignore |
| `consecutiveFailures`, `lastError` | int, string | Failure state (e.g. `"http-429"`) | A calm "stale" note at most; never show raw errors |
| `backoffUntil`, `nextPollAt`, `pollIntervalS`, `last429At` | epoch s / s | csage's scheduling | Ignore |
| `claimId`, `claimUntil` | string, epoch s | Lease for an in-flight fetch | Ignore |
| `heldUntil` | epoch s | Reading adopted from another machine | Ignore |
| `authDeadStrikes`, `struckFingerprint`, `rejectedFingerprint` | int, string | Dead-token state and credential hashes | **Do not read or show.** They relate to credentials |

Not stored on disk (by design): "sentinel" states like "api key" or "token expired". csage derives those on every pass, so Tara cannot show them from this file.

## How fresh is "fresh"? (csage's own limits, from the code)
- Under about 15 s old (`SERVE_TTL_S`, defined elsewhere): csage serves without fetching.
- Up to **300 s** (`STALE_OK_S`): trusted for decisions.
- Up to **3600 s** (`TRUST_MAX_AGE_S`): still shown when csage's failure backoff is deliberate; older reads as unknown.
- After an HTTP 429: trusted until the earliest `resets_at` in `lastGood`, with a ceiling of **7200 s**.
**Suggested for Tara:** show `lastGood` with its age whenever it exists. Dim it past 300 s. Say "unknown" past 3600 s (or 7200 s if `lastError` is `http-429`). Never show a number as current without its age.

## Rules for Dev 1 (the privacy bar)
- Tara reads the one file, locally. No network, no credential path, no calls into csage, no starting csage.
- Do not open or read anything in csage's credential files, token files or keychain. Tara must not need them.
- Do not write `usage.json`, the lock, or any file in csage's directory.
- Don't persist or log what you read, or copy it into Tara's `config.json`.
- Label it as sample data in mocks. In the app, label the source ("from csage, updated 3 min ago").
- A grep-based review check for the Reviewer: Tara's source contains no path to credentials or tokens, no HTTP client, and opens only `usage.json`.

## Open questions
1. `cache_dir` location (and whether it is the same on every machine). Ask the CEO, or have Dev 1 read csage's settings code (not its credentials).
2. The exact `lastGood` shape. Get one real sample with `email` and `organizationUuid` removed, from the CEO, or read `oauth.build_usage_result` (not a credential file, but I was told to stay out of `oauth.py`, so that is the Manager's call).
3. csage may change the schema (it is v2 and has migrated before). The version check above makes Tara fail to "empty", not wrong.
