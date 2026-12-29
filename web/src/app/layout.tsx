import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "DEMO — Automasi Blog Satu Persen (SEO, AEO & GEO)",
  description:
    "Mini app demo automasi blog harian Satu Persen. Tidak menerbitkan apa pun ke satupersen.net dan dilindungi noindex.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col antialiased">
        <Navbar />
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white mt-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded font-bold bg-amber-100 text-amber-900 border border-amber-300">
                DEMO
              </span>
              <span>
                Prototipe Tugas Intern Blog Automation Satu Persen — hasil berhenti di mini app, tidak diterbitkan ke satupersen.net.
              </span>
            </div>
            <span className="font-mono text-slate-400">X-Robots-Tag: noindex, nofollow</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
