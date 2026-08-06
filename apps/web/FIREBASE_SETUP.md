# Firebase kurulum rehberi (assettracker-ef56b)

Firestore’da `users` tablosu (koleksiyon) **ilk kullanıcı belgesi yazılınca** görünür. Admin bootstrap veya kayıt bunu oluşturur.

## 1) Authentication aç

1. [Firebase Console](https://console.firebase.google.com/) → proje **AssetTracker** (`assettracker-ef56b`)
2. Sol menü **Build → Authentication** → **Get started**
3. **Sign-in method** → **Email/Password** → Enable → Save

## 2) Firestore Database aç

1. **Build → Firestore Database** → **Create database**
2. Konum: `europe-west1` (veya size yakın)
3. Başlangıç: **production mode** (sonra kuralları yayınlayacağız)
4. Rules sekmesine [`firestore.rules`](./firestore.rules) içeriğini yapıştır → **Publish**

> Not: Boş Firestore’da koleksiyon listesi boş görünür. Bu normaldir.

## 3) Web App config al (apiKey)

1. Dişli ikon **Project settings**
2. Altta **Your apps** → **</> Web** ile uygulama ekle (yoksa)
3. `firebaseConfig` objesini kopyala; alanlar:

```
apiKey
authDomain
projectId
storageBucket
messagingSenderId
appId
```

## 4) Service Account al (admin bootstrap)

1. **Project settings → Service accounts**
2. **Generate new private key** → JSON indir
3. JSON içinden:
   - `client_email` → `FIREBASE_ADMIN_CLIENT_EMAIL`
   - `private_key` → `FIREBASE_ADMIN_PRIVATE_KEY` (tırnak içinde, `\n` satır kırımları kalabilir)

## 5) `.env.local` oluştur

`apps/web/.env.example` dosyasını `apps/web/.env.local` olarak kopyala ve doldur:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=assettracker-ef56b.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=assettracker-ef56b
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=assettracker-ef56b.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=152023320402
NEXT_PUBLIC_FIREBASE_APP_ID=1:152023320402:web:...

FIREBASE_ADMIN_CLIENT_EMAIL=firebase-adminsdk-...@assettracker-ef56b.iam.gserviceaccount.com
FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

ADMIN_EMAIL=senin-admin@email.com
ADMIN_PASSWORD=@Mk751953
```

`.env.local` asla GitHub’a commit edilmez.

## 6) Dev sunucusunu yeniden başlat

Env değişince Next.js’i durdurup tekrar:

```bash
pnpm --filter @asset-tracker/web dev
```

## 7) Admin + `users` koleksiyonunu oluştur

```bash
pnpm --filter @asset-tracker/web bootstrap:admin
```

Başarılı olursa Firestore’da **users** koleksiyonu ve admin belgesi görünür (`role: admin`, `status: approved`). Şifre yalnızca Firebase Auth’ta hash’lenir.

---

Config’leri hazırlayınca sohbete **yapıştır** (veya `.env.local`’i doldurduğunu yaz); admin bootstrap’ı burada da çalıştırabiliriz.
