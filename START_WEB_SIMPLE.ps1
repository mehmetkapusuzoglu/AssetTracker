# Web Uygulamasını Başlatma Scripti
# PowerShell'de çalıştırın: .\START_WEB_SIMPLE.ps1

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Web Uygulaması Başlatılıyor..." -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Desktop dizinini bul
$desktop = [Environment]::GetFolderPath("Desktop")
Write-Host "Desktop: $desktop" -ForegroundColor Yellow

# Proje dizinini bul
$projectDirs = Get-ChildItem -Path $desktop -Directory | Where-Object {$_.Name -like "*Gelir*" -or $_.Name -like "*Değer*" -or $_.Name -like "*Deger*"}

if ($projectDirs.Count -eq 0) {
    Write-Host "HATA: Proje dizini bulunamadı!" -ForegroundColor Red
    Write-Host "Desktop'ta 'Gelir' veya 'Değer' içeren bir dizin arayın." -ForegroundColor Yellow
    exit 1
}

$projectDir = $projectDirs[0]
$webPath = Join-Path $projectDir.FullName "apps\web"

Write-Host "Proje Dizini: $($projectDir.FullName)" -ForegroundColor Green
Write-Host "Web Dizini: $webPath" -ForegroundColor Green
Write-Host ""

if (-not (Test-Path $webPath)) {
    Write-Host "HATA: apps\web dizini bulunamadı: $webPath" -ForegroundColor Red
    exit 1
}

# Dizine git
Set-Location $webPath
Write-Host "Dizin: $(Get-Location)" -ForegroundColor Cyan
Write-Host ""

# node_modules kontrolü
if (-not (Test-Path "node_modules")) {
    Write-Host "node_modules bulunamadı. Yükleniyor..." -ForegroundColor Yellow
    Write-Host ""
    pnpm install
    Write-Host ""
}

# Next.js başlat
Write-Host "Next.js başlatılıyor..." -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

pnpm dev
