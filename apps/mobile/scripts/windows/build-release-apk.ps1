# Build Android release APK on Windows (handles MAX_PATH / Ninja setup).
param(
    [switch]$CleanNative
)

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$setupScript = Join-Path $scriptDir "setup-android-build.ps1"
& $setupScript

$androidDir = Resolve-Path (Join-Path $scriptDir "../../android")
$repoRoot = Resolve-Path (Join-Path $scriptDir "../../../..")

if ($CleanNative) {
    Write-Host "Cleaning native .cxx caches..."
    Get-ChildItem -Path (Join-Path $repoRoot "node_modules") -Directory -Recurse -Filter ".cxx" -ErrorAction SilentlyContinue |
        Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
}

Push-Location $androidDir
try {
    if ($args.Count -gt 0) {
        & .\gradlew.bat @args
    } else {
        & .\gradlew.bat assembleRelease
    }
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }

    $apk = Get-ChildItem -Path "app\build\outputs\apk\release" -Filter "*.apk" -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime -Descending |
        Select-Object -First 1
    if ($apk) {
        Write-Host ""
        Write-Host "Release APK: $($apk.FullName)"
    }
} finally {
    Pop-Location
}
