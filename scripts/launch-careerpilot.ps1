$ErrorActionPreference = 'SilentlyContinue'
$projectRoot = Split-Path -Parent $PSScriptRoot
$url = 'http://localhost:5173/'

function Test-DevServerPort {
  try {
    $client = New-Object System.Net.Sockets.TcpClient
    $iar = $client.BeginConnect('127.0.0.1', 5173, $null, $null)
    $ok = $iar.AsyncWaitHandle.WaitOne(200, $false)
    if ($ok -and $client.Connected) {
      $client.EndConnect($iar)
      $client.Close()
      return $true
    }
    $client.Close()
  } catch {}
  return $false
}

if (-not (Test-DevServerPort)) {
  Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', 'title CareerPilot AI Dev Server && npm run dev' -WorkingDirectory $projectRoot -WindowStyle Minimized
  for ($i = 0; $i -lt 50; $i++) {
    Start-Sleep -Milliseconds 300
    if (Test-DevServerPort) { break }
  }
}

Start-Process $url
