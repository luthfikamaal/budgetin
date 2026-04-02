"use client";

import * as React from "react";
import { saveAs } from "file-saver";
import { Trash2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";

import { formatRupiah, RentangTanggal, TipeTransaksi, toISODateOnly } from "@/lib/finance";
import { FilterTipe, useBudgetinStore } from "@/lib/budgetin-store";

function ChipTipe({ tipe }: { tipe: TipeTransaksi }) {
  return (
    <span
      className={
        tipe === "pemasukan"
          ? "inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
          : "inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-800 dark:bg-rose-950 dark:text-rose-200"
      }
    >
      {tipe === "pemasukan" ? "Pemasukan" : "Pengeluaran"}
    </span>
  );
}

function MobileTransaksiRow({
  tanggalISO,
  tipe,
  nominal,
  onClick,
}: {
  tanggalISO: string;
  tipe: TipeTransaksi;
  nominal: number;
  onClick: () => void;
}) {
  return (
    <div
      className="grid cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 rounded-xl border bg-card px-3 py-3"
      onClick={onClick}
    >
      <div className="text-xs font-medium text-muted-foreground">{tanggalISO}</div>
      <div className="min-w-0">
        <ChipTipe tipe={tipe} />
      </div>
      <div
        className={
          "whitespace-nowrap text-right text-sm font-semibold " +
          (tipe === "pemasukan" ? "text-emerald-600" : "text-rose-600")
        }
      >
        {tipe === "pemasukan" ? "+" : "-"}
        {formatRupiah(nominal)}
      </div>
    </div>
  );
}

export default function TransaksiView() {
  const { kategoriById, transaksiDalamRentang, hapusTransaksi, today, setSemuaData } = useBudgetinStore();
  const importFileRef = React.useRef<HTMLInputElement>(null);

  const [filterTipe, setFilterTipe] = React.useState<FilterTipe>("semua");
  const [rentang, setRentang] = React.useState<RentangTanggal>(() => ({ dari: "", sampai: today }));
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [detailOpen, setDetailOpen] = React.useState(false);
  const [selectedTrx, setSelectedTrx] = React.useState<(typeof transaksi)[0] | null>(null);

  const transaksi = React.useMemo(
    () => transaksiDalamRentang(filterTipe, rentang),
    [filterTipe, rentang, transaksiDalamRentang]
  );

  const handleRowClick = (trx: (typeof transaksi)[0]) => {
    setSelectedTrx(trx);
    setDetailOpen(true);
  };

  const selectedKategori = selectedTrx ? kategoriById.get(selectedTrx.kategoriId) : null;

  const handleExport = () => {
    const dataToExport = {
      transaksi: transaksiDalamRentang("semua", { dari: undefined, sampai: undefined }),
      kategori: Array.from(kategoriById.values()),
    };
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: "application/json" });
    saveAs(blob, `budgetin-export-${toISODateOnly(new Date())}.json`);
    toast.success("Data diekspor");
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result;
        if (typeof text !== "string") {
          toast.error("Gagal membaca file");
          return;
        }
        const data = JSON.parse(text);
        // Simple validation
        if (data && Array.isArray(data.transaksi) && Array.isArray(data.kategori)) {
          setSemuaData(data);
          toast.success("Data berhasil diimpor");
        } else {
          toast.error("Format file impor tidak valid");
        }
      } catch (error) {
        toast.error("Gagal mem-parsing file JSON");
        console.error(error);
      }
    };
    reader.readAsText(file);

    // Reset file input
    event.target.value = "";
  };


  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Transaksi</CardTitle>
          <CardDescription>Lihat dan kelola transaksi Anda.</CardDescription>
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
                    <SelectItem value="pengeluaran">Pengeluaran</SelectItem>
                    <SelectItem value="pemasukan">Pemasukan</SelectItem>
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
                  value={rentang.sampai ?? toISODateOnly(new Date())}
                  onChange={(e) => setRentang((p) => ({ ...p, sampai: e.target.value }))}
                />
              </div>
            </div>

            <Separator />

            {/* Mobile: data-grid list */}
            <div className="grid gap-2 md:hidden">
              {transaksi.length === 0 ? (
                <div className="rounded-2xl border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
                  Belum ada transaksi untuk filter ini.
                </div>
              ) : (
                transaksi.map((t) => (
                  <MobileTransaksiRow
                    key={t.id}
                    tanggalISO={t.tanggalISO}
                    tipe={t.tipe}
                    nominal={t.nominal}
                    onClick={() => handleRowClick(t)}
                  />
                ))
              )}
            </div>

            {/* Desktop/tablet: table */}
            <div className="hidden rounded-xl border bg-card md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Tipe</TableHead>
                    <TableHead className="text-right">Nominal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transaksi.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-muted-foreground">
                        Belum ada transaksi untuk filter ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    transaksi.map((t) => (
                      <TableRow key={t.id} onClick={() => handleRowClick(t)} className="cursor-pointer">
                        <TableCell className="font-medium">{t.tanggalISO}</TableCell>
                        <TableCell>
                          <ChipTipe tipe={t.tipe} />
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">{formatRupiah(t.nominal)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex gap-2 justify-end">
          <input type="file" ref={importFileRef} className="hidden" accept="application/json" onChange={handleImport} />
          <Button variant="outline" onClick={() => importFileRef.current?.click()}>
            Import (JSON)
          </Button>
          <Button onClick={handleExport}>Export (JSON)</Button>
        </CardFooter>
      </Card>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Detail Transaksi</DialogTitle>
          </DialogHeader>
          {selectedTrx && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-3 items-center gap-4">
                <Label className="text-muted-foreground">Tanggal</Label>
                <div className="col-span-2 font-medium">{selectedTrx.tanggalISO}</div>
              </div>
              <div className="grid grid-cols-3 items-center gap-4">
                <Label className="text-muted-foreground">Tipe</Label>
                <div className="col-span-2">
                  <ChipTipe tipe={selectedTrx.tipe} />
                </div>
              </div>
              <div className="grid grid-cols-3 items-center gap-4">
                <Label className="text-muted-foreground">Kategori</Label>
                <div className="col-span-2 font-medium">{selectedKategori?.nama ?? "(Kategori dihapus)"}</div>
              </div>
              <div className="grid grid-cols-3 items-start gap-4">
                <Label className="text-muted-foreground">Catatan</Label>
                <div className="col-span-2">{selectedTrx.catatan || "-"}</div>
              </div>
              <div className="grid grid-cols-3 items-center gap-4">
                <Label className="text-muted-foreground">Nominal</Label>
                <div
                  className={
                    "col-span-2 font-semibold " +
                    (selectedTrx.tipe === "pemasukan" ? "text-emerald-600" : "text-rose-600")
                  }
                >
                  {selectedTrx.tipe === "pemasukan" ? "+" : "-"}
                  {formatRupiah(selectedTrx.nominal)}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDetailOpen(false);
                setConfirmOpen(true);
              }}
            >
              Hapus
            </Button>
            <Button onClick={() => setDetailOpen(false)}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus Transaksi</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <p>Apakah Anda yakin ingin menghapus transaksi ini?</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!selectedTrx) return;
                hapusTransaksi(selectedTrx.id);
                toast.success("Transaksi dihapus");
                setConfirmOpen(false);
                setDetailOpen(false);
              }}
            >
              Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
