# Tüm servisleri başlatma scripti

Write-Host "🚀 Tüm servisler başlatılıyor..." -ForegroundColor Green
Write-Host ""

# Proje root dizini
$projectRoot = Get-Location

# API'yi başlat
Write-Host "📡 API servisi başlatılıyor (port 3001)..." -ForegroundColor Cyan
$apiPath = Join-Path $projectRoot "services\api"
if (Test-Path $apiPath) {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$apiPath'; Write-Host '🚀 API Servisi Başlatılıyor...' -ForegroundColor Green; pnpm dev" -WindowStyle Normal
    Start-Sleep -Seconds 2
} else {
    Write-Host "❌ API dizini bulunamadı: $apiPath" -ForegroundColor Red
}

# Web uygulamasını başlat
Write-Host "🌐 Web uygulaması başlatılıyor (port 3000)..." -ForegroundColor Cyan
$webPath = Join-Path $projectRoot "apps\web"
if (Test-Path $webPath) {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$webPath'; Write-Host '🌐 Web Uygulaması Başlatılıyor...' -ForegroundColor Green; pnpm dev" -WindowStyle Normal
    Start-Sleep -Seconds 2
} else {
    Write-Host "❌ Web dizini bulunamadı: $webPath" -ForegroundColor Red
}

Write-Host ""
Write-Host "✅ Servisler başlatıldı!" -ForegroundColor Green
Write-Host "📍 API: http://localhost:3001/health" -ForegroundColor Yellow
Write-Host "📍 Web: http://localhost:3000" -ForegroundColor Yellow
Write-Host ""
Write-Host "Her servis ayrı bir PowerShell penceresinde çalışıyor." -ForegroundColor Cyan
Write-Host "Servisleri durdurmak için ilgili pencereleri kapatın." -ForegroundColor Cyan
