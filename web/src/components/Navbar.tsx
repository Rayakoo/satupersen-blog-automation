"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/queue", label: "Antrean Topik" },
  { href: "/runs", label: "Riwayat & Biaya" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 bg-card/95 backdrop-blur border-b border-border">
      <div className="bg-muted/70 border-b border-border px-4 py-1.5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <Badge variant="default" className="font-mono text-[10px] tracking-wider px-1.5 py-0">
              DEMO
            </Badge>
            <span>
              Lingkungan pratinjau tertutup (<code className="font-mono">noindex</code>) &mdash; artikel berstatus <strong className="text-foreground font-medium">Siap Ditinjau</strong>, tidak diterbitkan ke satupersen.net.
            </span>
          </div>
          <span className="font-mono hidden sm:inline">Cron 07:00 WIB</span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group">
          <img
            src="/satupersen-logo.svg"
            alt="Logo Satu Persen"
            className="h-7 w-auto object-contain"
          />
          <div className="h-5 w-px bg-border hidden sm:block" />
          <div className="leading-tight hidden sm:block">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-foreground text-xs tracking-tight">
                Blog Automation
              </span>
              <Badge variant="default" className="font-mono text-[9px] px-1.5 py-0">
                DEMO
              </Badge>
            </div>
            <p className="text-[10px] text-muted-foreground">
              SEO &middot; AEO &middot; GEO
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/" || pathname.startsWith("/articles")
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors",
                  active
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
