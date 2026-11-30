param([ValidateSet('jimu15','host46')][string]$Computer)
$ErrorActionPreference = 'Stop'
if ($Computer -eq 'jimu15') {
  $aliasName = 'host9'; $port = 3081
  $remoteArgs = @('cat', '.local/share/private-remote/dsh-logs/host.log')
} else {
  $aliasName = 'host46'; $port = 3082
  $remoteArgs = @('type', 'C:\Users\zkl\AppData\Local\PrivateRemote\dsh-runtime\host.log')
}
$ssh = "$env:WINDIR\System32\OpenSSH\ssh.exe"
if (-not (Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort $port -State Listen -ErrorAction SilentlyContinue)) {
  Start-Process -FilePath $ssh -ArgumentList @('-N','-o','BatchMode=yes','-o','ExitOnForwardFailure=yes','-o','ServerAliveInterval=30','-L',"127.0.0.1:${port}:127.0.0.1:3080",$aliasName) -WindowStyle Hidden
  Start-Sleep -Seconds 2
}
if (-not (Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort $port -State Listen -ErrorAction SilentlyContinue)) { throw 'SSH tunnel failed.' }
$log = & $ssh -o BatchMode=yes -o ConnectTimeout=8 $aliasName @remoteArgs
if ($LASTEXITCODE -ne 0) { throw 'Could not read remote startup log.' }
$matchesFound = [regex]::Matches(($log -join "`n"), 'http://127\.0\.0\.1:3080/\?token=[A-Za-z0-9_-]+')
if ($matchesFound.Count -eq 0) { throw 'No login URL found; check remote DSH.' }
$url = $matchesFound[$matchesFound.Count - 1].Value.Replace('127.0.0.1:3080', "127.0.0.1:$port")
Start-Process $url
Write-Host "Opened DSH for $Computer."
