"use client";

import * as React from "react";
import { Pie, PieChart as RechartsPieChart, ResponsiveContainer, Tooltip } from "recharts";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

import { formatRupiah, RentangTanggal } from "@/lib/finance";
import { FilterTipe, useBudgetinStore } from "@/lib/budgetin-store";

function warnaKategori(index: number) {
  const palette = [
    "var(--chart-1)",
    "var(--chart-2)",
    "var(--chart-3)",
    "var(--chart-4)",
    "var(--chart-5)",
  ];
  return palette[index % palette.length];
}

function toChartDataByKategori(
  transaksi: Array<{ kategoriId: string; nominal: number }>,
  kategoriMap: Map<string, { nama: string }>,
) {
  const byKat = new Map<string, number>();
  for (const t of transaksi) byKat.set(t.kategoriId, (byKat.get(t.kategoriId) ?? 0) + t.nominal);

  return Array.from(byKat.entries())
    .map(([kategoriId, value], index) => {
      const kat = kategoriMap.get(kategoriId);
      return {
        nama: kat?.nama ?? "(Kategori dihapus)",
        value,
        fill: warnaKategori(index),
      };
    })
    .sort((a, b) => b.value - a.value);
}

function PieSection({
  data,
  emptyText,
}: {
  data: Array<{ nama: string; value: number; fill: string }>;
  emptyText: string;
}) {
  if (!data.length) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">{emptyText}</div>
    );
  }

  return (
    <div className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RechartsPieChart>
          <Tooltip
            formatter={(value: any) => (typeof value === "number" ? formatRupiah(value) : value)}
            labelFormatter={(label) => `Kategori: ${label}`}
          />
          <Pie
            data={data}
            dataKey="value"
            nameKey="nama"
            innerRadius={55}
            outerRadius={95}
            paddingAngle={2}
            stroke="var(--background)"
            strokeWidth={2}
          />
        </RechartsPieChart>
      </ResponsiveContainer>
      <div className="mt-3 grid gap-1 text-xs text-muted-foreground">
        {data.slice(0, 5).map((d) => (
          <div key={d.nama} className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: d.fill }} />
              <span className="truncate">{d.nama}</span>
            </div>
            <span className="shrink-0">{formatRupiah(d.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LaporanView() {
  const { kategoriById, transaksiDalamRentang, today } = useBudgetinStore();

  const [filterTipe, setFilterTipe] = React.useState<FilterTipe>("semua");
  const [rentang, setRentang] = React.useState<RentangTanggal>(() => ({ dari: "", sampai: today }));

  const transaksi = React.useMemo(
    () => transaksiDalamRentang(filterTipe, rentang),
    [filterTipe, rentang, transaksiDalamRentang],
  );

  const transaksiPemasukan = transaksi.filter((t) => t.tipe === "pemasukan");
  const transaksiPengeluaran = transaksi.filter((t) => t.tipe === "pengeluaran");

  const chartPemasukan = React.useMemo(
    () => toChartDataByKategori(transaksiPemasukan, kategoriById),
    [kategoriById, transaksiPemasukan],
  );
  const chartPengeluaran = React.useMemo(
    () => toChartDataByKategori(transaksiPengeluaran, kategoriById),
    [kategoriById, transaksiPengeluaran],
  );

  const totalPemasukan = transaksiPemasukan.reduce((a, t) => a + t.nominal, 0);
  const totalPengeluaran = transaksiPengeluaran.reduce((a, t) => a + t.nominal, 0);
  const saldo = totalPemasukan - totalPengeluaran;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Laporan</CardTitle>
          <CardDescription>Grafik & ringkasan berdasarkan filter.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="grid gap-2">
                <Label>Tipe</Label>
                <Select value={filterTipe} onValueChange={(v) => setFilterTipe(v as FilterTipe)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="semua">Semua</SelectItem>
                    <SelectItem value="pemasukan">Pemasukan</SelectItem>
                    <SelectItem value="pengeluaran">Pengeluaran</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="dari">Dari</Label>
                <Input
                  id="dari"
                  type="date"
                  value={rentang.dari ?? ""}
                  onChange={(e) => setRentang((p) => ({ ...p, dari: e.target.value }))}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="sampai">Sampai</Label>
                <Input
                  id="sampai"
                  type="date"
                  value={rentang.sampai ?? today}
                  onChange={(e) => setRentang((p) => ({ ...p, sampai: e.target.value }))}
                />
              </div>
            </div>

            <Separator />

            <div className="grid gap-3">
              <div className="rounded-xl border bg-muted/30 px-4 py-3">
                <div className="text-xs text-muted-foreground">Saldo</div>
                <div className="mt-1 text-lg font-semibold tracking-tight">{formatRupiah(saldo)}</div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border px-4 py-3">
                  <div className="text-xs text-muted-foreground">Total Pemasukan</div>
                  <div className="mt-1 font-medium">{formatRupiah(totalPemasukan)}</div>
                </div>
                <div className="rounded-xl border px-4 py-3">
                  <div className="text-xs text-muted-foreground">Total Pengeluaran</div>
                  <div className="mt-1 font-medium">{formatRupiah(totalPengeluaran)}</div>
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Distribusi Pemasukan</CardTitle>
                  <CardDescription>Per kategori</CardDescription>
                </CardHeader>
                <CardContent className="h-70">
                  <PieSection emptyText="Belum ada data pemasukan." data={chartPemasukan} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Distribusi Pengeluaran</CardTitle>
                  <CardDescription>Per kategori</CardDescription>
                </CardHeader>
                <CardContent className="h-70">
                  <PieSection emptyText="Belum ada data pengeluaran." data={chartPengeluaran} />
                </CardContent>
              </Card>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
