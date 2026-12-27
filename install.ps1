param(
    [string]$DistDir = (Join-Path $env:LOCALAPPDATA 'Programs\Kimi Code\resources\desktop-dist')
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$SrcDir = Join-Path $Root 'runtime\kct'
$IndexPath = Join-Path $DistDir 'index.html'

if (-not (Test-Path $IndexPath)) {
    Write-Error "index.html not found in $DistDir. Pass -DistDir if custom install path."
    exit 1
}
$JsSrc = Join-Path $SrcDir 'theme-studio.js'
$CssSrc = Join-Path $SrcDir 'theme-studio.css'
$ImgSrc = Join-Path $SrcDir 'themes\default-flute.webp'
if (-not (Test-Path $JsSrc) -or -not (Test-Path $CssSrc) -or -not (Test-Path $ImgSrc)) {
    Write-Error "runtime\kct core files missing. Please extract the full release zip."
    exit 1
}

$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCmd) {
    & node --check $JsSrc
    if ($LASTEXITCODE -ne 0) { Write-Error "theme-studio.js syntax check failed"; exit 1 }
}

$jsHash = (Get-FileHash $JsSrc -Algorithm SHA256).Hash.Substring(0, 10).ToLower()
$cssHash = (Get-FileHash $CssSrc -Algorithm SHA256).Hash.Substring(0, 6).ToLower()
$imgSize = (Get-Item $ImgSrc).Length
$Ver = "$jsHash-$cssHash-$imgSize"

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$Html = [System.IO.File]::ReadAllText($IndexPath)
$HadKcm = $Html.Contains('/kcm/loader.js')

$BakOnce = Join-Path $DistDir 'index.html.bak-kct'
if (-not (Test-Path $BakOnce)) {
    [System.IO.File]::WriteAllText($BakOnce, $Html, $Utf8NoBom)
}
$BackupsDir = Join-Path $Root 'backups'
New-Item -ItemType Directory -Force -Path $BackupsDir | Out-Null
$Stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
[System.IO.File]::WriteAllText((Join-Path $BackupsDir "index.html.$Stamp.html"), $Html, $Utf8NoBom)

$DstKct = Join-Path $DistDir 'kct'
if (Test-Path $DstKct) { Remove-Item -Path $DstKct -Recurse -Force }
Copy-Item -Path $SrcDir -Destination $DstKct -Recurse -Force

$CleanHtml = [regex]::Replace($Html, '\s*<script src="/kct/theme-studio\.js[^"]*"></script>', '')
if (-not $CleanHtml.Contains('</head>')) {
    Write-Error '</head> not found in index.html; aborted.'
    exit 1
}
$Tag = "<script src=""/kct/theme-studio.js?v=$Ver""></script>"
$NewHtml = $CleanHtml.Replace('</head>', "      $Tag`n</head>")
[System.IO.File]::WriteAllText($IndexPath, $NewHtml, $Utf8NoBom)

$CheckHtml = [System.IO.File]::ReadAllText($IndexPath)
$CountKct = ([regex]::Matches($CheckHtml, '/kct/theme-studio\.js')).Count
$KcmOk = ($CheckHtml.Contains('/kcm/loader.js')) -eq $HadKcm
$FilesOk = (Test-Path (Join-Path $DstKct 'theme-studio.js')) -and (Test-Path (Join-Path $DstKct 'theme-studio.css')) -and (Test-Path (Join-Path $DstKct 'themes\default-flute.webp'))

Write-Host "Target: $DistDir"
Write-Host "Tag: $Tag"
Write-Host "kct tag count: $CountKct (expect 1), KCM preserved: $KcmOk, files ok: $FilesOk"
if ($CountKct -ne 1 -or -not $KcmOk -or -not $FilesOk) {
    Write-Error 'Post-install verification FAILED'
    exit 1
}
Write-Host ''
Write-Host 'INSTALL OK! Press Ctrl+R in Kimi Code (or restart it) to apply. Press Alt+K to open Theme Studio.'
