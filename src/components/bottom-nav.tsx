"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Tag, BarChart, Plus, CoinsIcon } from "lucide-react";
import { openCreateTransactionModal } from "@/lib/fab-event";

const MENU = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/transaction", label: "Transaksi", icon: CoinsIcon },
  { href: "/category", label: "Kategori", icon: Tag },
  { href: "/report", label: "Laporan", icon: BarChart },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-2 left-2 right-2 z-50">
      <div className="relative mx-auto flex h-16 w-full max-w-lg items-center justify-between rounded-2xl border bg-background/90 px-2 shadow-lg backdrop-blur-md dark:border-zinc-800">
        {MENU.map(({ href, label, icon: Icon }, idx) => {
          const isActive = pathname === href;

          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              className={
                "flex flex-1 flex-col items-center justify-center gap-0.5 transition-colors " +
                (isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground") +
                (idx === 1 ? " mr-7" : "") +
                (idx === 2 ? " ml-7" : "")
              }
            >
              <span className={"flex items-center justify-center rounded-2xl p-2 "}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className={"text-[10px] font-medium leading-none " + (isActive ? "text-foreground" : "text-muted-foreground")}>{label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => openCreateTransactionModal({ source: "bottom-nav" })}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border bg-primary text-primary-foreground shadow-lg ring-1 ring-foreground/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label="Tambah transaksi"
        >
          <span className="flex h-12 w-12 items-center justify-center">
            <Plus className="h-6 w-6" strokeWidth={2.5} />
          </span>
        </button>
      </div>
    </nav>
  );
}