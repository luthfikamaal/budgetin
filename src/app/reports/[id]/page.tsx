import Link from "next/link";
import { ArrowLeft, AlertCircle, RefreshCw } from "lucide-react";
import ReportClientView, { ReportData } from "./report-client-view";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Detail Laporan - Budgetin",
  description: "Rincian detail pendapatan, pengeluaran, kategori, dan riwayat transaksi laporan keuangan.",
};

type Params = Promise<{ id: string }>;


const fetchReport = async (id: string): Promise<ReportData> => {
  const apiUrl = process.env.BUDGETIN_API_URL;
  if (!apiUrl) {
    throw new Error("BUDGETIN_API_URL is not defined in environment variables");
  }

  const response = await fetch(`${apiUrl}/reports/${id}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Gagal mengambil data: Server mengembalikan status ${response.status} ${response.statusText}`);
  }

  const json = await response.json();
  if (json.status !== "success" || !json.data) {
    throw new Error(json.message || "Format data laporan dari API tidak valid");
  }

  return json.data;
};

export default async function Page({ params }: { params: Params }) {
  let id = "";
  try {
    const resolvedParams = await params;
    id = resolvedParams.id;
    const report = await fetchReport(id);

    return (
      <main className="w-full max-w-6xl mx-auto px-2 sm:px-6 py-4 md:py-8">
        <ReportClientView report={report} />
      </main>
    );
  } catch (error: any) {
    const apiUrl = process.env.BUDGETIN_API_URL || "";
    return (
      <main className="w-full max-w-xl mx-auto p-4">
        <div className="mb-6">
          <Link href="/" className="text-sm hover:underline">
            &larr; Ke Beranda
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Gagal Memuat Laporan</CardTitle>
            <CardDescription>
              Terjadi kesalahan saat mengambil data laporan dari server.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm space-y-2">
              <p className="font-medium text-destructive">Pesan Error:</p>
              <p className="font-mono bg-muted p-3 rounded text-xs break-all">
                {error.message || "Unknown error"}
              </p>
              {apiUrl && (
                <p className="text-xs text-muted-foreground">
                  Target: {apiUrl}/reports/{id}
                </p>
              )}
            </div>
            
            <div className="flex gap-2">
              <Link href="/">
                <Button variant="outline">Ke Beranda</Button>
              </Link>
              <Link href={`/reports/${id}`}>
                <Button>Coba Lagi</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }
}
