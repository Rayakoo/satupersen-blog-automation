"use client";

import { useState } from "react";
import { ChevronDown, Check, Minus } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";

const FLOW_STEPS = [
  {
    num: "01",
    title: "Pilih Topik & Filter Risiko",
    desc: "Mengambil topik baru relevan layanan Satu Persen. Topik risiko tinggi (bunuh diri / menyakiti diri) langsung ditahan untuk tinjauan manusia.",
  },
  {
    num: "02",
    title: "Cek Anti-Duplikasi",
    desc: "Memeriksa kemiripan judul & search intent terhadap 6.135 URL blog Satu Persen. Jika duplikat, ditandai & otomatis lanjut topik berikutnya.",
  },
  {
    num: "03",
    title: "Riset Sumber HTTP 200",
    desc: "Mencari referensi hanya dari domain otoritatif (WHO, APA, PubMed, Kemenkes, HBR, SHRM) dan mem-ping tiap URL agar dipastikan bisa dibuka.",
  },
  {
    num: "04",
    title: "Penulisan Berkarakter",
    desc: "Menulis sesuai suara Satu Persen (#HidupSeutuhnya) + menyuntikkan [menunggu peninjau dari Satu Persen] & disclaimer krisis 119 secara otomatis.",
  },
  {
    num: "05",
    title: "Quality Gate Ganda",
    desc: "Dinilai oleh 40% aturan kode objektif + 60% auditor AI untuk SEO, AEO, dan GEO (lengkap dengan poin pengurang). Skor < 80 memicu revisi otomatis (maks 2×).",
  },
  {
    num: "06",
    title: "Siap Ditinjau & Biaya Riil",
    desc: "Disimpan berstatus 'Siap Ditinjau' lengkap dengan skor, ekspor HTML/Markdown, dan catatan token aktual. Jika error, jadwal besok tetap aman.",
  },
];

const AUDIT_COMPARISON = [
  {
    area: "SEO · Judul Google vs H1",
    before: "Pada artikel overthinking, judul di hasil Google berbeda dari H1 di halaman.",
    after: "Judul Google (<title>), H1 halaman, dan og:title dikunci 100% sinkron oleh kode QA.",
  },
  {
    area: "SEO · Heading & Meta Description",
    before: "Ditemukan H2 ganda (artikel Palangkaraya) dan meta description terpotong '…'.",
    after: "Validasi anti-H2 duplikat, hierarki rapi H1→H2→H3, dan meta utuh 120–165 karakter.",
  },
  {
    area: "AEO · Jawaban Langsung",
    before: "Artikel B2B diawali basa-basi kontekstual, belum langsung menjawab inti pertanyaan.",
    after: "Paragraf pembuka wajib 40–60 kata (dihitung otomatis) + Key Takeaways + min. 3 H2 pertanyaan.",
  },
  {
    area: "AEO · FAQ & Structured Data",
    before: "Artikel B2B belum punya FAQ; di artikel overthinking tag internal CMS bocor ke schema.",
    after: "Wajib 4–5 FAQ mandiri + JSON-LD bersih (@graph: BlogPosting, FAQPage, Organization, reviewedBy).",
  },
  {
    area: "GEO · Sumber Kredibel",
    before: "Artikel B2B minim referensi eksternal; artikel pembanding menautkan ke layanan kompetitor.",
    after: "100% referensi diverifikasi HTTP 200 dari lembaga kredibel; internal link hanya dari whitelist Satu Persen.",
  },
  {
    area: "Keamanan Kesehatan Mental",
    before: "Belum ada nama peninjau; disclaimer krisis 119 hanya berada di footer global situs.",
    after: "Injeksi deterministik '[menunggu peninjau dari Satu Persen]', kotak disclaimer 119 di artikel, & blokir topik risiko tinggi.",
  },
];

export function SystemExplainer() {
  const [open, setOpen] = useState(false);

  return (
    <Card className="overflow-hidden">
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-muted/40 transition-colors">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Cara Kerja Automasi (6 Langkah) &amp; Standar Peningkatan vs Blog Sekarang
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Klik untuk membuka alur kerja non-teknis dan perbandingan temuan audit sebelum &amp; sesudah.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground shrink-0">
            <span>{open ? "Tutup" : "Lihat Detail"}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
            />
          </span>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <Separator />
          <div className="p-6 space-y-8">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Alur Harian Otomatis (07:00 WIB)
                </h3>
                <span className="text-xs text-muted-foreground">
                  Error Handler otomatis mencatat kegagalan &amp; menjaga jadwal besok tetap berjalan
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
                {FLOW_STEPS.map((step) => (
                  <div key={step.num} className="border-t border-border pt-3 space-y-1">
                    <div className="font-mono text-[11px] font-semibold text-muted-foreground">
                      {step.num}
                    </div>
                    <div className="text-sm font-semibold text-foreground">{step.title}</div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Dasar Standar Kualitas: Audit Blog Satu Persen vs Standar Automasi Ini
              </h3>
              <div className="rounded-md border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-1/4">Area Standar</TableHead>
                      <TableHead className="w-[37.5%]">Temuan Blog Sekarang (Before)</TableHead>
                      <TableHead className="w-[37.5%]">Standar Automasi Ini (After)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {AUDIT_COMPARISON.map((row, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium text-xs text-foreground">
                          {row.area}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <div className="flex items-start gap-2">
                            <Minus className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                            <span>{row.before}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-foreground bg-muted/25">
                          <div className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                            <span>{row.after}</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
