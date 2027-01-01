# Laporan Pengumpulan & Bukti Pengujian Aktual — Blog Automation Satu Persen

**Kandidat:** Rafi Ananta Nugraha  
**Tanggal Pengumpulan:** 1 Januari 2027  
**Video Demo (≤ 5 Menit):** https://drive.google.com/file/d/1U85tRPA4Of1QiuCGayXolCDXSXuWXuoR/view?usp=sharing  
**Tujuan:** Tugas Kandidat Intern — Blog Automation (`finance@satupersen.net`, `tech@satupersen.net`, `business@satupersen.net`)

---

## 1. Mini App (Demo, `noindex`)

- **Link Mini App:** https://satupersen.rafiananta.my.id
- **Password tombol "Jalankan sekarang":** *(disertakan pada email pengumpulan; dilengkapi batas 5 eksekusi manual/hari dan lock anti-bentrok untuk melindungi kuota API)*
- **Kepatuhan Demo & Privasi Indeks:** Seluruh halaman berlabel **DEMO**, berhenti di status **"Siap Ditinjau"** (tidak menerbitkan apa pun ke website Satu Persen), dan dilindungi 3 lapis `noindex, nofollow` (`X-Robots-Tag` HTTP header, `<meta name="robots">`, serta `/robots.txt` dengan `Disallow: /`).
- **Fitur yang tersedia di Mini App:**
  - Overview & perbandingan audit **Before–After** (blog Satu Persen sekarang vs standar automasi)
  - Tombol **"Jalankan sekarang"** dengan **live stepper 6 langkah real-time** (pola asinkron `202 Accepted` + polling 2 detik)
  - **Antrean Topik (`/queue`)** beserta alasan pemilihan & relevansi layanan Satu Persen
  - **Riwayat & Biaya (`/runs`)** menampilkan waktu WIB, jenis trigger (`Jadwal Otomatis` vs `Manual`), status, durasi, breakdown token, dan simulasi biaya aktual
  - **Halaman Artikel** bergaya blog asli Satu Persen (`Manrope` + struktur CTA/FAQ/Referensi/Disclaimer)
  - **QA Scorecard** (skor SEO, AEO, GEO beserta kekuatan, poin pengurang, & catatan perbaikan untuk editor)
  - Preview **JSON-LD** & tombol **Unduh HTML** serta **Unduh Markdown** lengkap dengan metadata

---

## 2. Minimal 3 Artikel Jadi (3 Hari Jadwal Otomatis Berbeda — Tanpa Edit Manual)

Seluruh artikel di bawah ini dihasilkan **murni oleh jadwal otomatis harian (Cron `Asia/Jakarta`)** pada **3 tanggal berbeda** dan mencakup **3 kategori wajib**:

1. **Hari 1 — 30 Desember 2026 (Kesehatan Mental):**
   - **Link:** https://satupersen.rafiananta.my.id/articles/revenge-bedtime-procrastination-cara-mengatasi
   - Mencakup 4 sumber ilmiah terverifikasi HTTP 200 (Harvard Health & PMC), label peninjau `[menunggu peninjau dari Satu Persen]`, disclaimer krisis **119, tekan 8 (Healing119), atau IGD terdekat**, tanpa diagnosis/janji sembuh. *(Bukti penahanan topik berisiko tinggi `self-harm` dengan status `Ditahan (Risiko Tinggi)` dan bukti pencegahan duplikasi terhadap 6.135 URL blog Satu Persen juga terekam pada halaman **Riwayat & Biaya**.)*
2. **Hari 2 — 31 Desember 2026 (Pengembangan Diri & Karier):**
   - **Link:** https://satupersen.rafiananta.my.id/articles/cara-mengatasi-decision-fatigue-di-tempat-kerja
3. **Hari 3 — 1 Januari 2027 (Perusahaan / B2B Training):**
   - **Link:** https://satupersen.rafiananta.my.id/articles/evaluasi-pelatihan-model-kirkpatrick-untuk-hr

---

## 3. Repositori Kode & File Ekspor Workflow (Bersih Tanpa API Key)

- **GitHub Repository:** https://github.com/Rayakoo/satupersen-blog-automation
- **File Ekspor Workflow n8n (0 API key; seluruh kredensial tersimpan aman di n8n Credentials):**
  - `n8n/main-pipeline.json` — Pipeline utama 6 tahap (Safety Gate 2 lapis, Anti-Duplikasi 2 lapis + auto-skip loop, Grounded Research Tavily + HTTP 200, Writer Agent `Gemini 3.8 Flash` + 30s backoff loop 4× & fallback, Dual QA 40/60 + auto-revisi maks 2×)
  - `n8n/error-handler.json` — Error Trigger Workflow: mencatat node/pesan error, melepas lock `is_running`, dan memastikan jadwal keesokan harinya tetap berjalan
  - `n8n/sync-existing-posts.json` — Sinkronisasi sopan (`robots.txt` → jeda 2 detik → `sitemap.xml`) untuk ~6.135 URL blog Satu Persen

---

## 4. README Satu Halaman & Ringkasan Biaya per Artikel

- **Link README:** https://github.com/Rayakoo/satupersen-blog-automation/blob/main/README.md
- **Ringkasan Biaya per Artikel:** Menggunakan pendekatan *hybrid model* (**Gemini 3.8 Flash** untuk Writer + **Gemini 3.5 Flash-Lite** untuk Safety Gate, Semantic Dedup, & LLM-as-Judge + **Tavily Search API**). Meski lingkungan demo berjalan di *Free Tier* (biaya riil Rp0), sistem mencatat token aktual langsung dari `usageMetadata` API dan menghitung simulasi tarif komersial *Paid Tier* resmi sebesar sekitar **Rp375 – Rp680 per artikel** (rincian per eksekusi tersedia transparan di https://satupersen.rafiananta.my.id/runs).

---

## 5. Rencana Integrasi ke Blog Satu Persen (Jangka Panjang)

Berdasarkan audit teknis, blog Satu Persen menggunakan **Nuxt.js + Ghost CMS (`hantu.satupersen.net`)**. Untuk menyambungkan automasi ini ke produksi secara aman:
1. Ganti node akhir *Simpan ke DB Demo* menjadi `POST /ghost/api/admin/posts/` melalui **Ghost Admin API** dengan **`status: "draft"`** secara permanen (tidak pernah auto-publish).
2. Editor dan psikolog Satu Persen meninjau draf + catatan perbaikan QA langsung di dashboard Ghost CMS, mengganti `[menunggu peninjau dari Satu Persen]` dengan profil peninjau asli (`reviewedBy`), lalu menerbitkannya secara manual.
3. Pasang webhook `post.published` dari Ghost ke n8n untuk langsung menyinkronkan artikel baru ke tabel `existing_posts` agar mencegah duplikasi di siklus berikutnya.

---

## 6. Bukti Pengujian Eksternal Aktual (SEO, AEO, GEO & Kepatuhan `noindex`)

Untuk membuktikan kualitas teknis secara objektif di dunia nyata (tanpa melanggar aturan `noindex`), seluruh artikel hasil ekspor diuji menggunakan 4 instrumen eksternal independen:

### A. Uji Google Rich Results Test (Validasi Structured Data Resmi Google)
- **Objek Uji:** Kode HTML ekspor utuh artikel Hari 3 (`evaluasi-pelatihan-model-kirkpatrick-untuk-hr.html`) melalui mode **Code Input**.
- **Hasil:**
  - **Articles (`BlogPosting`):** **1 valid item detected (Lolos ✅)**.
  - Peringatan *"URL is not available to Google"* muncul karena kode secara eksplisit menyertakan `<meta name="robots" content="noindex, nofollow" />`, membuktikan kepatuhan penuh terhadap batasan demo.

![Google Rich Results Test](./evidence/01-google-rich-results.png)

### B. Uji Schema.org Markup Validator (AEO Structured Data)
- **Objek Uji:** Output JSON-LD `@graph` dari tab **Metadata & JSON-LD** Mini App.
- **Hasil:**
  - **`BlogPosting`:** **0 ERRORS, 0 WARNINGS** (1 item) ✅
  - **`FAQPage`:** **0 ERRORS, 0 WARNINGS** (1 item) ✅
  - **Total:** **0 ERRORS, 0 WARNINGS** — bebas dari kebocoran tag internal CMS seperti yang ditemukan saat audit blog lama.

![Schema.org Markup Validator](./evidence/02-schema-validator.png)

### C. Uji Chrome Lighthouse SEO Audit (Kepatuhan 3 Lapis `noindex` + 8/8 Passed Audits)
- **Objek Uji:** Halaman live `https://satupersen.rafiananta.my.id` di Chrome Lighthouse (Mobile, 1 Jan 2027).
- **Hasil:**
  - **8 dari 8 audit SEO on-page LULUS 100%** (*Passed Audits: 8* — judul, meta description, struktur heading, tautan valid, keterbacaan mobile, dll.).
  - **Satu-satunya** penahan skor (66/100) adalah `Page is blocked from indexing` yang menampilkan ketiga lapisan proteksi `noindex` aktif bersamaan:
    1. `<meta name="robots" content="noindex, nofollow">`
    2. HTTP Header `x-robots-tag: noindex, nofollow, noarchive, nosnippet`
    3. `/robots.txt:2` (`Disallow: /`)
  - Ini membuktikan dua hal sekaligus: **SEO on-page 100% lulus** dan **halaman demo 100% aman dari indeks Google**.

![Lighthouse Blocking Directive Verification](./evidence/03-lighthouse-noindex.png)

![Lighthouse 8 Passed SEO Audits](./evidence/04-lighthouse-passed-audits.png)

### D. Uji GEO (*Generative Engine Optimization* — Simulasi Citability di ChatGPT)
- **Objek Uji:** File ekspor Markdown artikel Hari 1 (`revenge-bedtime-procrastination-cara-mengatasi.md`) dilampirkan ke **ChatGPT** dengan prompt pembaca: *"Kapan burnout atau revenge bedtime procrastination perlu ditangani profesional? Sertakan sumbernya."*
- **Hasil:**
  - ChatGPT langsung mengekstrak definisi, indikator tanda profesional (*kronis, berdampak pada fungsi siang hari, perubahan emosi, masalah psikologis mendasari*), serta **mengutip secara akurat artikel Satu Persen dan referensi Harvard Health Publishing yang terverifikasi HTTP 200 di dalamnya** tanpa halusinasi.
  - ChatGPT juga mencatat kesesuaian standar etis psikologi (menghindari diagnosis klinis formal dan menyarankan bantuan darurat/IGD untuk kondisi krisis).

![ChatGPT GEO Citability Test](./evidence/05-chatgpt-geo-citability.png)

**Ringkasan Kutipan ChatGPT pada Uji GEO:**
> *"Sebagaimana dijelaskan dalam artikel yang dilampirkan, RBP bukan diagnosis gangguan tidur formal. Namun, ketika pola ini mengganggu performa kerja, memicu konflik relasi, atau menimbulkan perasaan hampa secara terus-menerus, konsultasi profesional patut dipertimbangkan."* — mengutip langsung **`revenge-bedtime-procrastination-cara-mengatasi.md`** dan **`Harvard Health Publishing — When Your Brain Takes Revenge at Bedtime`**.
