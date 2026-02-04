# API Servisini Başlatma Scripti

Write-Host "🚀 API Servisi Başlatılıyor..." -ForegroundColor Green
Write-Host ""

# Proje dizinine git
$projectRoot = "C:\Users\mehmet.kapusuzoglu\Desktop\Gelir Degerleme"
$apiPath = Join-Path $projectRoot "services\api"

if (-not (Test-Path $apiPath)) {
    Write-Host "❌ API dizini bulunamadı: $apiPath" -ForegroundColor Red
    Write-Host "Lütfen doğru dizinde olduğunuzdan emin olun." -ForegroundColor Yellow
    exit 1
}

Set-Location $apiPath
Write-Host "📁 Dizin: $(Get-Location)" -ForegroundColor Cyan
Write-Host ""

# node_modules kontrolü
if (-not (Test-Path "node_modules")) {
    Write-Host "📦 node_modules yok, yükleniyor..." -ForegroundColor Yellow
    pnpm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ pnpm install başarısız!" -ForegroundColor Red
        exit 1
    }
    Write-Host ""
}

# Port kontrolü
Write-Host "🔍 Port 3001 kontrol ediliyor..." -ForegroundColor Cyan
$portCheck = netstat -ano | findstr ":3001"
if ($portCheck) {
    Write-Host "⚠️  Port 3001 zaten kullanımda!" -ForegroundColor Yellow
    Write-Host "Mevcut bağlantılar:" -ForegroundColor Yellow
    Write-Host $portCheck
    Write-Host ""
    $continue = Read-Host "Devam etmek istiyor musunuz? (Y/N)"
    if ($continue -ne "Y" -and $continue -ne "y") {
        exit 0
    }
}

Write-Host ""
Write-Host "✅ API servisi başlatılıyor..." -ForegroundColor Green
Write-Host "📍 API adresi: http://localhost:3001" -ForegroundColor Cyan
Write-Host "📊 Health check: http://localhost:3001/health" -ForegroundColor Cyan
Write-Host "💰 Price endpoint: http://localhost:3001/api/v1/prices/bulk" -ForegroundColor Cyan
Write-Host ""
Write-Host "Servisi durdurmak için Ctrl+C tuşlarına basın" -ForegroundColor Yellow
Write-Host ""

# API servisini başlat
pnpm dev
