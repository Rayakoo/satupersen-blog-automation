import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Newsreader, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const fontSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const fontSerif = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DEMO — Satu Persen Editorial Automation",
  description:
    "Mini app demo automasi artikel blog harian Satu Persen (SEO, AEO, GEO). Lingkungan tertutup noindex, tidak menerbitkan ke satupersen.net.",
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
    <html
      lang="id"
      className={`${fontSans.variable} ${fontSerif.variable} ${fontMono.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10">
          {children}
        </main>
        <footer className="border-t border-border bg-card mt-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center px-2 py-0.5 rounded bg-primary text-primary-foreground font-mono text-[10px] font-bold tracking-wider">
                DEMO
              </span>
              <span>
                Prototipe Tugas Intern Blog Automation Satu Persen — berhenti di mini app, tidak diterbitkan ke satupersen.net.
              </span>
            </div>
            <span className="font-mono text-[11px] text-muted-foreground">
              X-Robots-Tag: noindex, nofollow
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
