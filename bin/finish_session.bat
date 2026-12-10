@echo off
setlocal

REM Always run from the Zelador root folder (parent of bin\)
for %%I in ("%~dp0..") do set "APP_ROOT=%%~fI"
set "CONFIG_DIR=%APP_ROOT%\config"
cd /d "%APP_ROOT%"

REM ========================================
REM Finish Session Script
REM Runs the operations enabled in the optional settings.json (see README.md):
REM copy the project back to the pendrive, stop the monitor and run cleanup.
REM A setting that is not present keeps its default (enabled).
REM ========================================

REM ========================================
REM Load the optional settings.json: every setting present becomes a variable
REM Done before delayed expansion is enabled, so a "!" in a value is kept
REM ========================================
set "SETTINGS_ERROR="
if exist "%CONFIG_DIR%\settings.json" (
    if not exist "%~dp0Read-Settings.ps1" (
        echo ERROR: settings.json found but Read-Settings.ps1 is missing in bin\.
        pause
        exit /b 1
    )
    for /f "usebackq tokens=1* delims==" %%A in (`powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Read-Settings.ps1" -Path "%CONFIG_DIR%\settings.json"`) do set "%%A=%%B"
)
if defined SETTINGS_ERROR (
    echo ERROR: Invalid settings.json. Fix it and run again.
    pause
    exit /b 1
)

setlocal enabledelayedexpansion

if not defined WORK_FOLDER if defined WAMP_WWW set "WORK_FOLDER=%WAMP_WWW%"
if not defined WORK_FOLDER set "WORK_FOLDER=C:\wamp64\www"
REM Pendrive = drive where this script lives
set "DISK=%~d0"

REM ========================================
REM Restore internet access for the logged user (whitelist applied at setup)
REM Non-fatal: a failed restore must never block collecting the exam copy below.
REM ========================================
if exist "%~dp0InternetWhitelist.ps1" (
    powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0InternetWhitelist.ps1" -Mode Remove
    set "INTERNET_RESTORE_EXIT=!ERRORLEVEL!"
) else (
    echo WARNING: InternetWhitelist.ps1 not found next to this script. Skipping internet whitelist restore.
)
if defined INTERNET_RESTORE_EXIT if not "!INTERNET_RESTORE_EXIT!"=="0" echo WARNING: Internet whitelist was NOT removed ^(code !INTERNET_RESTORE_EXIT!^). The next setup will clear it before applying anything new.
echo.

REM ========================================
REM Steps 1-3: Copy the project back to the pendrive (setting: copyProjectBack)
REM ========================================
if "%CFG_COPY_BACK%"=="0" (
    echo Copying the project back is disabled in settings.json. Skipping.
    if not "%CFG_CLEANUP%"=="0" echo WARNING: Cleanup may delete the project from %WORK_FOLDER% without a copy ^(if listed in cleanup-folders.txt^).
    goto :after_copy
)

REM Step 1: Pick the project (settings.json sourceFolder or SOURCE_FOLDER, otherwise scan WORK_FOLDER)
set "COPY_ALL="
if defined SOURCE_FOLDER (
    if exist "%WORK_FOLDER%\%SOURCE_FOLDER%\" (
        set "PROJECT=%SOURCE_FOLDER%"
        echo Using project: !PROJECT!
        goto :ask_destination
    )
    echo NOTE: "%SOURCE_FOLDER%" not found in %WORK_FOLDER% ^(student may have renamed it^). Scanning %WORK_FOLDER%...
)

set COUNT=0
for /d %%D in ("%WORK_FOLDER%\*") do (
    set /a COUNT+=1
    set "PROJECT_!COUNT!=%%~nxD"
)

if %COUNT%==0 (
    dir /b /a "%WORK_FOLDER%" 2>nul | findstr . >nul
    if errorlevel 1 (
        echo No project folder or files found in %WORK_FOLDER%. Nothing to copy.
        pause
        exit /b 1
    )
    echo No subfolder found in %WORK_FOLDER%, but files exist. Copying all contents...
    set "COPY_ALL=1"
    goto :ask_destination
)

if %COUNT%==1 (
    set "CHOICE=1"
    echo Found project: !PROJECT_1!
) else (
    echo Projects found in %WORK_FOLDER%:
    for /l %%I in (1,1,%COUNT%) do echo   %%I^) !PROJECT_%%I!
    echo   A^) Copy ALL contents from %WORK_FOLDER%
    set /p "CHOICE=Choose the project number to copy (or A for all): "
)

if /I "%CHOICE%"=="A" (
    set "COPY_ALL=1"
    goto :ask_destination
)
if not defined PROJECT_%CHOICE% (
    echo Invalid choice.
    pause
    exit /b 1
)
set "PROJECT=!PROJECT_%CHOICE%!"

:ask_destination
REM Step 2: Destination folder on the pendrive (settings.json destinationFolder, otherwise ask)
echo.
if defined CFG_DESTINATION_FOLDER (
    set "DEST_NAME=%CFG_DESTINATION_FOLDER%"
    echo Destination folder on %DISK%: !DEST_NAME!
) else (
    set /p "DEST_NAME=Destination folder on %DISK% (it is created if missing): "
)
if "%DEST_NAME%"=="" (
    echo No destination given.
    pause
    exit /b 1
)
for /f "delims=:*?<>|" %%A in ("%DEST_NAME%") do if not "%%A"=="%DEST_NAME%" (
    echo ERROR: Destination name has invalid characters.
    pause
    exit /b 1
)
if defined COPY_ALL (
    set "COPY_SRC=%WORK_FOLDER%"
    set "DEST=%DISK%\%DEST_NAME%"
) else (
    set "COPY_SRC=%WORK_FOLDER%\%PROJECT%"
    set "DEST=%DISK%\%DEST_NAME%\%PROJECT%"
)

REM If the destination folder already exists, copy to a numbered folder (name2, name3, ...) instead of merging into it
set "DEST_BASE=%PROJECT%"
set "DEST_PARENT=%DISK%\%DEST_NAME%"
if defined COPY_ALL (
    set "DEST_BASE=%DEST_NAME%"
    set "DEST_PARENT=%DISK%"
)
if not exist "!DEST!" goto :dest_ready
echo WARNING: "!DEST!" already exists. Copying to a numbered folder instead of merging.
set "DEST_N=2"
:find_free_dest
set "DEST=!DEST_PARENT!\!DEST_BASE!!DEST_N!"
if exist "!DEST!" (
    set /a DEST_N+=1
    goto :find_free_dest
)
echo Using numbered destination: "!DEST!"
:dest_ready

REM Step 3: Copy (robocopy exit codes below 8 mean success)
echo.
echo Copying "!COPY_SRC!" to "!DEST!"...
robocopy "!COPY_SRC!" "!DEST!" /E /COPY:DAT /R:2 /W:1 /NFL /NDL /NJH /NJS /NP
if %ERRORLEVEL% GEQ 8 (
    echo ERROR: Copy failed. Cleanup NOT executed.
    pause
    exit /b 1
)
echo Copy completed.

:after_copy

REM ========================================
REM Step 4: Stop the monitor (settings: monitorProcesses, monitorExternalDrive)
REM Its log is saved inside the copied project folder, or next to this script
REM when the project is not copied back
REM ========================================
set "MONITOR_ON="
if not "%CFG_MONITOR_PROCESSES%"=="0" set "MONITOR_ON=1"
if not "%CFG_MONITOR_DRIVE%"=="0" set "MONITOR_ON=1"
if not defined MONITOR_ON goto :after_monitor
if not exist "%~dp0Monitor.ps1" goto :after_monitor

set "LOG_DIR=%APP_ROOT%"
if not "%CFG_COPY_BACK%"=="0" set "LOG_DIR=%DEST%"
pushd "%LOG_DIR%"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Monitor.ps1" -Shutdown
set "MONITOR_EXIT=!ERRORLEVEL!"
popd
if not "!MONITOR_EXIT!"=="0" (
    echo.
    echo WARNING: Monitor log was NOT exported ^(code !MONITOR_EXIT!^).
    choice /C YN /M "Run cleanup anyway"
    if errorlevel 2 exit /b 1
)

:after_monitor

REM ========================================
REM Step 5: Run cleanup (setting: cleanup)
REM ========================================
echo.
if "%CFG_CLEANUP%"=="0" (
    echo Cleanup is disabled in settings.json. Skipping cleanup.
    REM Extension sync is its own setting: it still runs when the cleanup is off
    if not "%CFG_SYNC_EXTENSIONS%"=="0" if /I not "%SETUP_WAMP_SKIP_EXTENSION_SYNC%"=="1" if exist "%~dp0cleanup_wamp.bat" (
        echo Syncing VS Code extensions...
        call "%~dp0cleanup_wamp.bat" __SYNC_EXT__
    )
    goto :finished
)

if not exist "%~dp0cleanup_wamp.bat" (
    echo WARNING: cleanup_wamp.bat not found. Skipping cleanup.
    pause
    exit /b 1
)
REM Cleanup must run without delayed expansion (it was written for plain mode)
setlocal disabledelayedexpansion
set "CLEANUP_WAMP_NO_PAUSE=1"
call "%~dp0cleanup_wamp.bat"
set "CLEANUP_EXIT_CODE=%ERRORLEVEL%"
endlocal & set "CLEANUP_EXIT_CODE=%CLEANUP_EXIT_CODE%"
if not "%CLEANUP_EXIT_CODE%"=="0" (
    echo ERROR: Cleanup failed.
    if defined DEST echo Files were copied to !DEST!
    pause
    exit /b 1
)

:finished
echo.
echo Session finished.
if defined DEST echo Files saved at !DEST!
cd /d "%SystemRoot%"
if /I not "%FINISH_SESSION_NO_PAUSE%"=="1" pause
exit /b 0
