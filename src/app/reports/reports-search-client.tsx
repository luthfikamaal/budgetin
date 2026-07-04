"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function ReportsSearchClient() {
  const router = useRouter();
  const [reportId, setReportId] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = reportId.trim();
    if (!id) {
      toast.error("Silakan masukkan ID Laporan terlebih dahulu");
      return;
    }

    setIsSubmitting(true);
    router.push(`/reports/${id}`);
  };

  return (
    <div className="w-full max-w-md mx-auto p-4">
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Cari Laporan Keuangan</CardTitle>
            <CardDescription>
              Masukkan ID Laporan untuk melihat rincian laporan secara detail.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="reportId" className="text-sm font-medium block">
                Report ID
              </label>
              <Input
                id="reportId"
                placeholder="Contoh: cmr5ybsv30001j0vjjpbhbiok"
                value={reportId}
                onChange={(e) => setReportId(e.target.value)}
                disabled={isSubmitting}
                autoFocus
                required
              />
            </div>

            <p className="text-xs text-muted-foreground">
              💡 Tips: ID Laporan di-generate secara otomatis oleh bot <a href="https://t.me/emelkabudgetinbot" className="underline text-primary" target="_blank">t.me/emelkabudgetinbot</a> setelah Anda berhasil membuat laporan keuangan.
            </p>
          </CardContent>

          <CardFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Membuka Laporan..." : "Lihat Laporan"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div >
  );
}
