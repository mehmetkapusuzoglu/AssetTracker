# API Routes Test Kılavuzu

## Dev Server'ı Başlatma

PowerShell path encoding sorunu nedeniyle, dev server'ı manuel olarak başlatmanız gerekiyor:

1. **Terminal/PowerShell'de şu komutu çalıştırın:**
   ```powershell
   cd "C:\Users\mehmet.kapusuzoglu\Desktop\Gelir Değerleme\apps\web"
   pnpm dev
   ```

2. **Veya VS Code'da:**
   - Terminal açın (Ctrl + `)
   - `cd apps/web` yazın
   - `pnpm dev` yazın

## Test Edilecek Endpoint'ler

Dev server başladıktan sonra (genellikle 15-20 saniye sürer), browser'da şu URL'leri test edin:

### 1. Health Check
```
http://localhost:3000/api/health
```
**Beklenen Response:**
```json
{
  "status": "healthy",
  "service": "api",
  "timestamp": "2026-02-05T..."
}
```

### 2. Gold Types
```
http://localhost:3000/api/v1/gold/types
```
**Beklenen Response:**
```json
{
  "goldTypes": [
    {
      "kod": "HH",
      "widgetAciklama": "...",
      "satisNumeric": 6841.17,
      ...
    }
  ]
}
```

### 3. Currency Types
```
http://localhost:3000/api/v1/currency/types
```

### 4. Bulk Prices (POST)
Browser'da test etmek için:
- Developer Tools (F12) açın
- Console'a şunu yazın:
```javascript
fetch('http://localhost:3000/api/v1/prices/bulk', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    assets: [{ type: 'GOLD', symbol: 'HH' }]
  })
})
.then(r => r.json())
.then(console.log)
```

## Sorun Giderme

### "Connection Failed" Hatası
- Dev server'ın çalıştığından emin olun
- Terminal'de "Ready" mesajını bekleyin
- Port 3000'in başka bir uygulama tarafından kullanılmadığından emin olun

### 404 Not Found
- Route dosyalarının doğru dizinde olduğundan emin olun: `apps/web/app/api/`
- Dev server'ı yeniden başlatın
- Browser cache'ini temizleyin

### Module Not Found (axios)
- `pnpm install` çalıştırın
- `apps/web/node_modules/axios` dizininin var olduğundan emin olun

## Portfolio Sayfasında Test

1. `http://localhost:3000/portfolio` sayfasına gidin
2. "Güncel Fiyat" butonuna tıklayın
3. Browser Console'u açın (F12) ve hataları kontrol edin
4. Network sekmesinde API isteklerini kontrol edin
