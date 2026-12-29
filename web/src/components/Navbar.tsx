"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles, LayoutDashboard, ListOrdered, History } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Overview & Artikel", icon: LayoutDashboard },
  { href: "/queue", label: "Antrean Topik", icon: ListOrdered },
  { href: "/runs", label: "Riwayat & Biaya", icon: History },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-center text-xs text-amber-900">
        <span className="font-bold mr-1.5 px-1.5 py-0.5 rounded bg-amber-200/80">DEMO</span>
        Lingkungan demo tertutup (<code>noindex, nofollow</code>) — semua artikel berstatus <strong>&ldquo;siap ditinjau&rdquo;</strong> dan tidak dipublikasikan ke website Satu Persen.
      </div>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-sp-500 text-white flex items-center justify-center shadow-sm group-hover:bg-sp-600 transition">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-sm sm:text-base">
                Satu Persen Blog Studio
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                Demo
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">
              Automasi Artikel Harian SEO &middot; AEO &middot; GEO
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/" || pathname.startsWith("/articles")
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition ${
                  active
                    ? "bg-sp-50 text-sp-700 border border-sp-100"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
