$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'SessionApp.Core.ps1')

$script:Failures = 0
function Assert-True {
    param([bool]$Condition, [string]$Name)
    if ($Condition) { Write-Host "PASS  $Name" } else { Write-Host "FAIL  $Name"; $script:Failures++ }
}
function Assert-Equal {
    param($Actual, $Expected, [string]$Name)
    Assert-True ($Actual -eq $Expected) "$Name (expected '$Expected', got '$Actual')"
}
function Test-HasIssue {
    param($Issues, [string]$Key)
    @($Issues | Where-Object { $_.Key -eq $Key }).Count -gt 0
}
function New-Fixture {
    $path = Join-Path ([IO.Path]::GetTempPath()) ('sessao-native-' + [guid]::NewGuid().ToString('N'))
    [IO.Directory]::CreateDirectory($path) | Out-Null
    $path
}
function Remove-Fixture {
    param([string]$Path)
    if (Test-Path -LiteralPath $Path) { [IO.Directory]::Delete($Path, $true) }
}
function Write-FixtureText {
    param([string]$Root, [string]$Text)
    $cfg = Join-Path $Root 'config'; if (-not [IO.Directory]::Exists($cfg)) { [IO.Directory]::CreateDirectory($cfg) | Out-Null }; [IO.File]::WriteAllText((Get-SessionSettingsPath $Root), $Text, [System.Text.UTF8Encoding]::new($false))
}
function Read-FixtureText {
    param([string]$Root)
    [IO.File]::ReadAllText((Get-SessionSettingsPath $Root), [System.Text.UTF8Encoding]::new($false))
}
function Get-Residue {
    param([string]$Root)
    @([IO.Directory]::GetFiles((Join-Path $Root 'config')) | ForEach-Object { [IO.Path]::GetFileName($_) } | Where-Object { $_ -like '.settings.json.*' })
}

# --- definitions and defaults ---
$keys = @($script:UiSettings | ForEach-Object { $_.Key })
Assert-Equal $keys.Count 16 'all 16 settings covered'
Assert-True (@($keys | Where-Object { -not $SettingDefinitions.ContainsKey($_) }).Count -eq 0) 'settings match reader definitions'
$defaults = Get-SessionDefaults
Assert-True ($defaults['cleanup'] -eq $true -and $defaults['destinationFolder'] -eq '') 'missing means documented defaults'
Assert-True ($defaults['blockInternet'] -eq $false -and $defaults['killMonitoredProcesses'] -eq $false) 'opt-in booleans default to false'

# --- strict JSON lexical validation ---
$badCases = @(
    '{"cleanup":false,}',
    '{"future":{"inner":true,}}',
    '{"future":NaN}',
    '{"future":{"thing":0x10}}',
    '{"future":{flag:true}}',
    '{"future":{"x":01}}',
    '{"future":{"x":undefined}}',
    '{"future":/*comment*/{"x":1}}'
)
$allBad = $true
foreach ($case in $badCases) {
    if (@(Test-SessionStrictJson $case).Count -eq 0) { $allBad = $false }
}
Assert-True $allBad 'strict lexical rules reject trailing comma, extensions, comments and broken strings'
Assert-True (@(Test-SessionStrictJson '{"future":{"x":1e2,"s":"a\u00e7"}}').Count -eq 0) 'valid exponent and Unicode escape accepted'

# --- invalid bytes preserved ---
$root = New-Fixture
try {
    $bad = '{"cleanup":false,}'
    Write-FixtureText $root $bad
    $state = Read-SessionSettings (Get-SessionSettingsPath $root)
    Assert-True (-not $state.IsValid) 'invalid trailing comma rejected by reader'
    $save = Save-SessionSettings $root (Get-SessionDefaults) $state.Revision
    Assert-Equal $save.Code 'INVALID_SETTINGS' 'invalid file is never overwritten'
    Assert-Equal (Read-FixtureText $root) $bad 'invalid bytes remain exact'
} finally { Remove-Fixture $root }

# --- unknown and untouched values ---
$root = New-Fixture
try {
    $original = '{"cleanup":true,"importDb":null,"future":{"thing":1,"text":"ok"},"sourceFolder":"PROVA"}'
    Write-FixtureText $root $original
    $state = Read-SessionSettings (Get-SessionSettingsPath $root)
    Assert-True ($state.IsValid -and $state.Values['sourceFolder'] -eq 'PROVA') 'valid nested unknown and case preserved'
    $values = @{}
    foreach ($setting in $script:UiSettings) { $values[$setting.Key] = $state.Values[$setting.Key] }
    $values['cleanup'] = $false
    $values['sourceFolder'] = 'prova'
    $save = Save-SessionSettings $root $values $state.Revision
    Assert-True ($save.Ok) 'save with unknown key succeeds'
    $text = Read-FixtureText $root
    Assert-True ($text.Contains('"future": {"thing":1,"text":"ok"}')) 'unknown raw value preserved'
    Assert-True ($text.Contains('"importDb": null')) 'untouched null preserved'
    Assert-True ($text.Contains('"sourceFolder": "prova"')) 'case-sensitive text edit applied'
    Assert-Equal (Get-Residue $root).Count 0 'successful replace leaves no backup/temp'
} finally { Remove-Fixture $root }

# --- case-only edit is a real edit ---
$root = New-Fixture
try {
    Write-FixtureText $root '{"sourceFolder":"PROVA"}'
    $state = Read-SessionSettings (Get-SessionSettingsPath $root)
    $values = @{}
    foreach ($setting in $script:UiSettings) { $values[$setting.Key] = $state.Values[$setting.Key] }
    $values['sourceFolder'] = 'PROVA'
    $built = Build-SessionSettingsText $state $values
    Assert-True ($built.ChangedKeys.Count -eq 0) 'identical case is no change'
    $values['sourceFolder'] = 'prova'
    $built = Build-SessionSettingsText $state $values
    Assert-True ($built.ChangedKeys -contains 'sourceFolder') 'PROVA -> prova is a change'
} finally { Remove-Fixture $root }

# --- missing save and empty creation ---
$root = New-Fixture
try {
    $state = Read-SessionSettings (Get-SessionSettingsPath $root)
    $values = Get-SessionDefaults
    $values['cleanup'] = $false
    $save = Save-SessionSettings $root $values $state.Revision
    Assert-True ($save.Ok) 'save creates a missing settings.json'
    Assert-True ((Read-FixtureText $root).Contains('"cleanup": false')) 'created file contains change'
    Assert-Equal (Get-Residue $root).Count 0 'no temporary residue after create'
} finally { Remove-Fixture $root }

$root = New-Fixture
try {
    $created = New-SessionEmptySettingsFile $root
    Assert-True ($created.Created -eq $true -and $created.Revision) 'empty create returns exclusive published revision'
    $state = Read-SessionSettings (Get-SessionSettingsPath $root)
    Assert-Equal $state.Revision $created.Revision 'empty create revision matches readback'
    $second = New-SessionEmptySettingsFile $root
    Assert-True ($second.Created -eq $false) 'existing file is never replaced by empty create'
} finally { Remove-Fixture $root }

# Model regression: a file appearing after confirmation cannot satisfy exclusive create.
$root = New-Fixture
try {
    $external = '{"cleanup":false,"copyProjectBack":false}'
    Write-FixtureText $root $external
    $created = New-SessionEmptySettingsFile $root
    Assert-True ($created.Created -eq $false) 'file appearing after confirmation forces reconfirmation'
    Assert-Equal (Read-FixtureText $root) $external 'appearing external file is preserved'
} finally { Remove-Fixture $root }

# --- conflict, backup retention, safe failure ---
$root = New-Fixture
try {
    $original = '{"cleanup":true}'
    $external = '{"cleanup":true,"external":"B"}'
    Write-FixtureText $root $original
    $state = Read-SessionSettings (Get-SessionSettingsPath $root)
    $values = Get-SessionDefaults
    $values['startWamp'] = $false
    $save = Save-SessionSettings $root $values $state.Revision {
        param($source, $target, $backup)
        [IO.File]::WriteAllText($backup, $external, [System.Text.UTF8Encoding]::new($false))
        [IO.File]::Copy($source, $target, $true)
        [IO.File]::Delete($source)
    }
    Assert-Equal $save.Code 'CONFLICT' 'displaced external bytes are a conflict'
    Assert-Equal ([IO.File]::ReadAllText($save.RecoveryPath)) $external 'exact displaced backup retained'
    Assert-True ($save.RecoveryPath -like '*.bak') 'conflict reports backup path'
} finally { Remove-Fixture $root }

$root = New-Fixture
try {
    $original = '{"cleanup":true}'
    Write-FixtureText $root $original
    $state = Read-SessionSettings (Get-SessionSettingsPath $root)
    $values = Get-SessionDefaults
    $values['startWamp'] = $false
    $save = Save-SessionSettings $root $values $state.Revision {
        param($source, $target, $backup)
        [IO.File]::WriteAllText($backup, $original, [System.Text.UTF8Encoding]::new($false))
        [IO.File]::Copy($source, $target, $true)
        [IO.File]::Delete($source)
        throw 'falha simulada depois da substituição'
    }
    Assert-Equal $save.Code 'WRITE_FAILED' 'post-replace exception is a write failure'
    Assert-True ($save.RecoveryPath -and [IO.File]::Exists($save.RecoveryPath)) 'backup retained after uncertain replace'
    Assert-Equal ([IO.File]::ReadAllText($save.RecoveryPath)) $original 'only surviving predecessor bytes retained'
} finally { Remove-Fixture $root }

$root = New-Fixture
try {
    Write-FixtureText $root '{"cleanup":true}'
    $state = Read-SessionSettings (Get-SessionSettingsPath $root)
    Write-FixtureText $root '{"cleanup":false,"external":"before"}'
    $external = Read-FixtureText $root
    $save = Save-SessionSettings $root (Get-SessionDefaults) $state.Revision
    Assert-Equal $save.Code 'CONFLICT' 'revision change before save is conflict'
    Assert-Equal (Read-FixtureText $root) $external 'external file untouched on early conflict'
} finally { Remove-Fixture $root }

# --- BOM preservation ---
$root = New-Fixture
try {
    $json = '{"cleanup":true}'
    $bytes = [byte[]](@(0xEF,0xBB,0xBF) + [System.Text.UTF8Encoding]::new($false).GetBytes($json))
    $cfg = Join-Path $root 'config'; if (-not [IO.Directory]::Exists($cfg)) { [IO.Directory]::CreateDirectory($cfg) | Out-Null }; [IO.File]::WriteAllBytes((Get-SessionSettingsPath $root), $bytes)
    $state = Read-SessionSettings (Get-SessionSettingsPath $root)
    $values = Get-SessionDefaults
    $values['cleanup'] = $false
    $save = Save-SessionSettings $root $values $state.Revision
    Assert-True ($save.Ok) 'BOM file saves'
    $after = [IO.File]::ReadAllBytes((Get-SessionSettingsPath $root))
    Assert-True ($after[0] -eq 0xEF -and $after[1] -eq 0xBB -and $after[2] -eq 0xBF) 'BOM preserved'
} finally { Remove-Fixture $root }

# --- environment canonicalization ---
$base = @{
    PATH='C:\Windows;C:\Windows\System32\WindowsPowerShell\v1.0'
    WAMP_WWW='X:\ambient'; WORK_FOLDER='X:\ambient2'; SOURCE_FOLDER='ambient'; DB_FILE='stale.sql'; CFG_CLEANUP='0'; WAMP_AUTOSTART='0'; CFG_BLOCK_INTERNET='1'
    USER_PROFILE_ROOT='C:\Users\x'; DOC_PATH='D:\x'; DOCS_PATH='D:\x'; ALUNO_PROFILE='C:\Users\aluno'; EXTENSION_LIST='x.txt'; CLEANUP_FOLDER_LIST='y.txt'
    MYSQL_PASS='keep'
}
$values = Get-SessionDefaults
$values['cleanup'] = $false
$values['startWamp'] = $false
$values['copyProject'] = $false
$values['workFolder'] = 'E:\provas'
$values['sourceFolder'] = 'prova'
$values['dbFile'] = 'banco.sql'
$values['destinationFolder'] = 'resultados'
$env = Get-SessionChildEnvironment -Values $values -BaseEnvironment $base -PowerShellDirectory 'C:\Windows\System32\WindowsPowerShell\v1.0'
Assert-Equal $env['CFG_CLEANUP'] '0' 'confirmed cleanup false preseeded'
Assert-Equal $env['CFG_BLOCK_INTERNET'] '0' 'confirmed blockInternet false preseeded over ambient'
Assert-Equal $env['WAMP_AUTOSTART'] '0' 'confirmed startWamp false preseeded'
Assert-Equal $env['CFG_COPY_PROJECT'] '0' 'confirmed copy false preseeded'
Assert-Equal $env['WORK_FOLDER'] 'E:\provas' 'confirmed work folder canonicalized'
Assert-True (-not $env.ContainsKey('WAMP_WWW')) 'ambient WAMP_WWW stripped'
Assert-Equal $env['SETUP_WAMP_NO_PAUSE'] '1' 'setup closes terminal on success when launched from app'
Assert-Equal $env['FINISH_SESSION_NO_PAUSE'] '1' 'finish closes terminal on success when launched from app'
Assert-Equal $env['SOURCE_FOLDER'] 'prova' 'confirmed source folder canonicalized'
Assert-Equal $env['DB_FILE'] 'banco.sql' 'confirmed DB file canonicalized'
Assert-True (-not $env.ContainsKey('USER_PROFILE_ROOT') -and -not $env.ContainsKey('DOC_PATH') -and -not $env.ContainsKey('ALUNO_PROFILE') -and -not $env.ContainsKey('CLEANUP_FOLDER_LIST')) 'cleanup ambient paths stripped'
Assert-Equal $env['NoDefaultCurrentDirectoryInExePath'] '1' 'current-directory executable lookup disabled'
Assert-True ($env['PATH'].StartsWith('C:\Windows\System32\WindowsPowerShell\v1.0;')) 'trusted PowerShell dir prepended'
Assert-Equal (@($env['PATH'] -split ';' | Where-Object { $_ -ieq 'C:\Windows\System32\WindowsPowerShell\v1.0' }).Count) 1 'trusted PowerShell dir deduplicated'

# --- workflow issues ---
$values = Get-SessionDefaults
$values['workFolder'] = 'E:\provas'
$values['destinationFolder'] = 'provas\resultados'
$values['cleanup'] = $true
$values['copyProjectBack'] = $true
$issues = @(Get-SessionWorkflowIssues 'finish' $values 'E:\pendrive')
Assert-True (Test-HasIssue $issues 'destinationFolder') 'finish copy+cleanup rejects destination inside work folder'
$values['destinationFolder'] = 'resultados'
Assert-True (-not (Test-HasIssue @(Get-SessionWorkflowIssues 'finish' $values 'E:\pendrive') 'destinationFolder')) 'safe destination accepted'
$values['destinationFolder'] = 'provas\resultados'
$values['copyProjectBack'] = $false
Assert-True (-not (Test-HasIssue @(Get-SessionWorkflowIssues 'finish' $values 'E:\pendrive') 'destinationFolder')) 'copy off skips destination restriction'
$values = Get-SessionDefaults
$values['sourceFolder'] = 'api/prova'
Assert-True (Test-HasIssue @(Get-SessionWorkflowIssues 'setup' $values 'C:\pendrive') 'sourceFolder') 'setup source restriction applies'
Assert-True (-not (Test-HasIssue @(Get-SessionWorkflowIssues 'finish' $values 'C:\pendrive') 'sourceFolder')) 'finish does not apply setup source restriction'

# --- impact ---
$values = Get-SessionDefaults
$values['cleanup'] = $false
$values['removeMacosJunk'] = $true
$impact = Get-SessionImpact 'setup' $values
Assert-True (@($impact.Items | Where-Object { $_.Text -like 'Os metadados do macOS*' }).Count -gt 0) 'metadata removal disclosed independently of cleanup'
Assert-True (@($impact.Items | Where-Object { $_.Text -like '*.DS_Store*' }).Count -gt 0) 'metadata removal names the macOS files'
$values['syncExtensions'] = $false
$impact = Get-SessionImpact 'setup' $values
Assert-True (@($impact.Items | Where-Object { $_.Text -like 'As extens*VS Code n*o ser*alteradas*' }).Count -gt 0) 'extension sync off is disclosed'
$values['syncExtensions'] = $true
$impact = Get-SessionImpact 'finish' $values
Assert-True (@($impact.Items | Where-Object { $_.Text -like '*extensions.txt*' }).Count -gt 0) 'extension sync on is disclosed when finishing'
$values['blockInternet'] = $true
$impact = Get-SessionImpact 'setup' $values
Assert-True (@($impact.Items | Where-Object { $_.Text -like '*allowed-hosts.txt*' }).Count -gt 0) 'internet cut on is disclosed with the whitelist file'
$values['blockInternet'] = $false
$impact = Get-SessionImpact 'setup' $values
Assert-True (@($impact.Items | Where-Object { $_.Text -like '*allowed-hosts.txt*' }).Count -eq 0) 'internet cut off carries no whitelist disclosure'

# --- confirmed snapshot ---
$values = Get-SessionDefaults
$values['cleanup'] = $false
$state = [pscustomobject]@{ IsValid=$true; Revision='rev-a'; Values=$values }
$signature = Get-SessionBehaviorSignature $values
Assert-True (Test-SessionConfirmedSettings $state 'rev-a' $signature) 'matching confirmed snapshot accepted'
$changed = @{}
foreach ($key in $values.Keys) { $changed[$key] = $values[$key] }
$changed['cleanup'] = $true
$state2 = [pscustomobject]@{ IsValid=$true; Revision='rev-a'; Values=$changed }
Assert-True (-not (Test-SessionConfirmedSettings $state2 'rev-a' $signature)) 'changed confirmed behavior rejected'

# --- launch plan ---
$root = New-Fixture
try {
    $binDir = Join-Path $root 'bin'; [IO.Directory]::CreateDirectory($binDir) | Out-Null; [IO.File]::WriteAllText((Join-Path $binDir 'setup_session.bat'), '@echo off')
    $plan = Get-SessionLaunchPlan -ProjectRoot $root -Mode 'setup' -Platform 'win32' -SystemRoot 'D:\Windows'
    Assert-True ($plan.Ok -and $plan.Arguments.Count -eq 3 -and $plan.Arguments[2] -eq '.\bin\setup_session.bat') 'fixed setup launch plan'
    $missing = Get-SessionLaunchPlan -ProjectRoot $root -Mode 'finish' -Platform 'win32'
    Assert-Equal $missing.Code 'SCRIPT_MISSING' 'missing finish script blocked'
    $mac = Get-SessionLaunchPlan -ProjectRoot $root -Mode 'setup' -Platform 'darwin'
    Assert-Equal $mac.Code 'WINDOWS_ONLY' 'non-Windows launch blocked'
} finally { Remove-Fixture $root }

# --- capture evidence (no launch) ---
$root = New-Fixture
try {
    $basePath = Join-Path $root 'capture'
    $evidence = New-SessionCaptureEvidence -FixtureRoot $root -CaptureBase $basePath
    Assert-Equal $evidence.SavedSourceFolder 'captura-fixture' 'capture edit saved to fixture'
    Assert-True (Test-Path -LiteralPath ($basePath + '.json')) 'capture JSON evidence written'
} finally { Remove-Fixture $root }

# --- internet whitelist parsing/PAC (pure logic, no registry access) ---
$root = New-Fixture
try {
    $cfg = Join-Path $root 'config'; [IO.Directory]::CreateDirectory($cfg) | Out-Null
    $whitelistPath = Get-InternetWhitelistPath $root
    [IO.File]::WriteAllText($whitelistPath, "# comentário`r`n`r`nexample.com`r`n*.Escola.BR`r`n.exato.com`r`nhttps://www.Pagina.com/Matricula?x=1`r`nEXAMPLE.com`r`nbad host`r`n*`r`n", [System.Text.UTF8Encoding]::new($false))
    $whitelist = Read-InternetWhitelist $whitelistPath
    Assert-Equal @($whitelist.Entries).Count 4 'comments, blanks and duplicates are dropped'
    Assert-Equal @($whitelist.InvalidLines).Count 2 'invalid lines are reported, not fatal'
    Assert-True ((@($whitelist.Entries | ForEach-Object { $_.Host }) -join ',') -eq 'example.com,escola.br,exato.com,www.pagina.com') 'hosts are normalized from wildcard, exact and URL entries'
    $pac = New-InternetWhitelistPacScript @($whitelist.Entries)
    Assert-True ($pac.Contains('host === "localhost"')) 'PAC always allows localhost'
    Assert-True ($pac.Contains('"example.com"') -and $pac.Contains('dnsDomainIs(host, "." + suffixes[i])')) 'PAC suffix entry allows subdomains'
    Assert-True ($pac.Contains('"escola.br"') -and $pac.Contains('dnsDomainIs(host, "." + subdomains[i])')) 'PAC wildcard entry requires a subdomain'
    Assert-True ($pac.Contains('"exato.com"') -and $pac.Contains('host === exacts[i]')) 'PAC exact entry matches only the host'
    Assert-True ($pac.Contains('return "PROXY 127.0.0.1:9"')) 'PAC sends everything else to a dead proxy'
    $patterns = @(Get-InternetWhitelistBrowserPatterns @($whitelist.Entries))
    Assert-True ($patterns[0] -eq 'localhost' -and $patterns -contains 'https://www.pagina.com/matricula') 'browser patterns keep implicit localhost and URL paths'
} finally { Remove-Fixture $root }

$root = New-Fixture
try {
    $created = Ensure-InternetWhitelistFile $root
    Assert-True ($created.Created -and [IO.File]::Exists($created.Path)) 'missing whitelist file is created with the template'
    [IO.File]::WriteAllText($created.Path, "custom.example`r`n", [System.Text.UTF8Encoding]::new($false))
    $again = Ensure-InternetWhitelistFile $root
    Assert-True (-not $again.Created -and [IO.File]::ReadAllText($again.Path).Contains('custom.example')) 'existing whitelist file is never overwritten'
} finally { Remove-Fixture $root }

# --- controller source invariants (no runtime C# and no absent-file lockout) ---
$appSource = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'SessionApp.ps1'))
Assert-True (-not $appSource.Contains('Add-Type -TypeDefinition')) 'controller does not compile C# for DPI'
Assert-True (-not $appSource.Contains('Enable-DpiAwareness')) 'controller does not call custom DPI loader'
Assert-True ($appSource.Contains('Set-FormEnabled (-not $script:Running)')) 'missing/valid defaults leave the form editable'
Assert-True ($appSource.Contains('Created -ne $true')) 'first-run launch requires exclusive creation'
Assert-True ($appSource.Contains('Test-SessionConfirmedSettings')) 'launch rechecks persisted confirmed snapshot'

if ($script:Failures -gt 0) { Write-Host "$script:Failures test(s) failed"; exit 1 }
Write-Host 'All native tests passed'
