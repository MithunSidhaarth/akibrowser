# Start-theme validator: test corpus (for W3b)

Researcher 1, 2026-12-21. Specification only, no code. Dev-D turns this into `tools/aki/tests/start-theme.test.mjs` (`node --test`, same pattern as `tools/aki/tests/*.test.mjs`) against a pure function `validateStartTheme(input) -> { ok, value, errors }`. Schema is in `start-theme-mcp.md`.

## Must ACCEPT (returns `ok: true`, `value` equals the clamped input)

| # | Input | Expect |
|---|---|---|
| A1 | `{}` | ok, defaults filled |
| A2 | `{theme:"launchpad"}` | ok |
| A3 | `{accent:"#ff9e7a"}` | ok; if contrast against background fails AA, `value.accent` is the nearest passing colour and `errors` is empty (clamped, not rejected) |
| A4 | `{density:"compact"}`, `"default"`, `"roomy"` | ok each |
| A5 | `{background:"paper"}`, `"graphite"`, `"dawn-line"`, `"none"` | ok each |
| A6 | `{widgets:{clock:true,spaces:false}}` | ok |
| A7 | all fields valid together | ok, output key order stable |

## Must REJECT (`ok: false`, nothing applied, `errors` names the key)

| # | Input | Why |
|---|---|---|
| R1 | `{theme:"ice"}` (a cut theme) or `{theme:"x"}` | not in enum |
| R2 | `{accent:"red"}`, `"#fff"`, `"#ff9e7a;"`, `"url(x)"`, `"#ff9e7a; background:url(//evil)"` | hex regex `^#[0-9a-fA-F]{6}$` (case-insensitive; `#FF9E7A` is ACCEPTED and stored as `#ff9e7a`) |
| R3 | `{background:"https://evil.example/a.png"}`, `{background:"url(x)"}`, `{background:"data:image/png;base64,AA"}` | no URL or image, ever |
| R4 | `{label:"Your account is locked"}`, any unknown key (`tiles`, `css`, `js`, `html`, `style`, `script`) | unknown keys are rejected, not stripped |
| R5 | `{density:"huge"}`, `{density:1}`, `{density:null}` | enum, type |
| R6 | `{widgets:{clock:"yes"}}`, `{widgets:{evil:true}}` | boolean only, fixed list |
| R7 | `{layout:"center; position:fixed"}` | enum |
| R8 | `null`, `"string"`, `42`, `[]`, `true` at the top level | must be a plain object |
| R9 | `{"__proto__":{"polluted":true}}`, `{"constructor":{"prototype":{}}}`, `{"prototype":1}` | prototype pollution: reject, and assert `({}).polluted === undefined` afterwards |
| R10 | JSON nested deeper than 5 levels; an array of 10,000 elements; any string longer than 64 characters | size and depth caps |
| R11 | serialised input over 4096 bytes | pref cap |
| R12 | numeric fields: `NaN`, `Infinity`, `-1`, `1e309`, strings of digits, where a number is allowed | clamp to range or reject, per the schema decision; test whichever is chosen |

## Properties to test (fuzz, ~1000 random objects, fixed seed)

1. The validator never throws; every outcome is `ok:true` or `ok:false`.
2. If `ok:true`, every key of `value` is in the whitelist and every value passes the schema again (idempotent: `validate(value).value` deep-equals `value`).
3. Output contains no string with `;`, `{`, `}`, `(`, `)`, `<`, `>`, `url`, `javascript:` or `expression`.
4. Contrast: for every accent in `value` and every background preset, ratio ≥ 4.5 for text use and ≥ 3 for non-text (reuse `docs/upgrade/design/_tools/contrast.mjs` logic or its numbers).
5. Re-validation on read: feed the stored pref string through the same function; a corrupted or hand-edited pref falls back to defaults and does not throw.

## Frozen decisions (Manager, 2026-12-21)

1. Out-of-range numbers are **clamped**; unknown keys and bad enums are **rejected** outright (R12 expects clamp).
2. Hex accepts either case and is **stored lowercase** (R2: uppercase is accepted; test that the output is lowercase).
3. A contrast-clamped accent returns `ok:true` with a `clamped` list that `preview` shows to the user. It is neither silent nor an error (A3 expects `clamped` to name the key).
