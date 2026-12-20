# MVP Horizontal Video Kit installer for Windows 10/11 (64-bit).
# Double-click setup.cmd, which runs this file. Running it again is safe: it skips what's already done.
#
# It installs (with winget, Windows' own installer): Node.js, ffmpeg and Git (Claude Code needs Git Bash); then
# whisper.cpp (speech to text, runs on this PC), the speech model and the kit's one Node package; then checks
# everything with a short test video.

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'   # Windows PowerShell downloads crawl with the progress bar on
Set-Location -LiteralPath $PSScriptRoot
$Kit = $PSScriptRoot

function Step($t) { Write-Host ''; Write-Host "== $t" -ForegroundColor Cyan }
function Fail($t) { Write-Host ''; Write-Host $t -ForegroundColor Red; exit 1 }
function Refresh-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}
function Has($cmd) { return [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
function Winget-Install($id, $what) {
  if (-not (Has 'winget')) {
    Fail "$what is missing, and so is winget (Windows' own installer). Install 'App Installer' from the Microsoft Store, then double-click setup.cmd again. Or install $what yourself and run setup.cmd again."
  }
  Write-Host "Installing $what (Windows may ask you to allow it)..."
  & winget install -e --id $id --accept-source-agreements --accept-package-agreements --silent
  Refresh-Path
}
function Add-UserPath($dir) {
  $user = [Environment]::GetEnvironmentVariable('Path', 'User')
  if (-not $user) { $user = '' }
  if (($user -split ';') -notcontains $dir) {
    [Environment]::SetEnvironmentVariable('Path', ($dir + ';' + $user).TrimEnd(';'), 'User')
  }
  if ($env:GITHUB_PATH) { Add-Content -Path $env:GITHUB_PATH -Value $dir }   # the kit's own install test
  Refresh-Path
}

Write-Host 'MVP Horizontal Video Kit setup (Windows)' -ForegroundColor Cyan

# ---- this PC ----
if ($env:PROCESSOR_ARCHITECTURE -ne 'AMD64' -and $env:PROCESSOR_ARCHITEW6432 -ne 'AMD64') {
  Write-Host "This PC is $($env:PROCESSOR_ARCHITECTURE). The kit is made for 64-bit Intel or AMD PCs and has not been tried on this kind. Going on anyway." -ForegroundColor Yellow
}
# Files from a downloaded zip carry a 'from the internet' mark that can block scripts: remove it inside the kit.
Get-ChildItem -LiteralPath $Kit -Recurse -File -ErrorAction SilentlyContinue | Unblock-File -ErrorAction SilentlyContinue

# ---- Node.js, ffmpeg, Git, Visual C++ runtime ----
Step 'Node.js, ffmpeg and Git'
$nodeOk = $false
if (Has 'node') { $v = "$(& node -v)".TrimStart('v').Split('.'); $nodeOk = ([int]$v[0] -gt 20) -or ([int]$v[0] -eq 20 -and [int]$v[1] -ge 11) }
if (-not $nodeOk) { Winget-Install 'OpenJS.NodeJS.LTS' 'Node.js' }
if (-not (Has 'node')) { Fail 'Node.js did not install. Install the LTS version from nodejs.org, then double-click setup.cmd again.' }

$links = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links'
if (-not (Has 'ffmpeg') -and -not (Test-Path (Join-Path $links 'ffmpeg.exe'))) { Winget-Install 'Gyan.FFmpeg' 'ffmpeg' }
if (-not (Has 'ffmpeg') -and (Test-Path (Join-Path $links 'ffmpeg.exe'))) { Add-UserPath $links }
if (-not (Has 'ffmpeg')) { Fail 'ffmpeg did not install. Restart the PC and double-click setup.cmd again. If it still fails, ask Claude: "run /setup-check and help me fix it".' }

if (-not (Has 'git') -and -not (Test-Path "$env:ProgramFiles\Git\bin\bash.exe")) { Winget-Install 'Git.Git' 'Git (Claude Code uses its Git Bash)' }

if (-not ((Test-Path "$env:WINDIR\System32\vcruntime140.dll") -and (Test-Path "$env:WINDIR\System32\vcruntime140_1.dll"))) {
  Winget-Install 'Microsoft.VCRedist.2015+.x64' 'the Microsoft Visual C++ runtime'
}

# ---- whisper.cpp (speech to text) ----
Step 'whisper.cpp (speech to text, runs on this PC)'
$wDir = Join-Path $Kit 'tools\whisper'
$wExe = Join-Path $wDir 'whisper-cli.exe'
if (-not (Test-Path $wExe)) {
  # pinned release, checked against its SHA-256 so a changed download is never run
  $url = 'https://github.com/ggml-org/whisper.cpp/releases/download/b5454/whisper-bin-x64.zip'
  $sha = '6ba69e3482d7826214f90a6a9c84ca07782aec1e1d0c6a7c30c994fd5d816ccb'
  $zip = Join-Path $env:TEMP 'mvp-whisper-bin-x64.zip'
  Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
  if ((Get-FileHash $zip -Algorithm SHA256).Hash.ToLower() -ne $sha) { Remove-Item $zip; Fail 'The whisper.cpp download did not match its checksum. Try again later.' }
  $tmp = Join-Path $env:TEMP 'mvp-whisper-unzip'
  if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
  Expand-Archive -LiteralPath $zip -DestinationPath $tmp
  New-Item -ItemType Directory -Force -Path $wDir | Out-Null
  $found = Get-ChildItem $tmp -Recurse -Filter 'whisper-cli.exe' | Select-Object -First 1
  Copy-Item -Path (Join-Path $found.DirectoryName '*') -Destination $wDir -Recurse -Force
  Remove-Item $tmp -Recurse -Force; Remove-Item $zip
}
Write-Host "whisper-cli: $wExe"

# ---- speech model ----
Step 'Speech model (about 1.6 GB, once)'
$model = Join-Path $Kit 'models\ggml-large-v3-turbo.bin'
function Model-Ok { return ((Test-Path $model) -and ((Get-Item $model).Length -gt 1000000000)) }
New-Item -ItemType Directory -Force -Path (Split-Path $model) | Out-Null
if (-not (Model-Ok)) {
  # the MVP Video Kit (vertical) uses the same model: if its folder is next to this one, copy it instead of downloading
  $other = Get-ChildItem -Path (Join-Path (Split-Path $Kit) '*\models\ggml-large-v3-turbo.bin') -ErrorAction SilentlyContinue | Where-Object { $_.Length -gt 1000000000 } | Select-Object -First 1
  if ($other) { Write-Host "Found it in $($other.DirectoryName), copying."; Copy-Item -LiteralPath $other.FullName -Destination $model }
}
if (-not (Model-Ok)) {
  & curl.exe -L --fail --retry 3 -o "$model.part" 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin'
  if ($LASTEXITCODE -ne 0) { Fail 'The model download stopped. Check the internet connection and double-click setup.cmd again.' }
  # a changed or broken download is never used
  if ((Get-FileHash "$model.part" -Algorithm SHA256).Hash.ToLower() -ne '1fc70f774d38eb169993ac391eea357ef47c88757ef72ee5943879b7e8e2bc69') { Remove-Item "$model.part"; Fail 'The model download was damaged. Double-click setup.cmd again.' }
  Move-Item -Force "$model.part" $model
}

# ---- the kit's package ----
Step "The kit's package"
& npm.cmd ci --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { & npm.cmd install --no-audit --no-fund }
if ($LASTEXITCODE -ne 0) { Fail 'npm could not install the kit package. Ask Claude: "run /setup-check and help me fix it".' }

# ---- check ----
Step 'Checking everything'
& node scripts/setup-check.mjs
Write-Host ''
Write-Host 'Setup finished. Restart the Claude app (so it sees the new tools), open this folder in the Code tab and type /setup-check.' -ForegroundColor Green
