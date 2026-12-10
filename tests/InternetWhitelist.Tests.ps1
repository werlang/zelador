# Plain assertion tests for InternetWhitelist.ps1 (per-user PAC/policies apply + restore).
# Run:  powershell -NoProfile -File tests\InternetWhitelist.Tests.ps1   (exit code 0 = all passed)
# Registry effects are exercised only under a throwaway HKCU subkey, never the real policy keys.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\bin\InternetWhitelist.ps1')

$script:failures = 0
function Assert-True {
    param([bool]$Condition, [string]$Name)
    if ($Condition) { Write-Host "PASS  $Name" } else { Write-Host "FAIL  $Name"; $script:failures++ }
}
function Get-RegistryValues {
    param([string]$Path)
    if (-not (Test-Path -LiteralPath $Path)) { return @{} }
    $values = @{}
    $item = Get-Item -LiteralPath $Path
    foreach ($name in @($item.GetValueNames())) { $values[$name] = $item.GetValue($name) }
    $values
}

if ($env:OS -ne 'Windows_NT') {
    Write-Host 'SKIP  registry apply/restore tests require Windows'
    exit 0
}

$root = Join-Path ([IO.Path]::GetTempPath()) ('zelador-whitelist-test-' + [guid]::NewGuid().ToString('N'))
$registryRoot = 'HKCU:\Software\ZeladorInternetWhitelistTest\' + [guid]::NewGuid().ToString('N')
$whitelistPath = Join-Path $root 'allowed-hosts.txt'
$statePath = Join-Path $root 'internet-whitelist-state.json'
$pacPath = Join-Path $root 'whitelist.pac'
$internetPath = Join-Path $registryRoot 'Software\Microsoft\Windows\CurrentVersion\Internet Settings'
$allowPath = Join-Path $registryRoot 'Software\Policies\Google\Chrome\URLAllowlist'
$blockPath = Join-Path $registryRoot 'Software\Policies\Google\Chrome\URLBlocklist'
$pacUri = (New-Object System.Uri $pacPath).AbsoluteUri

try {
    [IO.Directory]::CreateDirectory($root) | Out-Null
    [IO.File]::WriteAllText($whitelistPath, "# comment`r`nexample.com`r`nhttps://www.pagina.com/matricula`r`nbad host`r`n", [System.Text.UTF8Encoding]::new($false))

    # Pre-existing user settings that Apply must back up verbatim.
    New-Item -Path $internetPath -Force | Out-Null
    New-ItemProperty -LiteralPath $internetPath -Name 'AutoConfigURL' -Value 'https://old.example/proxy.pac' -PropertyType String -Force | Out-Null
    New-ItemProperty -LiteralPath $internetPath -Name 'ProxyEnable' -Value 0 -PropertyType DWord -Force | Out-Null
    New-Item -Path $allowPath -Force | Out-Null
    New-ItemProperty -LiteralPath $allowPath -Name '1' -Value 'old.example' -PropertyType String -Force | Out-Null

    Invoke-InternetWhitelistApply -WhitelistPath $whitelistPath -StatePath $statePath -PacPath $pacPath -RegistryRoot $registryRoot

    Assert-True ([IO.File]::Exists($pacPath) -and [IO.File]::ReadAllText($pacPath).Contains('"example.com"')) 'PAC file written with the allowed host'
    Assert-True ([IO.File]::Exists($statePath)) 'state backup written before registry changes'
    $internet = Get-RegistryValues $internetPath
    Assert-True (-not $internet.ContainsKey('AutoConfigURL')) 'WinINET clears AutoConfigURL so dead proxy + ProxyOverride takes effect'
    Assert-True ($internet['ProxyEnable'] -eq 1 -and $internet['ProxyServer'] -eq '127.0.0.1:9') 'WinINET enables dead static proxy'
    Assert-True ($internet['ProxyOverride'].Contains('example.com') -and $internet['ProxyOverride'].Contains('*.example.com')) 'WinINET ProxyOverride includes allowed hosts'
    $block = Get-RegistryValues $blockPath
    Assert-True ($block['1'] -eq '*') 'Chrome URLBlocklist blocks everything by default'
    $allow = Get-RegistryValues $allowPath
    Assert-True ($allow['1'] -eq 'localhost' -and ($allow.Values -contains 'example.com') -and ($allow.Values -contains 'https://www.pagina.com/matricula')) 'Chrome URLAllowlist keeps localhost plus whitelist patterns'
    $proxyPolicy = Get-RegistryValues (Join-Path $registryRoot 'Software\Policies\Google\Chrome')
    $pacPrefix = 'data:application/x-ns-proxy-autoconfig;base64,'
    $decodedPac = if ($proxyPolicy['ProxyPacUrl'] -and $proxyPolicy['ProxyPacUrl'].StartsWith($pacPrefix)) { [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($proxyPolicy['ProxyPacUrl'].Substring($pacPrefix.Length))) } else { '' }
    Assert-True ($proxyPolicy['ProxyMode'] -eq 'pac_script' -and $decodedPac.Contains('"example.com"')) 'Chrome proxy policy uses a base64 data: PAC URL'

    # Re-applying with a new list must not capture Zelador's own values as the "original".
    [IO.File]::WriteAllText($whitelistPath, "other.example`r`n", [System.Text.UTF8Encoding]::new($false))
    Invoke-InternetWhitelistApply -WhitelistPath $whitelistPath -StatePath $statePath -PacPath $pacPath -RegistryRoot $registryRoot
    $allow = Get-RegistryValues $allowPath
    Assert-True (($allow.Values -contains 'other.example') -and -not ($allow.Values -contains 'example.com')) 'second apply replaces the previous whitelist'

    Invoke-InternetWhitelistRemove -StatePath $statePath -RegistryRoot $registryRoot

    $internet = Get-RegistryValues $internetPath
    Assert-True ($internet['AutoConfigURL'] -eq 'https://old.example/proxy.pac' -and $internet['ProxyEnable'] -eq 0) 'remove restores the original WinINET values'
    Assert-True (-not $internet.ContainsKey('ProxyServer')) 'remove deletes values that did not exist before'
    $allow = Get-RegistryValues $allowPath
    Assert-True ($allow.Count -eq 1 -and $allow['1'] -eq 'old.example') 'remove restores the original browser allowlist exactly'
    Assert-True (-not (Test-Path -LiteralPath $blockPath)) 'remove deletes policy keys that did not exist before'
    Assert-True (-not [IO.File]::Exists($statePath) -and -not [IO.File]::Exists($pacPath)) 'remove deletes state and PAC files'

    Invoke-InternetWhitelistRemove -StatePath $statePath -RegistryRoot $registryRoot
    Assert-True ($true) 'second remove is a no-op success'
} finally {
    if (Test-Path -LiteralPath $registryRoot) { Remove-Item -LiteralPath $registryRoot -Recurse -Force }
    if (Test-Path -LiteralPath $root) { [IO.Directory]::Delete($root, $true) }
}

if ($script:failures -gt 0) { Write-Host "$script:failures test(s) failed"; exit 1 }
Write-Host 'All tests passed'
