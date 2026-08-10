# Vercel Deployment Guide

## Monorepo Root Directory

İki geçerli seçenek:

### A) Root Directory = `apps/web` (önerilen — sizin ayarınız)

Vercel → Project → **Settings → General → Root Directory** → `apps/web`

`apps/web/vercel.json` (ve kök `vercel.json`) şu ayarlarla uyumludur:

- Install: `cd ../.. && pnpm install --filter @asset-tracker/web...` (mobile/RN paketlerini Vercel’e çekmez)
- Build: `cd ../.. && pnpm --filter @asset-tracker/web build`
- Output: `.next` (**`apps/web/.next` yazmayın** — path iki kez birleşir)

Kök `.npmrc` içinde `node-linker=hoisted` **kullanmayın** — Next binary’si `apps/web/node_modules/next` altında bulunamaz ve Vercel build düşer.

### B) Root Directory = repository root

Root Directory’yi boş bırakırsanız Output’u `apps/web/.next` yapmanız gerekir; şu anki önerilen kurulum A şıkkıdır.

---

## Firebase + Mail Environment Variables

Env ekledikten sonra **Deployments → … → Redeploy** şarttır.  
`NEXT_PUBLIC_*` değerleri **build** sırasında tarayıcı koduna gömülür; sadece kaydetmek yetmez.

| Name | Notes |
|------|--------|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase Web config `apiKey` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `….firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | örn. `assettracker-ef56b` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | |
| `NEXT_PUBLIC_APP_URL` | Production URL (`https://your-app.vercel.app`) |
| `FIREBASE_ADMIN_CLIENT_EMAIL` | Service account email |
| `FIREBASE_ADMIN_PRIVATE_KEY` | `"-----BEGIN PRIVATE KEY-----\n…\n-----END PRIVATE KEY-----\n"` |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | `assettrackerinfo@gmail.com` |
| `SMTP_PASS` | Gmail App Password |
| `SMTP_FROM_NAME` | `Asset Tracker` |
| `MEMBERSHIP_NOTIFY_TO` | `assettrackerinfo@gmail.com` |
| `NEXT_PUBLIC_API_URL` | Harici API varsa |

### Checklist

1. İsimler **tam** `NEXT_PUBLIC_FIREBASE_API_KEY` (typo / ekstra boşluk yok)
2. Environment: **Production**, **Preview**, **Development** (hepsini işaretleyin)
3. Kaydet → **Redeploy** (yeni deployment; “Use existing Build Cache” kapatılabilir)
4. Firebase Console → Authentication → **Authorized domains** → Vercel domain’inizi ekleyin

### “Firebase apiKey eksik” hatası

Neredeyse her zaman: değişken tanımlı ama **yeniden build edilmemiş**, yanlış environment’a eklenmiş, veya Root Directory/build yanlış paketi üretiyor.

---

## Backend API (opsiyonel)

Ayrı fiyat API’si kullanıyorsanız:

```
NEXT_PUBLIC_API_URL=https://your-api.vercel.app
```
