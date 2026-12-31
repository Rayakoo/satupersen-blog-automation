# Kontrak Payload JSON: Next.js Mini App ↔ n8n ↔ PostgreSQL

## 1. Trigger Manual (Next.js → n8n Webhook)

**Mini App Live:** `https://satupersen.rafiananta.my.id`
**Endpoint n8n:** `POST https://n8n.rafiananta.my.id/webhook/sp-blog-trigger`
**Header Wajib:**
- `Content-Type: application/json`
- `x-webhook-secret: <N8N_WEBHOOK_SECRET>` (disimpan di server env Next.js & Header Auth / Code check di n8n)

**Request Body dari Next.js (`POST /api/runs/trigger`):**
```json
{
  "runId": "uuid-dari-automation_runs",
  "topicId": "uuid-dari-topic_queue-opsional",
  "triggerType": "manual"
}
```

**Response n8n (langsung `202 Accepted` / `200 OK` sebelum pipeline selesai agar anti-timeout):**
```json
{
  "accepted": true,
  "runId": "uuid-dari-automation_runs",
  "message": "Pipeline started asynchronously"
}
```

---

## 2. Daftar 6 Step Progres (`automation_runs.current_step` & `run_logs`)

| `step_number` | `step_key` | `step_label` |
| :---: | :--- | :--- |
| 1 | `topic_safety` | Pilih Topik & Safety Gatekeeper |
| 2 | `dedup_check` | Cek Duplikasi vs Blog Satu Persen |
| 3 | `grounded_research` | Riset & Verifikasi Sumber HTTP 200 |
| 4 | `write_article` | Penulisan Artikel (SEO/AEO/GEO) |
| 5 | `quality_gate` | Pemeriksaan Kualitas & Auto-Revisi |
| 6 | `save_article` | Simpan Artikel & Hitung Biaya |

---

## 3. Polling Status Progres (Frontend → Next.js API)

**Endpoint:** `GET /api/runs/[id]` (dipolling tiap 2 detik saat `isRunning === true`)
```json
{
  "id": "uuid",
  "status": "running",
  "currentStep": "grounded_research",
  "stepNumber": 3,
  "totalSteps": 6,
  "isRunning": true,
  "topic": {
    "id": "uuid",
    "topicTitle": "...",
    "category": "self_development"
  },
  "logs": [
    {
      "stepNumber": 1,
      "stepKey": "topic_safety",
      "stepLabel": "Pilih Topik & Safety Gatekeeper",
      "status": "completed",
      "message": "Topik lolos safety gate (non-high-risk).",
      "createdAt": "2026-12-30T07:00:02.000Z"
    }
  ],
  "articleSlug": null,
  "errorMessage": null
}
```

---

## 4. Kontrak Output JSON Writer Agent (Gemini 3.8 Flash)

```json
{
  "title": "Judul Artikel (35-65 karakter, sama persis dengan H1 & seoTitle)",
  "seoTitle": "Judul Artikel (sama persis dengan title)",
  "slug": "slug-pendek-3-sampai-6-kata",
  "metaDescription": "Ringkasan utuh 135-155 karakter yang diakhiri tanda baca lengkap.",
  "primaryKeyword": "keyword utama",
  "secondaryKeywords": ["keyword turunan 1", "keyword turunan 2", "keyword turunan 3"],
  "searchIntent": "informational",
  "directAnswer": "Jawaban langsung 45-55 kata yang menjawab inti judul secara padat, empatik, dan mudah dikutip AI.",
  "keyTakeaways": [
    "Poin inti 1",
    "Poin inti 2",
    "Poin inti 3",
    "Poin inti 4"
  ],
  "bodyMarkdown": "## Pertanyaan H2 pertama?\\n\\nIsi artikel lengkap dengan sitasi [S1]...",
  "faqs": [
    { "question": "Pertanyaan 1?", "answer": "Jawaban mandiri 35-65 kata." }
  ],
  "references": [
    {
      "sourceId": "S1",
      "title": "Judul Sumber",
      "publisher": "WHO / APA / PubMed / dll",
      "url": "https://... (wajib dari whitelist HTTP 200)",
      "supportedClaim": "Ringkasan klaim yang didukung sumber ini"
    }
  ],
  "internalLinks": [
    {
      "anchorText": "sesi konseling bersama psikolog Satu Persen",
      "url": "https://satupersen.net/layanan/konsultasi/konseling",
      "reason": "Relevan saat pembaca membutuhkan evaluasi profesional"
    }
  ],
  "imageAltSuggestions": [
    {
      "placement": "hero",
      "altText": "Ilustrasi pekerja muda merasa kelelahan mental di meja kerja saat mengalami tanda burnout",
      "caption": "Mengenali batas kelelahan sejak dini membantu pemulihan lebih cepat"
    }
  ]
}
```
