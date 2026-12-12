# AGENTS.md

Technical guide for AI coding agents working on the **Zelador** repository.

## Project Overview

Zelador is a portable, zero-install Windows x64 utility for preparing and finishing practical lab exams from a USB flash drive.

- **Runtime stack**: Windows PowerShell 5.1 + WPF (`native/`), Windows Batch scripts (`bin/`), and a minimal Win32 C launcher (`native/launcher/zelador.c` → `Zelador.exe`).
- **Hard constraint**: No Node.js, Electron, Python, npm, external packages, or runtime network dependencies (except the optional, non-blocking GitHub release update check in `SessionApp.ps1`). Everything runs directly from a flash drive using built-in Windows 10/11 tools.
- **Line endings**: Keep CRLF (`\r\n`) on `.bat` / `.cmd` files.

## Repository Layout

```text
Zelador.exe                      # Portable Win32 launcher (invokes bin\Zelador.cmd hidden)
native/
  App.xaml                       # WPF UI layout, styles, palette (Pine/Green/Paper/Putty)
  SessionApp.ps1                 # WPF event wiring, confirmation dialog, workflow runner, auto-updater
  SessionApp.Core.ps1            # Pure testable logic: strict JSON parser, atomic save, validation, env builder, launch plan
  SessionApp.Tests.ps1           # Unit tests for SessionApp.Core.ps1
  launcher/zelador.c             # C source for Zelador.exe (+ zelador.rc)
  zelador.ico / zelador.png      # App icon assets
bin/
  Zelador.cmd                    # Launches native\SessionApp.ps1 via System32 WindowsPowerShell 5.1 (-STA -WindowStyle Hidden)
  setup_session.bat              # Orchestrates cleanup -> start_wamp -> macOS junk -> import_database -> robocopy -> Monitor.ps1 -> InternetWhitelist.ps1 (Apply) -> VS Code
  finish_session.bat             # Orchestrates InternetWhitelist.ps1 (Remove) -> robocopy back -> Monitor.ps1 -Shutdown -> cleanup
  cleanup_wamp.bat               # Drops project DBs, cleans ONLY folders in config/cleanup-folders.txt, syncs VS Code extensions, empties recycle bin
  start_wamp.bat                 # Starts WAMP/MySQL via runas.exe (/savecred) and waits for MySQL ping
  import_database.bat            # Imports single .sql (or DB_FILE) into WAMP MySQL; also supports `cleanup` mode (DROP DATABASE IF EXISTS)
  Read-Settings.ps1              # Parses config/settings.json and emits KEY=VALUE env vars for .bat scripts
  InternetWhitelist.ps1          # Per-user (HKCU, no admin) internet cut: PAC + Chrome/Edge URL policies from config/allowed-hosts.txt; Apply backs up, Remove restores
  Monitor.ps1                    # Detached background monitor (watched processes + PnP external devices -> JSON log)
  MONITOR.md                     # Technical specification of Monitor.ps1 behavior and JSON output
config/
  settings.example.json          # Canonical version source (read by scripts/release.sh and Get-ZeladorVersion) + example config
  settings.json                  # Local runtime config (NEVER bundled in release zip)
  allowed-hosts.txt              # Internet whitelist (one host/URL per line) used when blockInternet is on; shipped blank (comments only = localhost only)
  cleanup-folders.txt            # Explicit allowlist of folders cleaned by cleanup_wamp.bat
  extensions.txt                 # VS Code extension whitelist (one ID per line)
  monitored-processes.txt        # Process names (without .exe) watched by Monitor.ps1
scripts/
  release.sh                     # Builds dist/Zelador-vX.Y.Z.zip from RUNTIME_FILES allowlist and publishes GitHub release
tests/
  Read-Settings.Tests.ps1        # Unit tests for bin/Read-Settings.ps1
  Monitor.Tests.ps1              # Unit tests for bin/Monitor.ps1
docs/
  preview.png                    # UI preview embedded in README.md
  video-thumbnail.jpg            # Tutorial video thumbnail embedded in README.md
  zelador-remote.md              # Zelador Remote plan (future; not part of the USB runtime)
promo/                           # Marketing video (Remotion/Node); not runtime, not in RUNTIME_FILES
```

## Architecture & Key Invariants

### 1. Settings & Persistence (`native/SessionApp.Core.ps1`, `bin/Read-Settings.ps1`)
- All 16 settings live in `config/settings.json`. Missing file, missing key, `null`, or blank string restores the documented default.
- **Strict JSON parser**: Rejects trailing commas, comments, single quotes, `NaN`, `Infinity`, hex/octal numbers, unquoted keys, and invalid escapes. Invalid files are **never** overwritten; user must fix externally and click **Recarregar**.
- **Encoding**: UTF-8 with or without BOM is preserved. UTF-16 and UTF-32 are rejected.
- **Batch safety**: String values containing `"`, `%`, `!`, `&`, `|`, `<`, `>`, `^`, `(`, `)`, or newlines are rejected to prevent `.bat` injection.
- **Atomic writes & conflict safety**:
  - First creation uses `File.Move` (never overwrites if created concurrently).
  - Updates write to a temp file in `config/` and use `File.Replace` with a `.bak` file, verifying SHA-256 fingerprints before and after. On conflict, the `.bak` file is preserved and reported.
- Unknown keys (such as `version`) and unedited known keys are preserved verbatim.

### 2. Settings Schema (16 Keys)

| Key | Type | Default | Env Var | Used By |
|-----|------|---------|---------|---------|
| `cleanup` | bool | `true` | `CFG_CLEANUP` | setup, finish |
| `syncExtensions` | bool | `true` | `CFG_SYNC_EXTENSIONS` | setup, finish |
| `blockInternet` | bool | `false` | `CFG_BLOCK_INTERNET` | setup, finish |
| `workFolder` | string | `C:\wamp64\www` | `WORK_FOLDER` | setup, finish |
| `sourceFolder` | string | prompt | `SOURCE_FOLDER` | setup, finish |
| `removeMacosJunk` | bool | `true` | `CFG_REMOVE_MACOS_JUNK` | setup |
| `startWamp` | bool | `true` | `WAMP_AUTOSTART` | setup, finish |
| `importDb` | bool | `true` | `CFG_IMPORT_DB` | setup |
| `dbFile` | string | single `.sql` | `DB_FILE` | setup |
| `copyProject` | bool | `true` | `CFG_COPY_PROJECT` | setup |
| `monitorProcesses` | bool | `true` | `CFG_MONITOR_PROCESSES` | setup, finish |
| `killMonitoredProcesses` | bool | `false` | `CFG_KILL_MONITORED_PROCESSES` | setup |
| `monitorExternalDrive` | bool | `true` | `CFG_MONITOR_DRIVE` | setup, finish |
| `openInVscode` | bool | `true` | `CFG_OPEN_VSCODE` | setup |
| `copyProjectBack` | bool | `true` | `CFG_COPY_BACK` | finish |
| `destinationFolder` | string | prompt | `CFG_DESTINATION_FOLDER` | finish |

Legacy keys (`wampFolder`, `monitorLocalLlm`, `llmProcesses`) emit a warning and are ignored.

### 3. Safe Workflow Execution (`native/SessionApp.ps1`, `native/SessionApp.Core.ps1`)
- Launches **only** `.\bin\setup_session.bat` or `.\bin\finish_session.bat` via `%SystemRoot%\System32\cmd.exe /d /c ...`. No config values are passed on the command line.
- Single-instance workflow guard via named mutex `Local\Zelador.Native`.
- `config/settings.json` is held open with `FileShare.Read` from pre-launch verification until the `cmd.exe` process exits.
- `Get-SessionChildEnvironment` builds a canonical child environment:
  - Strips ambient `CFG_*`, `SESSIONAPP_*`, `WAMP_WWW`, `WORK_FOLDER`, `USER_PROFILE_ROOT`, `*_NO_PAUSE`, etc.
  - Preseeds all 16 confirmed values.
  - Prepends System32 WindowsPowerShell to `PATH` and sets `NoDefaultCurrentDirectoryInExePath=1`.
  - Sets `SETUP_WAMP_NO_PAUSE=1` and `FINISH_SESSION_NO_PAUSE=1` so consoles close automatically on success (error paths still `pause`).
- Confirmation dialog defaults focus to **Cancelar**. When `mode == finish && !copyProjectBack && cleanup`, requires explicit checkbox acknowledgement.

### 4. USB Flash Drive Ejection Hygiene
All background or spawned processes MUST avoid holding open directory handles on the flash drive:
- `bin/Monitor.ps1` launches the detached `-Background` process with `-WorkingDirectory` off the flash drive (`Get-RootDir`).
- `bin/setup_session.bat` launches VS Code via `pushd "%PROJECT_DEST%"` + `call code "%PROJECT_DEST%" >nul 2>&1` + `popd` (no lingering `cmd` window, CWD on `C:\`) and runs `cd /d "%SystemRoot%"` before exiting.
- `bin/start_wamp.bat` wraps `runas.exe` calls with `pushd "%SystemRoot%"` / `popd` and uses `"cmd /C start %WAMP_MANAGER%"` so the elevated `cmd.exe` exits immediately.
- `bin/finish_session.bat` runs `cd /d "%SystemRoot%"` before exiting.

### 5. Optional Modules & Error Semantics
- In `setup_session.bat`, missing optional scripts (`cleanup_wamp.bat`, `start_wamp.bat`, `import_database.bat`, `Monitor.ps1`, `InternetWhitelist.ps1`) warn and skip; a present module that fails aborts setup. Exception: `InternetWhitelist.ps1 -Mode Remove` failures in `finish_session.bat` (and in setup when `blockInternet` is off) only warn — collecting the exam copy must never depend on restoring the whitelist.
- `import_database.bat` exit code `3` means no `.sql` file was found (non-fatal skip).
- `cleanup_wamp.bat` only deletes paths explicitly listed in `config/cleanup-folders.txt` (rejects drive roots and overly short paths).

### 6. Internet Whitelist (`blockInternet`, `bin/InternetWhitelist.ps1`, `config/allowed-hosts.txt`)
- Per-user only (`HKCU`, no admin): Apply generates a PAC script under `%LOCALAPPDATA%\Zelador\whitelist.pac`, points WinINET `AutoConfigURL` at it (allowed hosts/localhost `DIRECT`, everything else dead proxy `127.0.0.1:9`), and sets Chrome/Edge HKCU policies (`URLBlocklist=*`, `URLAllowlist`, mandatory `ProxyMode=pac_script`). Pure parsing/PAC/policy generation lives in `SessionApp.Core.ps1` (`Read-InternetWhitelist`, `New-InternetWhitelistPacScript`, `Get-InternetWhitelistBrowserPatterns`); the helper owns registry side effects.
- First Apply backs up every replaced value (presence, kind, data) to `%LOCALAPPDATA%\Zelador\internet-whitelist-state.json` **before** touching the registry; re-Apply reuses that original backup (never captures Zelador's own values). A failed Apply rolls back from the backup. Remove restores exactly and deletes PAC/state; with no state it is a no-op.
- `setup_session.bat` applies late (after monitor, before VS Code) so extension sync keeps network access; with `blockInternet` off it clears stale state. `finish_session.bat` removes it first thing (non-fatal on failure). Empty/comments-only whitelist = localhost only.
- Honest scope: only the logged-in profile and programs honoring system proxy/Chromium policies. Direct-socket apps, Firefox with its own proxy, other profiles, the network itself and phones are unaffected — true cable+Wi-Fi enforcement still requires network-side isolation.

## Testing & Verification

Run unit tests on Windows (Windows PowerShell 5.1) or via PowerShell:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File native\SessionApp.Tests.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tests\Read-Settings.Tests.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tests\Monitor.Tests.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tests\InternetWhitelist.Tests.ps1
```

Inert UI capture (never modifies the real repo or runs any `.bat` workflow):

```powershell
powershell.exe -NoLogo -NoProfile -STA -ExecutionPolicy Bypass -File native\SessionApp.ps1 `
  -FixtureRoot C:\temp\pre-test-fixture -CaptureOut C:\temp\pre-test-capture.png -Inert
```

## Release Workflow

`scripts/release.sh [version] [--dry-run]`:
- Updates `"version"` in `config/settings.example.json` (and local `config/settings.json` if present) when `[version]` is passed.
- Packages ONLY the explicit `RUNTIME_FILES` allowlist into `dist/Zelador-v<version>.zip` (`config/settings.json`, tests, and `docs/` are excluded).
- Publishes via `gh release create` unless `--dry-run` is set.
- If you add a new runtime file in `bin/`, `config/`, or `native/`, you **must** add it to `RUNTIME_FILES` in `scripts/release.sh`.
