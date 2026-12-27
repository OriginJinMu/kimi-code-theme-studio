param(
    [string]$DistDir = (Join-Path $env:LOCALAPPDATA 'Programs\Kimi Code\resources\desktop-dist'),
    [switch]$KeepFiles
)
$ErrorActionPreference = 'Stop'
$IndexPath = Join-Path $DistDir 'index.html'
if (-not (Test-Path $IndexPath)) {
    Write-Error "index.html not found in $DistDir"
    exit 1
}

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$Html = [System.IO.File]::ReadAllText($IndexPath)
$HadKcm = $Html.Contains('/kcm/loader.js')

$NewHtml = [regex]::Replace($Html, '\s*<script src="/kct/theme-studio\.js[^"]*"></script>', '')
[System.IO.File]::WriteAllText($IndexPath, $NewHtml, $Utf8NoBom)

$DstKct = Join-Path $DistDir 'kct'
if (-not $KeepFiles -and (Test-Path $DstKct)) {
    Remove-Item -Path $DstKct -Recurse -Force
}

$CheckHtml = [System.IO.File]::ReadAllText($IndexPath)
if ($CheckHtml.Contains('kct/theme-studio.js') -or ($CheckHtml.Contains('/kcm/loader.js')) -ne $HadKcm) {
    Write-Error 'Uninstall verification FAILED'
    exit 1
}
Write-Host 'UNINSTALL OK! Press Ctrl+R in Kimi Code to restore official appearance.'
