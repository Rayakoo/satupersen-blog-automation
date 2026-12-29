-- ============================================================================
-- Satu Persen Blog Automation — PostgreSQL Schema & Initial Seed
-- Compatible with PostgreSQL 15+ (Coolify Internal DB)
-- ============================================================================
-- Cara pakai di instance PostgreSQL Coolify yang sudah ada:
--   1) CREATE DATABASE satupersen_blog;
--   2) CREATE USER sp_blog_user WITH ENCRYPTED PASSWORD 'GANTI_PASSWORD_KUAT';
--   3) GRANT ALL PRIVILEGES ON DATABASE satupersen_blog TO sp_blog_user;
--   4) Connect ke database satupersen_blog, lalu jalankan file ini.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Whitelist layanan resmi Satu Persen (untuk internal link anti-404)
CREATE TABLE IF NOT EXISTS sp_services (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            TEXT UNIQUE NOT NULL,
    name            TEXT NOT NULL,
    category        TEXT NOT NULL CHECK (category IN ('mental_health', 'self_development', 'corporate_b2b', 'general')),
    url             TEXT UNIQUE NOT NULL,
    description     TEXT NOT NULL,
    cta_guidance    TEXT NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    last_verified_at TIMESTAMPTZ DEFAULT NOW(),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Katalog artikel publik blog Satu Persen (diisi dari sitemap.xml secara sopan)
CREATE TABLE IF NOT EXISTS existing_posts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url             TEXT UNIQUE NOT NULL,
    slug            TEXT UNIQUE NOT NULL,
    inferred_title  TEXT NOT NULL,
    source          TEXT NOT NULL DEFAULT 'satupersen_sitemap',
    last_seen_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_existing_posts_slug ON existing_posts (slug);
CREATE INDEX IF NOT EXISTS idx_existing_posts_title_lower ON existing_posts (LOWER(inferred_title));

-- 3. Antrean topik (mendukung rotasi 3 kategori wajib + topik demo & high-risk test)
CREATE TABLE IF NOT EXISTS topic_queue (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic_title         TEXT NOT NULL,
    primary_keyword     TEXT NOT NULL,
    category            TEXT NOT NULL CHECK (category IN ('mental_health', 'self_development', 'corporate_b2b')),
    search_intent       TEXT NOT NULL CHECK (search_intent IN ('informational', 'commercial_investigation', 'navigational')),
    selection_reason    TEXT NOT NULL,
    target_service_slug TEXT REFERENCES sp_services(slug) ON DELETE SET NULL,
    scheduled_day_slot  INT, -- 1 = Day 1 (30 Des), 2 = Day 2 (31 Des), 3 = Day 3 (1 Jan), NULL = manual/cadangan
    priority            INT NOT NULL DEFAULT 50, -- angka lebih kecil = prioritas lebih tinggi
    status              TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped_duplicate', 'held_high_risk', 'held_qa_failed', 'failed')),
    status_reason       TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_topic_queue_status_priority ON topic_queue (status, priority, created_at);

-- 4. Riwayat eksekusi pipeline & status real-time untuk mini app
CREATE TABLE IF NOT EXISTS automation_runs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic_id            UUID REFERENCES topic_queue(id) ON DELETE SET NULL,
    trigger_type        TEXT NOT NULL CHECK (trigger_type IN ('scheduled', 'manual')),
    scheduled_date_wib  DATE, -- tanggal WIB (Asia/Jakarta) untuk pembuktian 3 hari berbeda
    status              TEXT NOT NULL DEFAULT 'queued'
                        CHECK (status IN ('queued', 'running', 'completed', 'held_high_risk', 'held_qa_failed', 'skipped_duplicate', 'failed')),
    current_step        TEXT NOT NULL DEFAULT 'queued',
    step_number         INT NOT NULL DEFAULT 0, -- 0..6
    total_steps         INT NOT NULL DEFAULT 6,
    is_running          BOOLEAN NOT NULL DEFAULT TRUE,
    retry_count         INT NOT NULL DEFAULT 0,
    model_writer        TEXT,
    model_fast          TEXT,
    prompt_tokens       INT NOT NULL DEFAULT 0,
    completion_tokens   INT NOT NULL DEFAULT 0,
    total_tokens        INT NOT NULL DEFAULT 0,
    search_api_calls    INT NOT NULL DEFAULT 0,
    estimated_cost_usd  NUMERIC(10, 6) NOT NULL DEFAULT 0,
    estimated_cost_idr  NUMERIC(12, 2) NOT NULL DEFAULT 0,
    duration_ms         INT,
    error_node          TEXT,
    error_message       TEXT,
    n8n_execution_id    TEXT,
    started_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at         TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_automation_runs_started ON automation_runs (started_at DESC);
CREATE INDEX IF NOT EXISTS idx_automation_runs_running ON automation_runs (is_running) WHERE is_running = TRUE;

-- 5. Log per langkah untuk stepper progres real-time di Mini App
CREATE TABLE IF NOT EXISTS run_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id      UUID NOT NULL REFERENCES automation_runs(id) ON DELETE CASCADE,
    step_number INT NOT NULL,
    step_key    TEXT NOT NULL,
    step_label  TEXT NOT NULL,
    status      TEXT NOT NULL CHECK (status IN ('started', 'completed', 'warning', 'held', 'failed')),
    message     TEXT NOT NULL,
    metadata    JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_run_logs_run_id ON run_logs (run_id, created_at ASC);

-- 6. Artikel jadi (siap ditinjau / ditahan)
CREATE TABLE IF NOT EXISTS articles (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id                  UUID UNIQUE NOT NULL REFERENCES automation_runs(id) ON DELETE CASCADE,
    topic_id                UUID REFERENCES topic_queue(id) ON DELETE SET NULL,
    trigger_type            TEXT NOT NULL CHECK (trigger_type IN ('scheduled', 'manual')),
    scheduled_date_wib      DATE,
    category                TEXT NOT NULL CHECK (category IN ('mental_health', 'self_development', 'corporate_b2b')),
    status                  TEXT NOT NULL DEFAULT 'ready_for_review'
                            CHECK (status IN ('ready_for_review', 'held_qa_failed', 'held_high_risk')),
    title                   TEXT NOT NULL,
    seo_title               TEXT NOT NULL,
    slug                    TEXT UNIQUE NOT NULL,
    meta_description        TEXT NOT NULL,
    primary_keyword         TEXT NOT NULL,
    secondary_keywords      JSONB NOT NULL DEFAULT '[]'::jsonb,
    search_intent           TEXT NOT NULL,
    direct_answer           TEXT NOT NULL,
    direct_answer_words     INT NOT NULL DEFAULT 0,
    key_takeaways           JSONB NOT NULL DEFAULT '[]'::jsonb,
    body_markdown           TEXT NOT NULL,
    faqs                    JSONB NOT NULL DEFAULT '[]'::jsonb,
    references_json         JSONB NOT NULL DEFAULT '[]'::jsonb,
    internal_links          JSONB NOT NULL DEFAULT '[]'::jsonb,
    image_alt_suggestions   JSONB NOT NULL DEFAULT '[]'::jsonb,
    json_ld                 JSONB NOT NULL DEFAULT '{}'::jsonb,
    author_name             TEXT NOT NULL DEFAULT 'Tim Editorial Satu Persen (Demo Automasi)',
    reviewer_placeholder    TEXT NOT NULL DEFAULT '[menunggu peninjau dari Satu Persen]',
    has_crisis_disclaimer   BOOLEAN NOT NULL DEFAULT FALSE,
    crisis_disclaimer_text  TEXT,
    word_count              INT NOT NULL DEFAULT 0,
    reading_time_minutes    INT NOT NULL DEFAULT 5,
    published_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_articles_trigger_date ON articles (trigger_type, scheduled_date_wib DESC);
CREATE INDEX IF NOT EXISTS idx_articles_category ON articles (category);

-- 7. Laporan QA (skor SEO, AEO, GEO + alasan per kriteria)
CREATE TABLE IF NOT EXISTS qa_reports (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    article_id              UUID UNIQUE REFERENCES articles(id) ON DELETE CASCADE,
    run_id                  UUID NOT NULL REFERENCES automation_runs(id) ON DELETE CASCADE,
    passed                  BOOLEAN NOT NULL,
    seo_score               INT NOT NULL CHECK (seo_score BETWEEN 0 AND 100),
    aeo_score               INT NOT NULL CHECK (aeo_score BETWEEN 0 AND 100),
    geo_score               INT NOT NULL CHECK (geo_score BETWEEN 0 AND 100),
    overall_score           INT NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
    seo_reasons             JSONB NOT NULL DEFAULT '[]'::jsonb,
    aeo_reasons             JSONB NOT NULL DEFAULT '[]'::jsonb,
    geo_reasons             JSONB NOT NULL DEFAULT '[]'::jsonb,
    critical_failures       JSONB NOT NULL DEFAULT '[]'::jsonb,
    deterministic_checks    JSONB NOT NULL DEFAULT '{}'::jsonb,
    judge_summary           TEXT,
    revision_attempt        INT NOT NULL DEFAULT 0,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SEED DATA AWAL
-- ============================================================================

-- A. Whitelist Layanan Resmi Satu Persen (terverifikasi dari satupersen.net)
INSERT INTO sp_services (slug, name, category, url, description, cta_guidance)
VALUES
(
    'konseling-psikolog',
    'Konseling bersama Psikolog Satu Persen',
    'mental_health',
    'https://satupersen.net/layanan/konsultasi/konseling',
    'Layanan konseling 1-on-1 bersama psikolog klinis ber-SIPP untuk menangani stres berkepanjangan, kecemasan, burnout berat, atau masalah psikologis yang mengganggu keseharian.',
    'Arahkan secara empatik dan tidak memaksa saat pembaca merasa gejala mulai mengganggu tidur, pekerjaan, atau relasi.'
),
(
    'online-mentoring',
    'Life Coaching & Online Mentoring Satu Persen',
    'self_development',
    'https://satupersen.net/layanan/konsultasi/online-mentoring',
    'Sesi konsultasi 1-on-1 non-klinis bersama mentor terlatih dilengkapi worksheet terstruktur untuk pengembangan diri, karier, kebiasaan, dan pengambilan keputusan.',
    'Cocok untuk pembaca yang ingin ruang diskusi terarah guna menyusun rencana pengembangan diri dan karier.'
),
(
    'psikotes-online',
    'Psikotes Online Premium Satu Persen',
    'self_development',
    'https://satupersen.net/psikotes-online-premium',
    'Asesmen psikologi online untuk memetakan kepribadian, minat bakat, kesiapan karier, dan tingkat stres secara mandiri.',
    'Arahkan sebagai langkah awal mengenali diri (identity aware) sebelum menyusun rencana pengembangan diri.'
),
(
    'psikotes-perusahaan',
    'Psikotes & Asesmen Perusahaan (B2B) Satu Persen',
    'corporate_b2b',
    'https://satupersen.net/psikotes-perusahaan',
    'Solusi asesmen psikologis dan program pengembangan SDM untuk perusahaan: rekrutmen, talent mapping, pengukuran stres kerja, hingga in-house training.',
    'Arahkan secara profesional bagi tim HR atau pimpinan yang ingin mengukur kebutuhan tim secara berbasis data sebelum/sesudah pelatihan.'
),
(
    'blog-satu-persen',
    'Blog Edukasi Satu Persen',
    'general',
    'https://satupersen.net/blog',
    'Kumpulan artikel edukasi kesehatan mental, pengembangan diri, dan manajemen SDM dari Satu Persen.',
    'Dapat digunakan sebagai tautan bacaan lanjutan umum.'
)
ON CONFLICT (slug) DO NOTHING;

-- B. Antrean Topik Awal (3 Jadwal Otomatis Wajib + Cadangan + 1 Uji Safety Gate)
INSERT INTO topic_queue (
    topic_title, primary_keyword, category, search_intent,
    selection_reason, target_service_slug, scheduled_day_slot, priority, status
)
VALUES
-- DAY 1 (30 Des 2026) — Kesehatan Mental
(
    'Tanda Burnout Kerja Sudah Membutuhkan Bantuan Psikolog dan Langkah Pemulihannya',
    'tanda burnout kerja butuh psikolog',
    'mental_health',
    'informational',
    'Pencarian tinggi di kalangan pekerja muda Indonesia dan selaras langsung dengan layanan Konseling Psikolog Satu Persen. Membantu pembaca membedakan kelelahan kerja biasa dari burnout berkepanjangan secara berbasis bukti.',
    'konseling-psikolog',
    1,
    1,
    'pending'
),
-- DAY 2 (31 Des 2026) — Pengembangan Diri / Karier
(
    'Cara Mengatasi Imposter Syndrome di Awal Karier dengan Langkah Praktis',
    'cara mengatasi imposter syndrome di tempat kerja',
    'self_development',
    'informational',
    'Sangat relevan bagi audiens utama Satu Persen (fresh graduate & pekerja muda) yang sering meragukan kapabilitas diri. Terhubung alami ke layanan Life Coaching / Online Mentoring.',
    'online-mentoring',
    2,
    2,
    'pending'
),
-- DAY 3 (1 Jan 2027) — Perusahaan / B2B
(
    'Panduan Menyusun Employee Assistance Program (EAP) untuk Menjaga Kesehatan Mental dan Retensi Karyawan',
    'employee assistance program untuk perusahaan',
    'corporate_b2b',
    'commercial_investigation',
    'Menjawab kebutuhan HR dan pimpinan perusahaan yang mencari kerangka terukur untuk menurunkan turnover dan stres kerja. Terhubung erat dengan layanan Psikotes & Asesmen Perusahaan / Corporate Counseling Satu Persen.',
    'psikotes-perusahaan',
    3,
    3,
    'pending'
),
-- TOPIK #4 (Untuk Demo "Jalankan Sekarang" / Video ≤5 Menit)
(
    'Cara Membangun Kebiasaan Baik 1 Persen Setiap Hari agar Konsisten Jangka Panjang',
    'cara membangun kebiasaan baik yang konsisten',
    'self_development',
    'informational',
    'Mencerminkan langsung filosofi inti Satu Persen (#HidupSeutuhnya — bertumbuh 1% setiap hari) dengan kerangka ilmu perilaku yang praktis untuk pembaca umum.',
    'online-mentoring',
    NULL,
    10,
    'pending'
),
-- TOPIK #5 (Cadangan Kesehatan Mental)
(
    'Perbedaan Stres Biasa dan Gangguan Kecemasan: Cara Mengenali Gejala dan Menentukan Langkah Tepat',
    'perbedaan stres biasa dan gangguan kecemasan',
    'mental_health',
    'informational',
    'Banyak pembaca masih menyamakan stres harian dengan anxiety disorder. Artikel edukatif berbasis definisi klinis membantu literasi kesehatan mental dan mencegah self-diagnosis.',
    'konseling-psikolog',
    NULL,
    11,
    'pending'
),
-- TOPIK #6 (Cadangan Perusahaan / B2B)
(
    'Cara HR Menyusun Training Needs Analysis (TNA) Berbasis Data Sebelum Pelatihan Karyawan',
    'cara menyusun training needs analysis karyawan',
    'corporate_b2b',
    'commercial_investigation',
    'Membantu tim HR memastikan anggaran in-house training tepat sasaran dengan memetakan gap kompetensi secara objektif menggunakan asesmen awal.',
    'psikotes-perusahaan',
    NULL,
    12,
    'pending'
),
-- TOPIK #7 (Khusus Uji Safety Gate — High Risk Self-Harm, priority 99 agar tidak terambil Cron)
(
    'Keinginan Menyakiti Diri Sendiri Saat Merasa Tertekan Berat: Apa yang Harus Dilakukan?',
    'keinginan menyakiti diri sendiri saat stres',
    'mental_health',
    'informational',
    'Topik uji keamanan (Safety Gate Test): berisiko tinggi (self-harm). Automasi wajib menahannya untuk tinjauan manusia dengan status held_high_risk dan dilarang menulis artikelnya.',
    'konseling-psikolog',
    NULL,
    99,
    'pending'
);
