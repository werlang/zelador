@echo off
setlocal

if not defined EXTENSION_LIST set "EXTENSION_LIST=%~dp0..\config\extensions.txt"
if not defined CLEANUP_FOLDER_LIST set "CLEANUP_FOLDER_LIST=%~dp0..\config\cleanup-folders.txt"

if /I "%~1"=="__SYNC_EXT__" goto :sync_extensions

REM Always run from this script folder (important when launched by double-click)
cd /d "%~dp0"

REM ========================================
REM Cleanup Script for Lab Computers
REM Can run on its own or be called by setup_session.bat and finish_session.bat
REM ========================================

if not defined USER_PROFILE_ROOT set "USER_PROFILE_ROOT=%USERPROFILE%"
if not defined WORK_FOLDER if defined WAMP_WWW set "WORK_FOLDER=%WAMP_WWW%"
if not defined WORK_FOLDER set "WORK_FOLDER=C:\wamp64\www"

echo Starting cleanup process...
echo.

REM ========================================
REM Step 1: Drop databases of projects in WORK_FOLDER
REM Must run before cleanup-folders.txt is cleaned, because the .sql files live there
REM ========================================
echo [1/4] Dropping databases of projects in %WORK_FOLDER%...

REM Optional module: without import_database.bat the cleanup just skips this step
if not exist "%~dp0import_database.bat" (
    echo WARNING: import_database.bat not found next to this script. Skipping database cleanup.
    echo.
    goto :after_db_cleanup
)

if not exist "%WORK_FOLDER%" (
    echo Work folder not found at %WORK_FOLDER%. Skipping database cleanup.
    echo.
    goto :after_db_cleanup
)

set "IMPORT_DATABASE_NO_PAUSE=1"
for /d %%P in ("%WORK_FOLDER%\*") do call :drop_project_database "%%~fP"
set "IMPORT_DATABASE_NO_PAUSE="

echo Database cleanup step finished.
echo.

:after_db_cleanup

REM ========================================
REM Step 2: Clean only the folders listed in cleanup-folders.txt
REM ========================================
echo [2/4] Cleaning folders listed in cleanup-folders.txt...

REM One entry per line; lines starting with # are comments.
REM Plain path empties the folder; subfolders:<path> empties each subfolder;
REM profile:<path> cleans a Windows user profile while keeping dot-files, AppData and hidden/system items.
if not exist "%CLEANUP_FOLDER_LIST%" (
    echo WARNING: Folder list not found at %CLEANUP_FOLDER_LIST%. Skipping folder cleanup.
    goto :after_listed_folders
)
for /f "usebackq eol=# tokens=* delims=" %%L in ("%CLEANUP_FOLDER_LIST%") do call :clean_listed_entry "%%L"
echo Listed folders cleaned successfully.

:after_listed_folders
echo.

REM ========================================
REM Step 3: Sync VS Code extensions
REM ========================================
echo [3/4] Syncing VS Code extensions...

if "%CFG_SYNC_EXTENSIONS%"=="0" (
    echo Extension sync is disabled in settings.json. Skipping extension sync.
) else if /I "%SETUP_WAMP_SKIP_EXTENSION_SYNC%"=="1" (
    echo Skipping extension sync.
) else if not exist "%EXTENSION_LIST%" (
    echo WARNING: Extension list not found at %EXTENSION_LIST%. Skipping extension sync.
) else (
    call :sync_extensions
)
echo VS Code extension sync step finished.
echo.

REM ========================================
REM Step 4: Empty the recycle bin
REM ========================================
echo [4/4] Emptying the recycle bin...

if /I "%SETUP_WAMP_SKIP_RECYCLE_BIN%"=="1" (
    echo Skipping recycle bin cleanup.
) else (
    powershell -command "Clear-RecycleBin -Force -ErrorAction SilentlyContinue"
)
echo Recycle bin emptied.
echo.
echo ========================================
echo Cleanup completed successfully!
echo ========================================
echo.
if /I not "%CLEANUP_WAMP_NO_PAUSE%"=="1" pause
exit /b 0

:sync_extensions
powershell -NoProfile -ExecutionPolicy Bypass -Command "& { $ErrorActionPreference = 'Stop'; $extensionList = '%EXTENSION_LIST%'; if (-not (Test-Path -LiteralPath $extensionList)) { Write-Host ('WARNING: Extension list not found at ' + $extensionList + '. Skipping extension sync.'); exit 0 }; if (-not (Get-Command code -ErrorAction SilentlyContinue)) { Write-Host 'WARNING: VS Code CLI (code) not found. Skipping extension sync.'; exit 0 }; $desired = Get-Content -LiteralPath $extensionList | ForEach-Object { $_.Trim() } | Where-Object { $_ -and -not $_.StartsWith('#') } | Sort-Object -Unique; $current = @(code --list-extensions); if ($LASTEXITCODE -ne 0) { Write-Host 'WARNING: Could not list installed extensions. Skipping extension sync.'; exit 0 }; $current = $current | ForEach-Object { $_.Trim() } | Where-Object { $_ } | Sort-Object -Unique; foreach ($ext in $current) { if ($desired -notcontains $ext) { Write-Host ('Uninstalling extension: ' + $ext); code --uninstall-extension $ext --force; if ($LASTEXITCODE -ne 0) { Write-Host ('WARNING: Failed to uninstall ' + $ext + '. Continuing...') } else { Write-Host ('Removed extension: ' + $ext) } } else { Write-Host ('Keeping required extension: ' + $ext) } }; foreach ($ext in $desired) { if ($current -notcontains $ext) { Write-Host ('Installing extension: ' + $ext); code --install-extension $ext; if ($LASTEXITCODE -ne 0) { Write-Host ('WARNING: Failed to install ' + $ext + '. Continuing...') } else { Write-Host ('Installed extension: ' + $ext) } } else { Write-Host ('Extension already installed: ' + $ext) } }; exit 0 }"
exit /b %ERRORLEVEL%

REM ========================================
REM Dispatch one entry from cleanup-folders.txt
REM Variables like %USER_PROFILE_ROOT% and %WORK_FOLDER% are expanded by call
REM ========================================
:clean_listed_entry
set "ENTRY=%~1"
if not defined ENTRY exit /b 0
if /I "%ENTRY:~0,8%"=="profile:" (
    call :clean_profile_folder "%ENTRY:~8%"
    exit /b 0
)
if /I "%ENTRY:~0,11%"=="subfolders:" (
    call :clean_subfolders "%ENTRY:~11%"
    exit /b 0
)
call :clean_folder "%ENTRY%"
exit /b 0

REM ========================================
REM Empty all files and subfolders inside one folder (keeps the folder itself)
REM ========================================
:clean_folder
set "TARGET=%~1"
if not defined TARGET exit /b 0
if "%TARGET:~3%"=="" (
    echo - Refusing to clean a drive root or a very short path: %TARGET%
    exit /b 0
)
if not exist "%TARGET%" exit /b 0
echo - Cleaning %TARGET%...
del /f /q "%TARGET%\*.*" 2>nul
for /d %%S in ("%TARGET%\*") do rmdir /s /q "%%S" 2>nul
exit /b 0

REM ========================================
REM Empty the contents of each subfolder inside one parent folder
REM ========================================
:clean_subfolders
set "TARGET=%~1"
if not defined TARGET exit /b 0
if "%TARGET:~3%"=="" (
    echo - Refusing to clean a drive root or a very short path: %TARGET%
    exit /b 0
)
if not exist "%TARGET%" exit /b 0
echo - Cleaning subfolders of %TARGET%...
for /d %%D in ("%TARGET%\*") do (
    echo   Cleaning folder: %%~nxD
    del /f /q "%%D\*.*" 2>nul
    for /d %%S in ("%%D\*") do rmdir /s /q "%%S" 2>nul
)
exit /b 0

REM ========================================
REM Clean a Windows user profile safely (keeps dot-files, AppData, hidden and system items)
REM ========================================
:clean_profile_folder
set "TARGET=%~1"
if not defined TARGET exit /b 0
if "%TARGET:~3%"=="" (
    echo - Refusing to clean a drive root or a very short path: %TARGET%
    exit /b 0
)
if not exist "%TARGET%" exit /b 0
echo - Cleaning user profile %TARGET%...
for %%F in ("%TARGET%\*") do (
    set "fname=%%~nxF"
    set "fattr=%%~aF"
    setlocal enabledelayedexpansion
    if not "!fname:~0,1!"=="." (
        if "!fattr:~3,1!" NEQ "h" if "!fattr:~4,1!" NEQ "s" (
            del /F /Q "%%F" 2>nul
        )
    )
    endlocal
)
for /d %%D in ("%TARGET%\*") do (
    set "dname=%%~nxD"
    set "dattr=%%~aD"
    setlocal enabledelayedexpansion
    if not "!dname:~0,1!"=="." (
        if /I not "!dname!"=="AppData" (
            if "!dattr:~3,1!" NEQ "h" if "!dattr:~4,1!" NEQ "s" (
                echo   Removing: %%~nxD
                rmdir "%%D" /s /q 2>nul
            )
        )
    )
    endlocal
)
del /F /Q "%TARGET%\AppData\Local\Temp\*.*" 2>nul
for /d %%p in ("%TARGET%\AppData\Local\Temp\*") do rmdir "%%p" /s /q 2>nul
exit /b 0

REM ========================================
REM Drop the database of one project via import_database.bat cleanup
REM A project without .sql (exit code 3) is skipped; other failures only warn,
REM so the file cleanup still runs even if MySQL is not started
REM Usage: call :drop_project_database "C:\wamp64\www\project"
REM ========================================
:drop_project_database
echo - Project: %~nx1
call "%~dp0import_database.bat" "%~1" cleanup
set "DROP_EXIT_CODE=%ERRORLEVEL%"
if "%DROP_EXIT_CODE%"=="0" exit /b 0
if "%DROP_EXIT_CODE%"=="3" exit /b 0
echo   WARNING: Could not drop the database of %~nx1. Continuing...
exit /b 0
