# Windows Android native build prerequisites for React Native New Architecture.
# - Installs Ninja 1.12+ (supports paths >260 when Windows Long Paths is enabled)
# - Patches Android SDK CMake to use that Ninja (AGP ignores Gradle CMAKE_MAKE_PROGRAM)
# - Creates C:\at-rn junction to shorten pnpm react-native paths for native modules

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Resolve-Path (Join-Path $scriptDir "../../../..")
$toolsDir = Resolve-Path (Join-Path $scriptDir "../../android/tools") -ErrorAction SilentlyContinue
if (-not $toolsDir) {
    $toolsDir = New-Item -ItemType Directory -Force -Path (Join-Path $scriptDir "../../android/tools")
}
$ninjaPath = Join-Path $toolsDir "ninja.exe"

if (-not (Test-Path $ninjaPath)) {
    Write-Host "Downloading Ninja 1.12.1..."
    $zipPath = Join-Path $env:TEMP "ninja-win-1.12.1.zip"
    Invoke-WebRequest -Uri "https://github.com/ninja-build/ninja/releases/download/v1.12.1/ninja-win.zip" -OutFile $zipPath
    Expand-Archive -Path $zipPath -DestinationPath $toolsDir -Force
    Remove-Item $zipPath -Force
    Write-Host "Installed: $ninjaPath"
} else {
    Write-Host "Ninja already installed: $ninjaPath"
}

& $ninjaPath --version

$sdkRoot = $env:ANDROID_HOME
if (-not $sdkRoot) {
    $sdkRoot = Join-Path $env:LOCALAPPDATA "Android\Sdk"
}
if (-not (Test-Path $sdkRoot)) {
    Write-Warning "Android SDK not found at $sdkRoot. Set ANDROID_HOME or install Android Studio."
} else {
    $sdkNinjas = Get-ChildItem -Path (Join-Path $sdkRoot "cmake") -Recurse -Filter "ninja.exe" -ErrorAction SilentlyContinue
    foreach ($sdkNinja in $sdkNinjas) {
        $backup = "$($sdkNinja.FullName).bak-ninja110"
        if (-not (Test-Path $backup)) {
            Copy-Item $sdkNinja.FullName $backup
            Write-Host "Backed up: $backup"
        }
        Copy-Item $ninjaPath $sdkNinja.FullName -Force
        Write-Host "Patched SDK Ninja: $($sdkNinja.FullName)"
    }
}

$rnLink = Join-Path $repoRoot "node_modules\react-native"
if (-not (Test-Path $rnLink)) {
    Write-Warning "react-native not found at $rnLink. Run pnpm install from repo root."
} else {
    $rnTarget = (Get-Item $rnLink).Target
    if ($rnTarget -is [array]) { $rnTarget = $rnTarget[0] }
    if (-not $rnTarget) {
        $rnTarget = (Resolve-Path $rnLink).Path
    }

    $junction = "C:\at-rn"
    if (Test-Path $junction) {
        $existing = (Get-Item $junction).Target
        if ($existing -is [array]) { $existing = $existing[0] }
        if ($existing -ne $rnTarget) {
            Write-Warning "C:\at-rn already exists and points elsewhere. Remove it manually if builds still fail."
        } else {
            Write-Host "Junction already exists: $junction -> $rnTarget"
        }
    } else {
        cmd /c mklink /J $junction $rnTarget | Out-Null
        Write-Host "Created junction: $junction -> $rnTarget"
    }
}

$longPaths = Get-ItemProperty "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name LongPathsEnabled -ErrorAction SilentlyContinue
if ($longPaths.LongPathsEnabled -eq 1) {
    Write-Host "Windows Long Paths: enabled"
} else {
    Write-Warning @"
Windows Long Paths is disabled. Enable once (Admin PowerShell), then reboot:
  New-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' -Name 'LongPathsEnabled' -Value 1 -PropertyType DWORD -Force
"@
}

Write-Host "Setup complete. Build with: pnpm --filter @asset-tracker/mobile android:release"
