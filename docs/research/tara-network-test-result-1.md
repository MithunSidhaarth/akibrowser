# Tara runtime network test: result 1 (2026-12-31)

**PASS (weak evidence): no TCP connection or UDP endpoint was owned by tara.exe for 5 minutes.**

- Exe: `work\tara-dev1\target\debug\tara.exe`, a **debug** build, 56,781,312 B, built 2026-12-31 03:06, tip unknown. SHA-256 `9F24C2F709AAB7A842588EEEE7B76E4380EA923DEF1F4A5FF58C72DE86516947`.
- Ran a copy from my own scratch folder with a throwaway `TARA_CONFIG_DIR`, `tara-network-test.ps1` without `-Block`, 5 minutes, one process (PID 18104). The script ended it. The CEO's installed Tara (PID 9548) and Dev 3's copy were not touched.
- Windows 11, build 26300. Sampled every 2 s with `Get-NetTCPConnection` and `Get-NetUDPEndpoint`. The process stayed alive for the whole run.
- Output: `PASS ... exit=0`. No socket of any kind was seen, not even a local UDP one.

## What this does and does not show
- **Idle only.** Nobody used the app (no Alt + Space, search, launch, layout or look change, music, widget). Code paths that run only on use were not exercised.
- Debug, not release. Another Tara instance was running, so the hotkey may not have registered for mine.
- A 2-second sample can miss a very short connection. No `-Block` run and no TCPView or drop-log evidence yet.
- It does not see other processes acting for Tara.
- It matches the static audit (no networking crate), but does not prove "Tara makes no network calls".

## For the claim
Supportable now: "Tara has no networking code" (static) and "an idle 5-minute run opened no sockets" (runtime). **Keep [HOLD] on "makes no network calls"** until a used-and-blocked run: use the app by hand through the QA script (section 8), then run with `-Block` as admin, and attach TCPView.
