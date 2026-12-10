<#
.SYNOPSIS
    Cuts internet for the current Windows user except localhost and config\allowed-hosts.txt,
    without administrator rights, and later restores the previous per-user settings.

.DESCRIPTION
    .\InternetWhitelist.ps1 -Mode Apply
        Reads allowed-hosts.txt (one host/URL per line), writes a PAC script under
        %LOCALAPPDATA%\Zelador, points the per-user WinINET proxy auto-configuration at it
        (allowed hosts DIRECT, everything else to a dead proxy) and sets the Chrome/Edge
        HKCU policies URLBlocklist=* plus URLAllowlist. The first apply backs up the values
        it replaces into internet-whitelist-state.json; a failed apply rolls back from that
        backup. Browser policies have dynamic refresh, but already-open non-browser apps
        may need a restart to pick up the new proxy settings.

    .\InternetWhitelist.ps1 -Mode Remove
        Restores the backed-up HKCU values and deletes the PAC/state files. With no saved
        state this is a no-op (it never touches settings Zelador did not replace).

    Scope: HKCU only. This covers the logged-in profile and programs that honor the system
    proxy / Chromium policies. Programs that ignore the proxy, other user profiles, the
    network itself and a student's phone are NOT affected.
#>
[CmdletBinding()]
param(
    [ValidateSet('Apply', 'Remove')][string]$Mode = 'Apply',
    [string]$WhitelistPath,
    [string]$StatePath,
    [string]$PacPath,
    [string]$RegistryRoot = 'HKCU:'
)
$ErrorActionPreference = 'Stop'
$script:ProjectRoot = Split-Path -Parent $PSScriptRoot
. (Join-Path (Join-Path $script:ProjectRoot 'native') 'SessionApp.Core.ps1')

function Get-InternetWhitelistManagedKeys {
    @(
        [pscustomobject]@{ Id='internetSettings'; RelativePath='Software\Microsoft\Windows\CurrentVersion\Internet Settings'; Mode='Named'; Names=@('AutoConfigURL', 'AutoDetect', 'ProxyEnable', 'ProxyServer', 'ProxyOverride'); Optional=$false }
        [pscustomobject]@{ Id='chromeBlocklist'; RelativePath='Software\Policies\Google\Chrome\URLBlocklist'; Mode='All'; Names=@(); Optional=$true }
        [pscustomobject]@{ Id='chromeAllowlist'; RelativePath='Software\Policies\Google\Chrome\URLAllowlist'; Mode='All'; Names=@(); Optional=$true }
        [pscustomobject]@{ Id='chromeProxy'; RelativePath='Software\Policies\Google\Chrome'; Mode='Named'; Names=@('ProxyMode', 'ProxyPacUrl'); Optional=$true }
        [pscustomobject]@{ Id='edgeBlocklist'; RelativePath='Software\Policies\Microsoft\Edge\URLBlocklist'; Mode='All'; Names=@(); Optional=$true }
        [pscustomobject]@{ Id='edgeAllowlist'; RelativePath='Software\Policies\Microsoft\Edge\URLAllowlist'; Mode='All'; Names=@(); Optional=$true }
        [pscustomobject]@{ Id='edgeProxy'; RelativePath='Software\Policies\Microsoft\Edge'; Mode='Named'; Names=@('ProxyMode', 'ProxyPacUrl'); Optional=$true }
    )
}
function Test-RegistryPermissionDenied {
    param($ErrorRecord)
    if ($null -eq $ErrorRecord) { return $false }
    if ($ErrorRecord.CategoryInfo -and $ErrorRecord.CategoryInfo.Category -eq [System.Management.Automation.ErrorCategory]::PermissionDenied) { return $true }
    $ex = $ErrorRecord.Exception
    while ($ex) {
        if ($ex -is [System.UnauthorizedAccessException] -or $ex -is [System.Security.SecurityException]) { return $true }
        $ex = $ex.InnerException
    }
    $false
}
function Get-ManagedRegistryPath {
    param([string]$RegistryRoot, [string]$RelativePath)
    Join-Path $RegistryRoot $RelativePath
}
function Resolve-InternetWhitelistLocalPath {
    param([string]$RequestedPath, [string]$FallbackPath)
    if ($RequestedPath) { return [IO.Path]::GetFullPath($RequestedPath) }
    [IO.Path]::GetFullPath($FallbackPath)
}
function Get-ZeladorLocalDirectory {
    $localAppData = if ($env:LOCALAPPDATA) { $env:LOCALAPPDATA } else { Join-Path $HOME 'AppData\Local' }
    Join-Path $localAppData 'Zelador'
}
function Resolve-InternetWhitelistPaths {
    param([string]$RequestedWhitelistPath, [string]$RequestedStatePath, [string]$RequestedPacPath)
    $localDir = Get-ZeladorLocalDirectory
    [pscustomobject]@{
        WhitelistPath = Resolve-InternetWhitelistLocalPath $RequestedWhitelistPath (Get-InternetWhitelistPath $script:ProjectRoot)
        StatePath = Resolve-InternetWhitelistLocalPath $RequestedStatePath (Join-Path $localDir 'internet-whitelist-state.json')
        PacPath = Resolve-InternetWhitelistLocalPath $RequestedPacPath (Join-Path $localDir 'whitelist.pac')
    }
}
function Get-RegistryValueSnapshot {
    param([string]$Path, [string]$Name)
    $snapshot = [pscustomobject]@{ Exists=$false; Name=$Name; Kind='String'; Value=$null }
    if (-not (Test-Path -LiteralPath $Path)) { return $snapshot }
    $key = Get-Item -LiteralPath $Path
    $actualName = $null
    foreach ($existingName in @($key.GetValueNames())) {
        if ($existingName -ieq $Name) { $actualName = $existingName; break }
    }
    if ($null -eq $actualName) { return $snapshot }
    $value = $key.GetValue($actualName)
    $kind = $key.GetValueKind($actualName).ToString()
    if ($kind -eq 'Binary' -or $kind -eq 'MultiString') { $value = @($value) }
    [pscustomobject]@{ Exists=$true; Name=$actualName; Kind=$kind; Value=$value }
}
function Get-InternetWhitelistOriginalState {
    param([string]$RegistryRoot = 'HKCU:')
    $original = [pscustomobject]@{}
    foreach ($managed in (Get-InternetWhitelistManagedKeys)) {
        $path = Get-ManagedRegistryPath $RegistryRoot $managed.RelativePath
        $values = [pscustomobject]@{}
        if (Test-Path -LiteralPath $path) {
            $names = if ($managed.Mode -eq 'All') { @((Get-Item -LiteralPath $path).GetValueNames()) } else { @($managed.Names) }
            foreach ($name in $names) {
                if (-not $name) { continue }
                $values | Add-Member -NotePropertyName $name -NotePropertyValue (Get-RegistryValueSnapshot $path $name)
            }
        }
        $original | Add-Member -NotePropertyName $managed.Id -NotePropertyValue ([pscustomobject]@{ KeyExists=(Test-Path -LiteralPath $path); Values=$values })
    }
    $original
}
function Set-RegistryValue {
    param([string]$Path, [string]$Name, $Value, [string]$Kind = 'String')
    if (-not $Name) { return }
    if (-not (Test-Path -LiteralPath $Path)) { New-Item -Path $Path -Force | Out-Null }
    Remove-ItemProperty -LiteralPath $Path -Name $Name -ErrorAction SilentlyContinue
    $typedValue = $null
    switch ($Kind) {
        'DWord' { $typedValue = [int]$Value }
        'QWord' { $typedValue = [long]$Value }
        'Binary' { $typedValue = [byte[]]$Value }
        'MultiString' { $typedValue = [string[]]@($Value) }
        default { $typedValue = [string]$Value }
    }
    New-ItemProperty -LiteralPath $Path -Name $Name -Value $typedValue -PropertyType $Kind -Force | Out-Null
}
function Remove-RegistryValue {
    param([string]$Path, [string]$Name)
    if (-not $Name) { return }
    if (Test-Path -LiteralPath $Path) { Remove-ItemProperty -LiteralPath $Path -Name $Name -ErrorAction SilentlyContinue }
}
function Clear-RegistryValues {
    param([string]$Path)
    if (-not (Test-Path -LiteralPath $Path)) { return }
    foreach ($name in @((Get-Item -LiteralPath $Path).GetValueNames())) {
        if (-not $name) { continue }
        Remove-ItemProperty -LiteralPath $Path -Name $name -ErrorAction SilentlyContinue
    }
}
function Get-InternetWhitelistProxyOverride {
    param([object[]]$Entries)
    $items = New-Object System.Collections.Generic.List[string]
    foreach ($base in @('<local>', 'localhost', '127.0.0.1')) { $items.Add($base) }
    foreach ($entry in @($Entries | Where-Object { $null -ne $_ })) {
        $hostText = ([string]$entry.Host).ToLowerInvariant()
        if (-not $hostText) { continue }
        $isLiteral = $hostText -eq 'localhost' -or $hostText -match '^\d{1,3}(\.\d{1,3}){3}$' -or $hostText.Contains(':')
        if ($isLiteral -or $entry.MatchType -eq 'Exact') {
            if (-not $items.Contains($hostText)) { $items.Add($hostText) }
        } elseif ($entry.MatchType -eq 'Subdomain') {
            $wild = '*.' + $hostText
            if (-not $items.Contains($wild)) { $items.Add($wild) }
        } else {
            if (-not $items.Contains($hostText)) { $items.Add($hostText) }
            $wild = '*.' + $hostText
            if (-not $items.Contains($wild)) { $items.Add($wild) }
        }
    }
    $items -join ';'
}
function Set-InternetWhitelistRegistryValues {
    param([object[]]$Entries, [string]$PacUri, [string]$RegistryRoot = 'HKCU:', [string]$BrowserPacUri = $null)
    $entryList = @($Entries | Where-Object { $null -ne $_ })
    $patterns = @(Get-InternetWhitelistBrowserPatterns $entryList)
    $proxyOverride = Get-InternetWhitelistProxyOverride $entryList
    $effectiveBrowserPacUri = if ($BrowserPacUri) { $BrowserPacUri } else { $PacUri }
    $skippedPolicies = New-Object System.Collections.Generic.List[string]
    foreach ($managed in (Get-InternetWhitelistManagedKeys)) {
        $path = Get-ManagedRegistryPath $RegistryRoot $managed.RelativePath
        try {
            if ($managed.Id -eq 'internetSettings') {
                # Remove AutoConfigURL so Chrome/Edge/WinINET enforce the manual dead proxy + ProxyOverride
                # instead of falling back to DIRECT on a blocked file:// PAC URL.
                Remove-RegistryValue $path 'AutoConfigURL'
                Set-RegistryValue $path 'AutoDetect' 0 'DWord'
                Set-RegistryValue $path 'ProxyEnable' 1 'DWord'
                Set-RegistryValue $path 'ProxyServer' '127.0.0.1:9' 'String'
                Set-RegistryValue $path 'ProxyOverride' $proxyOverride 'String'
            } elseif ($managed.Id -like '*Blocklist') {
                Clear-RegistryValues $path
                Set-RegistryValue $path '1' '*' 'String'
            } elseif ($managed.Id -like '*Allowlist') {
                Clear-RegistryValues $path
                for ($i = 0; $i -lt $patterns.Count; $i++) {
                    Set-RegistryValue $path ([string]($i + 1)) ([string]$patterns[$i]) 'String'
                }
            } elseif ($managed.Id -like '*Proxy') {
                Set-RegistryValue $path 'ProxyMode' 'pac_script' 'String'
                Set-RegistryValue $path 'ProxyPacUrl' $effectiveBrowserPacUri 'String'
            }
        } catch {
            if ($managed.Optional -and (Test-RegistryPermissionDenied $_)) {
                $skippedPolicies.Add($managed.Id)
                continue
            }
            throw
        }
    }
    if ($skippedPolicies.Count -gt 0) {
        Write-Warning "Could not write browser policy keys under HKCU\Software\Policies (access denied for this Windows user). System proxy whitelist in Internet Settings is active."
    }
}
function Restore-InternetWhitelistOriginals {
    param($Original, [string]$RegistryRoot = 'HKCU:')
    foreach ($managed in (Get-InternetWhitelistManagedKeys)) {
        $recordProperty = $Original.PSObject.Properties[$managed.Id]
        if ($null -eq $recordProperty) { throw "Saved internet whitelist state is missing managed key '$($managed.Id)'." }
        $record = $recordProperty.Value
        $path = Get-ManagedRegistryPath $RegistryRoot $managed.RelativePath
        try {
            if (-not $record.KeyExists) {
                if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path -Recurse -Force }
                continue
            }
            if ($managed.Mode -eq 'All') { Clear-RegistryValues $path } else { foreach ($name in $managed.Names) { Remove-RegistryValue $path $name } }
            $valuesSnapshot = $record.Values
            if ($valuesSnapshot) {
                foreach ($property in @($valuesSnapshot.PSObject.Properties)) {
                    $snapshot = $property.Value
                    if ($snapshot -and $snapshot.Exists) { Set-RegistryValue $path $property.Name $snapshot.Value $snapshot.Kind }
                }
            }
        } catch {
            if ($managed.Optional -and (Test-RegistryPermissionDenied $_)) { continue }
            throw
        }
    }
}
function Write-InternetWhitelistState {
    param($State, [string]$StatePath)
    $directory = Split-Path -Parent $StatePath
    if ($directory -and -not [IO.Directory]::Exists($directory)) { [IO.Directory]::CreateDirectory($directory) | Out-Null }
    $tempPath = $StatePath + '.tmp'
    $backupPath = $StatePath + '.bak'
    try {
        [IO.File]::WriteAllText($tempPath, ($State | ConvertTo-Json -Depth 12), [System.Text.UTF8Encoding]::new($false))
        if ([IO.File]::Exists($StatePath)) { [IO.File]::Replace($tempPath, $StatePath, $backupPath) } else { [IO.File]::Move($tempPath, $StatePath) }
    } finally {
        if ([IO.File]::Exists($tempPath)) { [IO.File]::Delete($tempPath) }
        if ([IO.File]::Exists($backupPath)) { [IO.File]::Delete($backupPath) }
    }
}
function Read-InternetWhitelistState {
    param([string]$StatePath)
    if (-not [IO.File]::Exists($StatePath)) { return $null }
    try { $state = Get-Content -LiteralPath $StatePath -Raw -Encoding UTF8 | ConvertFrom-Json -ErrorAction Stop }
    catch { throw "Saved internet whitelist state is invalid ($StatePath): $($_.Exception.Message)" }
    if ($state.Version -ne 1 -or -not $state.Original) { throw "Saved internet whitelist state is invalid ($StatePath)." }
    $state
}
function Update-InternetProxySettings {
    param([string]$RegistryRoot = 'HKCU:')
    if ($RegistryRoot -ine 'HKCU:') { return }
    try {
        if (-not ('Zelador.WinInet' -as [type])) {
            Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
namespace Zelador {
    public static class WinInet {
        [DllImport("wininet.dll", SetLastError = true)]
        public static extern bool InternetSetOption(IntPtr hInternet, int dwOption, IntPtr lpBuffer, int dwBufferLength);
    }
}
'@
        }
        [void][Zelador.WinInet]::InternetSetOption([IntPtr]::Zero, 39, [IntPtr]::Zero, 0)
        [void][Zelador.WinInet]::InternetSetOption([IntPtr]::Zero, 37, [IntPtr]::Zero, 0)
    } catch {
        Write-Warning "Could not notify WinINet about the proxy change: $($_.Exception.Message)"
    }
}
function Write-InternetWhitelistPacFile {
    param([string]$PacPath, [string]$PacScript)
    $directory = Split-Path -Parent $PacPath
    if ($directory -and -not [IO.Directory]::Exists($directory)) { [IO.Directory]::CreateDirectory($directory) | Out-Null }
    [IO.File]::WriteAllText($PacPath, $PacScript, [System.Text.UTF8Encoding]::new($false))
}
function Invoke-InternetWhitelistApply {
    param([string]$WhitelistPath, [string]$StatePath, [string]$PacPath, [string]$RegistryRoot = 'HKCU:')
    $paths = Resolve-InternetWhitelistPaths $WhitelistPath $StatePath $PacPath
    $existingState = Read-InternetWhitelistState $paths.StatePath
    $original = if ($existingState) { $existingState.Original } else { Get-InternetWhitelistOriginalState $RegistryRoot }
    $whitelist = Read-InternetWhitelist $paths.WhitelistPath
    foreach ($invalid in @($whitelist.InvalidLines)) {
        Write-Warning "Ignoring invalid allowed-hosts.txt line $($invalid.LineNumber): $($invalid.Text)"
    }
    $entries = @($whitelist.Entries | Where-Object { $null -ne $_ })
    $pacScript = New-InternetWhitelistPacScript $entries
    $pacUri = (New-Object System.Uri $paths.PacPath).AbsoluteUri
    $browserPacUri = 'data:application/x-ns-proxy-autoconfig;base64,' + [Convert]::ToBase64String([System.Text.UTF8Encoding]::new($false).GetBytes($pacScript))
    $state = [pscustomobject]@{
        Version = 1
        CreatedUtc = (Get-Date).ToUniversalTime().ToString('o')
        PacPath = $paths.PacPath
        PacUri = $pacUri
        RegistryRoot = $RegistryRoot
        Original = $original
    }
    try {
        Write-InternetWhitelistState $state $paths.StatePath
        Write-InternetWhitelistPacFile $paths.PacPath $pacScript
        Set-InternetWhitelistRegistryValues $entries $pacUri $RegistryRoot $browserPacUri
        Update-InternetProxySettings $RegistryRoot
    } catch {
        $applyError = $_
        $rollbackError = $null
        try {
            Restore-InternetWhitelistOriginals $original $RegistryRoot
            Update-InternetProxySettings $RegistryRoot
            if ([IO.File]::Exists($paths.StatePath)) { [IO.File]::Delete($paths.StatePath) }
            if ([IO.File]::Exists($paths.PacPath)) { [IO.File]::Delete($paths.PacPath) }
        } catch { $rollbackError = $_ }
        if ($rollbackError) {
            throw "Applying the internet whitelist failed and rollback also failed; saved state kept at $($paths.StatePath). Apply: $($applyError.Exception.Message) Rollback: $($rollbackError.Exception.Message)"
        }
        throw $applyError
    }
    Write-Host "Internet whitelist applied for the current user ($($entries.Count) allowed host pattern(s); localhost is always allowed)."
}
function Invoke-InternetWhitelistRemove {
    param([string]$StatePath, [string]$RegistryRoot = 'HKCU:')
    $paths = Resolve-InternetWhitelistPaths $null $StatePath $null
    $state = Read-InternetWhitelistState $paths.StatePath
    if (-not $state) {
        Write-Host 'No active internet whitelist state for the current user. Nothing to restore.'
        return
    }
    $effectiveRoot = if ($state.RegistryRoot) { [string]$state.RegistryRoot } else { $RegistryRoot }
    Restore-InternetWhitelistOriginals $state.Original $effectiveRoot
    Update-InternetProxySettings $effectiveRoot
    if ($state.PacPath -and [IO.File]::Exists([string]$state.PacPath) -and [IO.Path]::GetFileName([string]$state.PacPath) -ieq 'whitelist.pac') {
        [IO.File]::Delete([string]$state.PacPath)
    }
    if ([IO.File]::Exists($paths.StatePath)) { [IO.File]::Delete($paths.StatePath) }
    Write-Host 'Internet whitelist removed; previous per-user settings restored.'
}

# =====================================================================
# ENTRY POINT (skipped when dot-sourced by the tests)
# =====================================================================
if ($MyInvocation.InvocationName -ne '.') {
    try {
        if ($Mode -eq 'Apply') {
            Invoke-InternetWhitelistApply -WhitelistPath $WhitelistPath -StatePath $StatePath -PacPath $PacPath -RegistryRoot $RegistryRoot
        } else {
            Invoke-InternetWhitelistRemove -StatePath $StatePath -RegistryRoot $RegistryRoot
        }
    } catch {
        [Console]::Error.WriteLine("ERROR: $($_.Exception.Message)")
        if ($_.InvocationInfo.PositionMessage) { [Console]::Error.WriteLine($_.InvocationInfo.PositionMessage) }
        exit 1
    }
}
