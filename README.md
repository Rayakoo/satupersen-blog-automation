# Satu Persen Blog Automation (DEMO)

Prototipe sistem automasi harian untuk menghasilkan artikel blog **Satu Persen** yang teroptimasi **SEO, AEO, dan GEO**, lengkap dengan *quality gate* ganda, *safety gate* kesehatan mental, dan mini app evaluasi non-teknis.

> **Batasan Demo:** Sistem berjalan sepenuhnya pada infrastruktur pribadi (VPS Coolify + n8n + PostgreSQL + Next.js), tidak menerbitkan apa pun ke `satupersen.net`, seluruh halaman diberi label **DEMO**, dan dilindungi `noindex, nofollow` (`X-Robots-Tag`, `<meta name="robots">`, dan `robots.txt`).

---

## 1. Diagram Alur Automasi

```mermaid
flowchart LR
    A["Cron 07:00 WIB (Asia/Jakarta)<br/>atau Tombol 'Jalankan Sekarang'"] --> B["1. Pilih Topik & Safety Gate<br/>(Regex + Gemini 3.5 Flash-Lite)"]
    B -->|Bunuh diri / Self-harm| H1["STOP: Ditahan<br/>(held_high_risk)"]
    B -->|Aman| C["2. Cek Duplikasi 2 Lapis<br/>(6.135 URL Sitemap + Semantic Intent)"]
    C -->|Duplikat| H2["Lewati<br/>(skipped_duplicate)"]
    C -->|Unik| D["3. Riset Kredibel & Verifikasi<br/>(Tavily + Ping HTTP 200)"]
    D --> E["4. Writer Agent (Gemini 3.8 Flash)<br/>JSON Terstruktur + Injeksi Disclaimer 119"]
    E --> F["5. Dual Quality Gate<br/>(Kode Deterministik + LLM-as-Judge)"]
    F -->|"Skor < 80 / Critical Fail<br/>(maks 2x retry)"| E
    F -->|Lolos / Habis Retry| G["6. Simpan ke PostgreSQL & Mini App<br/>Status: Siap Ditinjau + Biaya Aktual"]
    E -.->|Node Crash / API 500| ERR["Error Handler Workflow<br/>Catat Error + Lepas Lock + Jadwal Besok Aman"]
```

---

## 2. Temuan Audit Blog Satu Persen → Standar Kualitas Otomatis

Dari audit teknis sopan (`scripts/audit-satupersen.mjs`, patuh `robots.txt` + jeda 1,5 detik) terhadap dua contoh di brief plus artikel terbaru:
1. **`<title>` vs `<h1>` tidak sinkron** pada *Kapan overthinking perlu ditangani profesional* → di automasi dipaksa identik (`title === seoTitle === H1`).
2. **Tag operasional CMS bocor ke JSON-LD publik** (`"blog-studio-konseling"`, `"blog-studio-day-..."`) & `abstract` terpotong kasar → JSON-LD dibangun secara deterministik dengan `keywords` semantik bersih dan `abstract` utuh.
3. **Tidak ada FAQ, tidak ada Direct Answer di awal, H2 duplikat, dan hampir nol referensi eksternal** pada artikel *In-house training Palangkaraya* → automasi mewajibkan `directAnswer` tepat **40–60 kata**, minimal **3 H2 pertanyaan**, **4–5 FAQ + `FAQPage`**, zero H2 duplikat, dan minimal **2–4 sumber terverifikasi HTTP 200**.
4. **Belum ada nama peninjau (`reviewedBy`)** dan **meta description terpotong elipsis `…`** pada artikel pembanding → untuk kesehatan mental otomatis menyuntikkan **`[menunggu peninjau dari Satu Persen]`** + disclaimer krisis **`119, tekan 8 (Healing119), atau IGD terdekat`** secara deterministik (bukan diserahkan ke kebebasan LLM).

---

## 3. Cara Menjalankan

### A. Database & Workflow n8n
1. Buat database PostgreSQL (`satupersen_blog`) dan jalankan [`sql/init.sql`](sql/init.sql) untuk membuat 7 tabel + seed layanan resmi Satu Persen + antrean topik.
2. Buat 3 Credentials di n8n (tanpa API key di dalam JSON workflow):
   - **Postgres:** koneksi internal ke `satupersen_blog`
   - **Header Auth (`Gemini API Key`):** `x-goog-api-key: <GEMINI_API_KEY>`
   - **Header Auth (`Tavily API Key`):** `Authorization: Bearer <TAVILY_API_KEY>`
3. Import 3 workflow dari folder `n8n/`:
   - `n8n/sync-existing-posts.json` → jalankan sekali untuk mengisi ~6.135 URL dari `sitemap.xml` ke `existing_posts`.
   - `n8n/error-handler.json` → hubungkan di *Settings → Error Workflow* pada Main Pipeline.
   - `n8n/main-pipeline.json` → pastikan timezone `Asia/Jakarta`, lalu **Publish**.

### B. Mini App Next.js (`web/`)
```bash
cd web
cp .env.example .env   # isi DATABASE_URL, N8N_WEBHOOK_URL, DEMO_PASSCODE
npm install
npm run build
npm run start
```
Untuk deploy di Coolify: gunakan `web/Dockerfile` dengan base directory `/web` dan pastikan opsi *Connect to Predefined Network* aktif agar terhubung ke PostgreSQL internal.

---

## 4. Arsitektur Model & Perkiraan Biaya per Artikel

Pipeline memakai pendekatan **Hybrid Model** agar kualitas Bahasa Indonesia empatik & akurasi sitasi tinggi namun tetap hemat biaya:
- **Classifier & Semantic Dedup:** `gemini-3.5-flash-lite` (\$0,30 / 1M input, \$2,50 / 1M output)
- **Writer Agent & LLM-as-Judge:** `gemini-3.8-flash` (\$0,75 / 1M input, \$3,75 / 1M output)
- **Riset Web Terarah:** Tavily Search API (*free tier* 1.000 query/bln; estimasi tarif berbayar ~\$0,005/query)

| Komponen per 1 Artikel | Estimasi Pemakaian | Estimasi Biaya (USD) | Estimasi Biaya (IDR, kurs 16.200) |
| :--- | :--- | :---: | :---: |
| Safety + Semantic Dedup (`3.5-flash-lite`) | ~2.000 in / ~300 out | \$0,0014 | ~Rp23 |
| Writer + LLM-as-Judge (`3.8-flash`, 0–1x revisi) | ~12.000 in / ~4.500 out | \$0,0259 | ~Rp420 |
| Tavily Authoritative Search | 1 query | \$0,0050 *(Rp0 di free tier)* | ~Rp81 |
| **Total Estimasi / Artikel** | **~18.800 token** | **~\$0,027 – \$0,045** | **~Rp450 – Rp750** |

*(Angka aktual per eksekusi tercatat otomatis di halaman **Riwayat & Biaya** pada mini app langsung dari `usageMetadata` API.)*

---

## 5. Kelemahan Jujur yang Diketahui

1. **Verifikasi klinis tidak menggantikan psikolog:** Meski sumber diverifikasi HTTP 200 dan diaudit LLM-as-Judge, nuansa klinis psikologi Indonesia tetap membutuhkan peninjauan akhir manusia (psikolog ber-SIPP Satu Persen) sebelum tayang.
2. **Akses paywall jurnal ilmiah:** Beberapa jurnal akademik mengembalikan HTTP 403/paywall saat di-ping sehingga otomatis gugur; sumber lebih banyak bertumpu pada abstrak PubMed/PMC, WHO, APA, dan institusi publik terbuka.
3. **Deduplikasi berbasis sitemap slug:** Katalog `existing_posts` membaca URL & slug dari `sitemap.xml` (demi sopan tanpa *scrape* 6.135 halaman HTML penuh), sehingga perbandingan semantik menggunakan judul hasil inferensi slug + LLM, bukan isi paragraf penuh artikel lama.
4. **Ilustrasi visual belum auto-render:** Sistem baru menghasilkan saran visual & `altText` SEO deskriptif; aset gambar final masih menunggu tim desain/stok foto.

---

## 6. Rencana Integrasi ke Blog Satu Persen (Jangka Panjang)

Dari hasil audit, blog Satu Persen menggunakan **Nuxt.js + Ghost CMS (`hantu.satupersen.net`)**. Untuk menyambungkan automasi ini ke produksi tanpa risiko tayang tanpa review:
1. **Ganti node akhir `Simpan ke DB Demo`** menjadi panggilan **Ghost Admin API (`POST /ghost/api/admin/posts/`)** dengan autentikasi JWT *Admin API Key* yang tersimpan di n8n Credentials, menggunakan `status: "draft"` secara permanen.
2. **Alur Persetujuan Manusia (*Human-in-the-Loop*):** Khusus kategori Kesehatan Mental, artikel terkunci di status `draft` / `in_review` hingga psikolog Satu Persen meninjau, mengganti placeholder `[menunggu peninjau dari Satu Persen]` ke profil peninjau asli (mengisi `reviewedBy` di JSON-LD), lalu mempublikasikan.
3. **Sinkronisasi Otomatis via Webhook Ghost:** Pasang webhook `post.published` dari Ghost CMS ke n8n untuk langsung memperbarui tabel `existing_posts` secara real-time, menggantikan kebutuhan *polling* `sitemap.xml`.
4. **Internal Knowledge Base (Opsional):** Tambahkan indeks transkrip video YouTube resmi Satu Persen agar Writer Agent dapat menyisipkan rujukan edukasi internal Satu Persen secara natural di samping jurnal ilmiah.
