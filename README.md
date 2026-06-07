# SuaraNada 🎵

Platform upload lagu dengan fitur **direct link boombox SAMP**.  
Stack: Vanilla JS + Node.js Serverless (Vercel) + Supabase

---

## Struktur Project

```
suaranada/
├── api/
│   ├── songs.js        ← GET /api/songs
│   ├── upload.js       ← POST /api/upload
│   └── play.js         ← POST /api/play?id=xxx
├── public/
│   ├── index.html
│   ├── css/style.css
│   └── js/app.js
├── vercel.json
├── package.json
├── .env.example
└── supabase-schema.sql
```

---

## Setup (5 Menit)

### 1. Supabase

1. Daftar di [supabase.com](https://supabase.com)
2. Buat project baru
3. **SQL Editor** → paste isi `supabase-schema.sql` → Run
4. **Storage** → New Bucket → Name: `audio` → **centang Public** → Save
5. **Settings > API** → salin Project URL dan service_role key

### 2. Deploy ke Vercel

1. Upload folder ini ke GitHub (repo baru)
2. Buka [vercel.com](https://vercel.com) → New Project → Import repo
3. Tambah **Environment Variables**:

| Key | Value |
|-----|-------|
| `SUPABASE_URL` | `https://xxxx.supabase.co` |
| `SUPABASE_SERVICE_KEY` | `eyJhbG...` (service_role / secret key) |
| `SUPABASE_BUCKET` | `audio` |
| `PUBLIC_AUDIO_BASE_URL` | `https://xxxx.supabase.co/storage/v1/object/public/audio` |
| `APP_URL` | `https://suaranada.vercel.app` (URL Vercel kamu) |

4. Klik **Deploy** → selesai!

---

## Cara Pakai Link Boombox SAMP

Setelah upload lagu:
1. Klik **"Copy Link SAMP"** di kartu lagu
2. Masuk ke server SAMP → ketik:
   ```
   /boombox https://xxxx.supabase.co/storage/v1/object/public/audio/nama-lagu.mp3
   ```

URL adalah **direct link ke file MP3** — langsung di-stream oleh plugin audio SAMP.

---

## API Endpoints

| Method | Endpoint | Keterangan |
|--------|----------|------------|
| GET | `/api/songs` | Ambil semua lagu (`?genre=Pop&sort=plays&limit=50`) |
| POST | `/api/upload` | Upload lagu (multipart/form-data) |
| POST | `/api/play?id=xxx` | Tambah play count |
