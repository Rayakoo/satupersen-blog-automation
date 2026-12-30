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
        <Link href="/" className="flex items-center gap-3 group">
          <span className="w-8 h-8 rounded-md bg-foreground text-background font-mono text-xs font-bold flex items-center justify-center tracking-tighter">
            1%
          </span>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground text-sm tracking-tight">
                Satu Persen Editorial
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground hidden sm:block">
              Blog Automation &middot; SEO / AEO / GEO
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
