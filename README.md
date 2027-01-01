# Satu Persen Blog Automation (DEMO)

Prototipe sistem automasi harian untuk menghasilkan artikel blog **Satu Persen** yang teroptimasi **SEO, AEO, dan GEO**, lengkap dengan *safety gate* kesehatan mental, cek anti-duplikasi terhadap 6.135 URL blog publik, *quality gate* ganda, dan mini app evaluasi ramah non-teknis.

- **Mini App Live (Demo, `noindex`):** https://satupersen.rafiananta.my.id
- **Video Demo (≤ 5 Menit):** https://drive.google.com/file/d/1U85tRPA4Of1QiuCGayXolCDXSXuWXuoR/view?usp=sharing
- **Laporan & Bukti Pengujian Eksternal:** [docs/LAPORAN_BUKTI_TESTING.md](docs/LAPORAN_BUKTI_TESTING.md)
- **Repositori & Ekspor Workflow Bersih (0 API Key):** https://github.com/Rayakoo/satupersen-blog-automation *(folder `/n8n`)*
- **Batasan Demo:** Berjalan 100% di infrastruktur pribadi (Coolify VPS + n8n + PostgreSQL + Next.js), tidak menerbitkan apa pun ke `satupersen.net`, berlabel **DEMO**, dan dilindungi `noindex, nofollow` (`X-Robots-Tag`, `<meta name="robots">`, serta `/robots.txt`).

---

## 1. Diagram Alur Automasi

```mermaid
flowchart TD
    T1["Schedule Trigger<br/>07:00 WIB (Asia/Jakarta)"] --> CFG["Pipeline Config & Init Run<br/>(PostgreSQL automation_runs)"]
    T2["Mini App: 'Jalankan Sekarang'<br/>(Passcode + Rate Limit + Lock)"] -->|"POST Webhook<br/>(202 Accepted)"| CFG

    CFG --> S1["Tahap 1: Pilih Topik & Safety Gate<br/>(Regex + Gemini 3.5 Flash-Lite)"]
    S1 -->|"Bunuh diri / Self-harm"| HOLD1["STOP: Ditahan Manusia<br/>(held_high_risk)"]
    S1 -->|Aman| S2["Tahap 2: Anti-Duplikasi 2 Lapis<br/>(6.135 URL Sitemap + Jaccard + Semantic Intent)"]

    S2 -->|"Duplikat (Scheduled)"| LOOP1["Tandai skipped_duplicate<br/>Auto-Loop Topik Berikutnya (maks 3x)"]
    LOOP1 --> S1
    S2 -->|Unik| S3["Tahap 3: Grounded Research<br/>(Tavily Domain Whitelist + Ping HTTP 200)"]

    S3 --> S4["Tahap 4: Writer Agent (Gemini 3.8 Flash)<br/>JSON Terstruktur + Karakter Satu Persen<br/>+ Injeksi Disclaimer 119 & Peninjau"]
    S4 -->|"Error 503"| RETRY503["Wait 30s Backoff Loop (maks 4x)<br/>-> Fallback 3.5 Flash-Lite"]
    RETRY503 --> S4

    S4 --> S5["Tahap 5: Dual Quality Gate<br/>40% Kode Deterministik + 60% LLM-as-Judge<br/>(Skor SEO/AEO/GEO + Poin Pengurang)"]
    S5 -->|"Skor < 80 / Critical Fail<br/>(maks 2x)"| S4
    S5 -->|"Lolos (>= 80) / Habis Retry"| S6["Tahap 6: Simpan ke PostgreSQL & Mini App<br/>Status: Siap Ditinjau + Token & Biaya Aktual"]

    S4 -.->|"Node Crash / Error Tak Terduga"| ERR["Error Handler Workflow<br/>Catat Error + Lepas Lock + Kembalikan Topik<br/>(Jadwal Besok Tetap Jalan)"]
```

---

## 2. Dasar Standar Kualitas (Audit Nyata Blog Satu Persen)

Melalui audit sopan ([scripts/audit-satupersen.mjs](scripts/audit-satupersen.mjs), patuh `robots.txt` + jeda 1,5 detik) terhadap 2 contoh di brief plus 1 artikel terbaru:

| Temuan Audit di Blog Sekarang (Before) | Standar Otomatis di Sistem Ini (After) |
| :--- | :--- |
| `<title>` di Google berbeda dari `<h1>` halaman (*artikel overthinking*) | `title === seoTitle === H1` dikunci 100% sinkron oleh kode QA |
| Tag internal CMS (`blog-studio-konseling`) bocor ke JSON-LD & `abstract` terpotong | JSON-LD dibangun deterministik (`BlogPosting`, `FAQPage`, `Organization`, `reviewedBy`) dengan `keywords` semantik bersih |
| Artikel B2B (*Palangkaraya*) tanpa FAQ, pembuka basa-basi, H2 ganda, & minim referensi | Wajib `directAnswer` tepat **40–60 kata**, Key Takeaways, min. **3 H2 pertanyaan**, **4–5 FAQ**, nol H2 ganda, dan min. **2–5 sumber HTTP 200** |
| Belum ada peninjau & disclaimer 119 hanya di footer global; artikel pembanding menautkan kompetitor | Injeksi deterministik `[menunggu peninjau dari Satu Persen]` + kotak **119 / Healing119 / IGD** di artikel kesehatan mental; internal link hanya dari whitelist layanan resmi Satu Persen |

---

## 3. Cara Menjalankan

### A. Database & 3 Workflow n8n
1. Buat database PostgreSQL (`satupersen_blog`) lalu jalankan [`sql/init.sql`](sql/init.sql) (7 tabel + seed layanan Satu Persen + antrean topik).
2. Buat 3 Credentials di n8n (**tanpa API key di dalam file JSON**):
   - **Postgres:** koneksi internal ke `satupersen_blog`
   - **Header Auth (`Gemini API Key`):** `x-goog-api-key: <GEMINI_API_KEY>`
   - **Header Auth (`Tavily API Key`):** `Authorization: Bearer <TAVILY_API_KEY>`
3. Import 3 workflow dari folder [`n8n/`](n8n/):
   - `sync-existing-posts.json` → jalankan 1× untuk mengisi ~6.135 URL dari `sitemap.xml` ke `existing_posts`.
   - `error-handler.json` → hubungkan di *Workflow Settings → Error Workflow* pada Main Pipeline.
   - `main-pipeline.json` → pastikan Timezone `Asia/Jakarta`, Cron `0 7 * * *`, lalu **Publish**.

### B. Mini App Next.js (`web/`)
```bash
cd web
cp .env.example .env   # isi DATABASE_URL, N8N_WEBHOOK_URL, DEMO_PASSCODE, MAX_MANUAL_RUNS_PER_DAY
npm install
npm run build
npm run start
```
Di Coolify: gunakan Build Pack `Dockerfile`, Base Directory `/web`, Port `3000`, dan aktifkan *Connect to Predefined Network* agar terhubung ke PostgreSQL internal.

---

## 4. Biaya per Artikel & Arsitektur Hybrid Model

Sistem memakai **Hybrid Model** untuk menyeimbangkan kualitas Bahasa Indonesia empatik dan biaya operasional rendah:
- **Writer Agent:** `gemini-3.8-flash` (\$0,75/1M input, \$3,75/1M output termasuk *thinking tokens*)
- **Safety Gate, Semantic Dedup, LLM-as-Judge & Fallback:** `gemini-3.5-flash-lite` (\$0,30/1M input, \$2,50/1M output)
- **Grounded Research:** Tavily Search API (*free tier* 1.000 query/bulan; simulasi tarif berbayar \$0,005/query)

| Komponen per 1 Artikel | Pemakaian Aktual | Simulasi Tarif Paid Tier (USD) | Simulasi Biaya (IDR, Rp16.200/USD) |
| :--- | :--- | :---: | :---: |
| Safety Gate + Semantic Dedup (`3.5-flash-lite`) | ~1.500–2.500 token | \$0,001 – \$0,002 | ~Rp20 – Rp35 |
| Writer (`3.8-flash`) + Judge (`3.5-flash-lite`) | ~9.000–14.000 token | \$0,018 – \$0,035 | ~Rp300 – Rp570 |
| Tavily Authoritative Search | 1 query | \$0,005 *(Rp0 di free tier)* | ~Rp81 |
| **Total per Artikel** | **~10.900 – 16.500 token** | **~\$0,023 – \$0,042** | **~Rp375 – Rp680** |



---

## 5. Kelemahan Jujur yang Diketahui

1. **Paywall jurnal ilmiah:** Jurnal berbayar yang mengembalikan HTTP 403 otomatis gugur saat verifikasi link, sehingga sumber lebih banyak bertumpu pada publikasi terbuka (PubMed/PMC, WHO, APA, Harvard Health, SHRM, HBR, CIPD).
2. **Deduplikasi berbasis sitemap slug:** Untuk bersikap sopan tanpa *scrape* 6.135 halaman HTML penuh, katalog `existing_posts` mengindeks URL & judul hasil inferensi slug dari `sitemap.xml`, bukan seluruh isi paragraf artikel lama. jadi jika isi konten sama namun slug berbeda bisa saja masih ada duplikasi mungkin bakal beda cerita kalau ada RAG yang menyambung ke database blog satupersen
4. **Ketergantungan stabilitas Free Tier API:** Pada trafik tinggi, `gemini-3.8-flash` sesekali mengembalikan `503` (telah dimitigasi dengan 5× retry + 30s backoff loop 4× + fallback ke `3.5-flash-lite`). Di produksi, akun *Paid Tier* akan jauh lebih stabil. ini karena demo dan menggunakan free tier API jadi dikarenakan itu mendapat least priority sehingga kadang service unavailable dan karena auto retry dari n8n cuma mentok 5 kali per nodes jadi saya mengakalinya dengan cara membuat loop if (continue on error) dan jeda agar menunggu sampai model tersedia jika loop masih dibawah threshold maka akan dicoba lagi hingga melewati jika amsih tidak bisa maka dialihkan ke model 3.5, dan flow ini yang membuat flow otomasi dan generate jadi lama bisa sampai 30 menit. bakal beda cerita jika pakai api key berbayar yang pas as you go
5. **Ilustrasi visual belum auto-render:** Sistem menghasilkan saran visual & `altText` SEO deskriptif; aset gambar final masih diisi oleh tim desain/CMS. 

---

## 6. Rencana Integrasi ke Blog Satu Persen (Jangka Panjang)

Hasil audit menunjukkan blog Satu Persen berjalan di **Nuxt.js + Ghost CMS (`hantu.satupersen.net`)**. Untuk menyambungkan automasi ini ke produksi tanpa mengubah kebiasaan kerja tim editorial:
1. **Kirim sebagai Draft ke Ghost CMS:** Ganti node akhir `Simpan ke DB Demo` menjadi `POST /ghost/api/admin/posts/` via **Ghost Admin API** (autentikasi JWT di n8n Credentials) dengan `status: "draft"` permanen — **tidak pernah auto-publish**.
2. **Human-in-the-Loop di Dashboard Ghost:** Editor dan psikolog meninjau draf + catatan perbaikan QA langsung di Ghost CMS, mengganti placeholder `[menunggu peninjau dari Satu Persen]` ke profil peninjau asli (mengisi `reviewedBy` JSON-LD), lalu menekan **Publish**.
3. **Sinkronisasi Otomatis via Webhook:** Aktifkan webhook `post.published` dari Ghost ke n8n untuk langsung menambah artikel baru ke tabel `existing_posts` secara real-time.
4. **Internal Knowledge Base (Opsional):** Indeks transkrip video YouTube resmi Satu Persen agar artikel dapat menyisipkan rujukan konten internal Satu Persen secara natural selain jurnal internasional.
