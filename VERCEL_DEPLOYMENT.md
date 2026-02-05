# Vercel Deployment Guide

## Environment Variables

Vercel'de uygulamayı deploy etmek için aşağıdaki environment variable'ları ayarlamanız gerekiyor:

### Required Environment Variables

1. **NEXT_PUBLIC_API_URL**: Backend API'nin URL'i
   - Production için: `https://your-api-domain.com`
   - Örnek: `https://asset-api.vercel.app` veya `https://api.yourdomain.com`

### Vercel'de Environment Variable Ayarlama

1. Vercel Dashboard'a gidin
2. Projenizi seçin
3. Settings > Environment Variables bölümüne gidin
4. Aşağıdaki variable'ı ekleyin:
   - **Name**: `NEXT_PUBLIC_API_URL`
   - **Value**: Backend API'nizin URL'i (örn: `https://your-api-domain.com`)
   - **Environment**: Production, Preview, Development (hepsini seçin)

### Backend API Deployment

Backend API'yi ayrı bir servis olarak deploy etmeniz gerekiyor:

**Seçenek 1: Vercel Serverless Functions**
- `services/api` dizinini ayrı bir Vercel projesi olarak deploy edin
- Vercel otomatik olarak serverless functions olarak çalıştırır

**Seçenek 2: Render, Railway, veya başka bir servis**
- `services/api` dizinini ayrı bir servis olarak deploy edin
- URL'i `NEXT_PUBLIC_API_URL` olarak ayarlayın

**Seçenek 3: Vercel Projesi içinde API Routes**
- Next.js API routes kullanarak API'yi aynı projede çalıştırın
- Bu durumda `NEXT_PUBLIC_API_URL` boş bırakılabilir (aynı origin kullanılır)

### Örnek Vercel Environment Variables

```
NEXT_PUBLIC_API_URL=https://asset-api.vercel.app
```

### Notlar

- `NEXT_PUBLIC_` prefix'i olan variable'lar client-side'da kullanılabilir
- Environment variable'ları değiştirdikten sonra yeniden deploy etmeniz gerekir
- Production ve Preview environment'ları için ayrı URL'ler kullanabilirsiniz
