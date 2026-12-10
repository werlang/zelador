# Plain assertion tests for Read-Settings.ps1 (settings.json validation and env mapping).
# Run:  powershell -NoProfile -File tests\Read-Settings.Tests.ps1   (exit code 0 = all passed)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\bin\Read-Settings.ps1')

$script:failures = 0
function Assert-True {
    param([bool]$Condition, [string]$Name)
    if ($Condition) { Write-Host "PASS  $Name" } else { Write-Host "FAIL  $Name"; $script:failures++ }
}

# --- every setting maps to its variable ---
$r = ConvertFrom-SettingsJson @'
{
  "cleanup": false, "syncExtensions": false, "workFolder": "D:\\provas", "sourceFolder": "prova-01", "removeMacosJunk": true,
  "startWamp": false, "importDb": true, "dbFile": "banco.sql", "copyProject": false,
  "monitorProcesses": true, "killMonitoredProcesses": false, "monitorExternalDrive": false, "blockInternet": true,
  "openInVscode": false, "copyProjectBack": true, "destinationFolder": "resultados"
}
'@
Assert-True ($r.Errors.Count -eq 0 -and $r.Warnings.Count -eq 0) 'a complete valid file has no errors or warnings'
Assert-True ($r.Variables.Count -eq 16) 'all 16 settings are translated'
Assert-True ($r.Variables['CFG_BLOCK_INTERNET'] -eq '1') 'blockInternet true becomes 1'
Assert-True ($r.Variables['CFG_KILL_MONITORED_PROCESSES'] -eq '0') 'killMonitoredProcesses maps to its variable'
Assert-True ($r.Variables['CFG_CLEANUP'] -eq '0') 'cleanup false becomes 0'
Assert-True ($r.Variables['CFG_REMOVE_MACOS_JUNK'] -eq '1') 'removeMacosJunk true becomes 1'
Assert-True ($r.Variables['WAMP_AUTOSTART'] -eq '0') 'startWamp maps to WAMP_AUTOSTART'
Assert-True ($r.Variables['WORK_FOLDER'] -eq 'D:\provas') 'workFolder maps to WORK_FOLDER'
Assert-True ($r.Variables['SOURCE_FOLDER'] -eq 'prova-01') 'sourceFolder maps to SOURCE_FOLDER'
Assert-True ($r.Variables['DB_FILE'] -eq 'banco.sql') 'dbFile maps to DB_FILE'
Assert-True ($r.Variables['CFG_SYNC_EXTENSIONS'] -eq '0') 'syncExtensions maps to CFG_SYNC_EXTENSIONS'
Assert-True ($r.Variables['CFG_MONITOR_PROCESSES'] -eq '1') 'monitorProcesses maps to CFG_MONITOR_PROCESSES'
Assert-True ($r.Variables['CFG_DESTINATION_FOLDER'] -eq 'resultados') 'destinationFolder maps to CFG_DESTINATION_FOLDER'
Assert-True ($r.Variables['CFG_COPY_BACK'] -eq '1' -and $r.Variables['CFG_COPY_PROJECT'] -eq '0') 'copyProjectBack and copyProject are independent'

# --- missing settings keep the batch defaults ---
$r = ConvertFrom-SettingsJson '{ "cleanup": false }'
Assert-True ($r.Variables.Count -eq 1) 'only the present settings are printed'
$r = ConvertFrom-SettingsJson '{}'
Assert-True ($r.Errors.Count -eq 0 -and $r.Variables.Count -eq 0) 'an empty object means all defaults'
$r = ConvertFrom-SettingsJson '{ "sourceFolder": "   ", "dbFile": "", "importDb": null }'
Assert-True ($r.Errors.Count -eq 0 -and $r.Variables.Count -eq 0) 'blank strings and null mean not set'
$r = ConvertFrom-SettingsJson '{ "sourcefolder": "x", "CLEANUP": false }'
Assert-True ($r.Variables['SOURCE_FOLDER'] -eq 'x' -and $r.Variables['CFG_CLEANUP'] -eq '0') 'setting names are case-insensitive'

# --- invalid files are errors, never silently ignored ---
$r = ConvertFrom-SettingsJson '{ "cleanup": '
Assert-True ($r.Errors.Count -eq 1) 'broken JSON is an error'
$r = ConvertFrom-SettingsJson '[ true ]'
Assert-True ($r.Errors.Count -eq 1) 'a JSON array is an error'
$r = ConvertFrom-SettingsJson '"cleanup"'
Assert-True ($r.Errors.Count -eq 1) 'a JSON string is an error'
$r = ConvertFrom-SettingsJson ''
Assert-True ($r.Errors.Count -eq 1) 'an empty file is an error'
$r = ConvertFrom-SettingsJson '{ "cleanup": "yes" }'
Assert-True ($r.Errors.Count -eq 1 -and $r.Variables.Count -eq 0) 'a string where a boolean is expected is an error'
$r = ConvertFrom-SettingsJson '{ "copyProject": 1 }'
Assert-True ($r.Errors.Count -eq 1) 'a number where a boolean is expected is an error'
$r = ConvertFrom-SettingsJson '{ "sourceFolder": true }'
Assert-True ($r.Errors.Count -eq 1) 'a boolean where a string is expected is an error'
$r = ConvertFrom-SettingsJson '{ "sourceFolder": "a\"b" }'
Assert-True ($r.Errors.Count -eq 1) 'double quotes in a string are an error'
$r = ConvertFrom-SettingsJson '{ "dbFile": "public/api/banco.sql" }'
Assert-True ($r.Errors.Count -eq 0 -and $r.Variables['DB_FILE'] -eq 'public/api/banco.sql') 'dbFile may be a relative path'
foreach ($bad in @('..\\banco.sql', 'api/../../banco.sql', '/banco.sql', '\\banco.sql', 'C:\\banco.sql')) {
    $r = ConvertFrom-SettingsJson ('{ "dbFile": "' + $bad + '" }')
    Assert-True ($r.Errors.Count -eq 1) "dbFile '$bad' escaping the project folder is an error"
}
$r = ConvertFrom-SettingsJson '{ "dbFile": "my..file.sql" }'
Assert-True ($r.Errors.Count -eq 0) 'dots inside a file name are fine'
$r = ConvertFrom-SettingsJson '{ "llmProcesses": "ollama", "monitorLocalLlm": true }'
Assert-True ($r.Errors.Count -eq 0 -and $r.Warnings.Count -eq 2 -and $r.Variables.Count -eq 0) 'the old process settings are now unknown settings (use monitored-processes.txt)'

# --- typos are reported but do not stop the run ---
$r = ConvertFrom-SettingsJson '{ "cleanUp": true, "clenaup": false }'
Assert-True ($r.Errors.Count -eq 0 -and $r.Warnings.Count -eq 1 -and $r.Variables['CFG_CLEANUP'] -eq '1') 'an unknown setting is a warning'

if ($script:failures -gt 0) { Write-Host "$script:failures test(s) failed"; exit 1 }
Write-Host 'All tests passed'
