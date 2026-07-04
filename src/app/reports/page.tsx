import type { Metadata } from "next";
import ReportsSearchClient from "./reports-search-client";

export const metadata: Metadata = {
  title: "Cari Laporan - Budgetin",
  description: "Cari dan lihat rincian laporan keuangan Anda menggunakan ID Laporan.",
};

export default function ReportsSearchPage() {
  return (
    <div className="bg-zinc-50 px-4 dark:bg-black min-h-[80vh] flex items-center justify-center py-4 md:py-8">
      <ReportsSearchClient />
    </div>
  );
}
