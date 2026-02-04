# API Servisini Başlatma Scripti

Write-Host "🚀 API Servisi Başlatılıyor..." -ForegroundColor Green

$apiPath = "services\api"

if (-not (Test-Path $apiPath)) {
    Write-Host "❌ API dizini bulunamadı: $apiPath" -ForegroundColor Red
    exit 1
}

Set-Location $apiPath

# node_modules kontrolü
if (-not (Test-Path "node_modules")) {
    Write-Host "📦 node_modules yok, yükleniyor..." -ForegroundColor Yellow
    pnpm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ pnpm install başarısız!" -ForegroundColor Red
        exit 1
    }
}

Write-Host "✅ API servisi başlatılıyor..." -ForegroundColor Green
Write-Host "📍 API adresi: http://localhost:3000" -ForegroundColor Cyan
Write-Host "📊 Health check: http://localhost:3000/health" -ForegroundColor Cyan
Write-Host ""

pnpm dev
