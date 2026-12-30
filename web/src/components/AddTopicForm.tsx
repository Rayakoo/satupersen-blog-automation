"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, CheckCircle2, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

interface ServiceOption {
  slug: string;
  name: string;
  category: string;
}

export function AddTopicForm({ services }: { services: ServiceOption[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [topicTitle, setTopicTitle] = useState("");
  const [primaryKeyword, setPrimaryKeyword] = useState("");
  const [category, setCategory] = useState("mental_health");
  const [searchIntent, setSearchIntent] = useState("informational");
  const [targetServiceSlug, setTargetServiceSlug] = useState(services[0]?.slug || "");
  const [selectionReason, setSelectionReason] = useState("");
  const [passcode, setPasscode] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicTitle,
          primaryKeyword,
          category,
          searchIntent,
          targetServiceSlug: targetServiceSlug || null,
          selectionReason,
          passcode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menambah topik.");
        return;
      }
      setSuccess(true);
      setTopicTitle("");
      setPrimaryKeyword("");
      setSelectionReason("");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader className="py-4 flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-sm sm:text-base">Tambah Topik ke Antrean</CardTitle>
          <CardDescription className="text-xs mt-0.5">
            Tambahkan ide topik baru beserta keyword target dan alasan relevansinya terhadap layanan Satu Persen.
          </CardDescription>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen((v) => !v)}>
          <Plus className="w-3.5 h-3.5" />
          <span>{open ? "Tutup" : "Tambah Topik"}</span>
        </Button>
      </CardHeader>

      {open && (
        <>
          <Separator />
          <CardContent className="pt-5">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <Label>Judul / Ide Topik</Label>
                <Input
                  required
                  value={topicTitle}
                  onChange={(e) => setTopicTitle(e.target.value)}
                  placeholder="Contoh: Cara Mengelola Kecemasan Sebelum Presentasi Kerja"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Primary Keyword</Label>
                <Input
                  required
                  value={primaryKeyword}
                  onChange={(e) => setPrimaryKeyword(e.target.value)}
                  placeholder="Contoh: cara mengatasi cemas presentasi"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Kategori</Label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm"
                >
                  <option value="mental_health">Kesehatan Mental</option>
                  <option value="self_development">Pengembangan Diri &amp; Karier</option>
                  <option value="corporate_b2b">Perusahaan &amp; B2B Training</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Search Intent</Label>
                <select
                  value={searchIntent}
                  onChange={(e) => setSearchIntent(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm"
                >
                  <option value="informational">Informational</option>
                  <option value="commercial_investigation">Commercial Investigation</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Layanan Satu Persen Terkait</Label>
                <select
                  value={targetServiceSlug}
                  onChange={(e) => setTargetServiceSlug(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm"
                >
                  {services.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <Label>Alasan Topik Dipilih</Label>
                <Textarea
                  required
                  rows={2}
                  value={selectionReason}
                  onChange={(e) => setSelectionReason(e.target.value)}
                  placeholder="Jelaskan relevansi topik ini dengan audiens & layanan Satu Persen..."
                />
              </div>

              <div className="space-y-1.5">
                <Label>Password Demo</Label>
                <Input
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Passcode demo"
                />
              </div>

              <div className="flex items-end">
                <Button type="submit" variant="dark" disabled={loading}>
                  {loading ? "Menyimpan..." : "Simpan ke Antrean"}
                </Button>
              </div>

              {error && (
                <div className="md:col-span-2">
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                </div>
              )}
              {success && (
                <div className="md:col-span-2">
                  <Alert variant="success">
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertDescription>Topik berhasil ditambahkan ke antrean.</AlertDescription>
                  </Alert>
                </div>
              )}
            </form>
          </CardContent>
        </>
      )}
    </Card>
  );
}
