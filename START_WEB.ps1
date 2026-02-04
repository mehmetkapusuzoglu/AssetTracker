# Web uygulamasını başlatma scripti

Write-Host "Web uygulaması başlatılıyor..." -ForegroundColor Green

# Proje dizinine git
$projectRoot = "C:\Users\mehmet.kapusuzoglu\Desktop\Gelir Değerleme"
$webDir = Join-Path $projectRoot "apps\web"

if (-not (Test-Path $webDir)) {
    Write-Host "HATA: apps\web dizini bulunamadı: $webDir" -ForegroundColor Red
    exit 1
}

Set-Location $webDir
Write-Host "Dizin: $webDir" -ForegroundColor Cyan

# node_modules kontrolü
if (-not (Test-Path "node_modules")) {
    Write-Host "node_modules bulunamadı. Yükleniyor..." -ForegroundColor Yellow
    npm install
}

# Next.js başlat
Write-Host "Next.js başlatılıyor..." -ForegroundColor Green
npm run dev
