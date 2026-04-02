"use client";

import * as React from "react";
import {
  BadgeDollarSign,
  CalendarDays,
  CirclePlus,
  Pencil,
  PieChart,
  Receipt,
  Trash2,
} from "lucide-react";
import { Pie, PieChart as RechartsPieChart, ResponsiveContainer, Tooltip } from "recharts";

import {
  dalamRentang,
  formatRupiah,
  RentangTanggal,
  TipeTransaksi,
  toISODateOnly,
  Transaksi,
  uid,
  validNominal,
  Kategori,
} from "@/lib/finance";
import { useLocalStorageState } from "@/lib/storage";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

const STORAGE_KEY = "budgetin:v1";

type Persisted = {
  kategori: Kategori[];
  transaksi: Transaksi[];
};

const DEFAULT_DATA: Persisted = {
  kategori: [
    { id: uid("kat"), tipe: "pemasukan", nama: "Gaji", dibuatPadaISO: new Date().toISOString() },
    { id: uid("kat"), tipe: "pemasukan", nama: "Bonus", dibuatPadaISO: new Date().toISOString() },
    { id: uid("kat"), tipe: "pengeluaran", nama: "Makan", dibuatPadaISO: new Date().toISOString() },
    { id: uid("kat"), tipe: "pengeluaran", nama: "Transport", dibuatPadaISO: new Date().toISOString() },
  ],
  transaksi: [],
};

type FilterTipe = "semua" | TipeTransaksi;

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

function sumNominal(transaksi: Transaksi[]) {
  return transaksi.reduce((acc, t) => acc + t.nominal, 0);
}

function toChartDataByKategori(
  transaksi: Transaksi[],
  kategoriMap: Map<string, Kategori>
): Array<{ nama: string; value: number; fill: string }> {
  const byKat = new Map<string, number>();

  for (const t of transaksi) {
    byKat.set(t.kategoriId, (byKat.get(t.kategoriId) ?? 0) + t.nominal);
  }

  const entries = Array.from(byKat.entries())
    .map(([kategoriId, value], index) => {
      const kat = kategoriMap.get(kategoriId);
      return {
        nama: kat?.nama ?? "(Kategori dihapus)",
        value,
        fill: warnaKategori(index),
      };
    })
    .sort((a, b) => b.value - a.value);

  return entries;
}

function CardKpi({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{label}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold tracking-tight">{value}</div>
      </CardContent>
    </Card>
  );
}

function DialogKategoriForm({
  mode,
  tipe,
  initialNama,
  onSubmit,
  trigger,
}: {
  mode: "tambah" | "edit";
  tipe: TipeTransaksi;
  initialNama?: string;
  onSubmit: (nama: string) => void;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const [nama, setNama] = React.useState(initialNama ?? "");

  React.useEffect(() => {
    if (!open) return;
    setNama(initialNama ?? "");
  }, [initialNama, open]);

  const title =
    mode === "tambah"
      ? tipe === "pemasukan"
        ? "Tambah Kategori Pemasukan"
        : "Tambah Kategori Pengeluaran"
      : "Edit Kategori";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={'mr-auto'}>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-2">
          <Label htmlFor="namaKategori">Nama</Label>
          <Input
            id="namaKategori"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Contoh: Makan, Gaji"
            autoFocus
          />
        </div>

        <DialogFooter>
          <Button
            onClick={() => {
              const v = nama.trim();
              if (!v) {
                toast.error("Nama kategori wajib diisi");
                return;
              }
              onSubmit(v);
              setOpen(false);
            }}
          >
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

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

export default function Dashboard() {
  const [data, setData] = useLocalStorageState<Persisted>(STORAGE_KEY, DEFAULT_DATA);

  const [filterTipe, setFilterTipe] = React.useState<FilterTipe>("semua");
  const [rentang, setRentang] = React.useState<RentangTanggal>(() => {
    const today = toISODateOnly(new Date());
    return { dari: "", sampai: today };
  });

  const kategoriById = React.useMemo(() => {
    const m = new Map<string, Kategori>();
    for (const k of data.kategori) m.set(k.id, k);
    return m;
  }, [data.kategori]);

  const kategoriPemasukan = data.kategori.filter((k) => k.tipe === "pemasukan");
  const kategoriPengeluaran = data.kategori.filter((k) => k.tipe === "pengeluaran");

  const transaksiTersaring = React.useMemo(() => {
    return data.transaksi
      .filter((t) => (filterTipe === "semua" ? true : t.tipe === filterTipe))
      .filter((t) => dalamRentang(t.tanggalISO, rentang))
      .sort((a, b) => (a.tanggalISO < b.tanggalISO ? 1 : -1));
  }, [data.transaksi, filterTipe, rentang]);

  const transaksiPemasukan = data.transaksi.filter((t) => t.tipe === "pemasukan");
  const transaksiPengeluaran = data.transaksi.filter((t) => t.tipe === "pengeluaran");

  const totalPemasukan = sumNominal(transaksiPemasukan);
  const totalPengeluaran = sumNominal(transaksiPengeluaran);
  const saldo = totalPemasukan - totalPengeluaran;

  const chartPemasukan = toChartDataByKategori(transaksiPemasukan, kategoriById);
  const chartPengeluaran = toChartDataByKategori(transaksiPengeluaran, kategoriById);

  const [formTipe, setFormTipe] = React.useState<TipeTransaksi>("pengeluaran");
  const [formNominal, setFormNominal] = React.useState<string>("");
  const [formKategoriId, setFormKategoriId] = React.useState<string>("");
  const [formTanggal, setFormTanggal] = React.useState<string>(() => toISODateOnly(new Date()));
  const [formCatatan, setFormCatatan] = React.useState<string>("");
  const [openDialog, setOpenDialog] = React.useState({
    resetData: false,
    deleteTransaction: false,
  });
  const [transactionToDelete, setTransactionToDelete] = React.useState<string | null>(null);

  React.useEffect(() => {
    const kandidat = data.kategori.find((k) => k.tipe === formTipe)?.id ?? "";
    setFormKategoriId((prev) => (prev ? prev : kandidat));
  }, [data.kategori, formTipe]);

  function tambahKategori(tipe: TipeTransaksi, nama: string) {
    setData((prev) => ({
      ...prev,
      kategori: [
        { id: uid("kat"), tipe, nama, dibuatPadaISO: new Date().toISOString() },
        ...prev.kategori,
      ],
    }));
    toast.success("Kategori ditambahkan");
  }

  function editKategori(id: string, nama: string) {
    setData((prev) => ({
      ...prev,
      kategori: prev.kategori.map((k) => (k.id === id ? { ...k, nama } : k)),
    }));
    toast.success("Kategori diperbarui");
  }

  function hapusKategori(id: string) {
    const dipakai = data.transaksi.some((t) => t.kategoriId === id);
    if (dipakai) {
      toast.error("Kategori masih dipakai di transaksi");
      return;
    }
    setData((prev) => ({ ...prev, kategori: prev.kategori.filter((k) => k.id !== id) }));
    toast.success("Kategori dihapus");
  }

  function submitTransaksi() {
    const nominal = Number(formNominal);

    if (!validNominal(nominal)) {
      toast.error("Nominal harus lebih dari 0");
      return;
    }
    if (!formKategoriId) {
      toast.error("Kategori wajib dipilih");
      return;
    }
    if (!formTanggal) {
      toast.error("Tanggal wajib diisi");
      return;
    }

    const kat = kategoriById.get(formKategoriId);
    if (!kat || kat.tipe !== formTipe) {
      toast.error("Kategori tidak sesuai tipe transaksi");
      return;
    }

    const trx: Transaksi = {
      id: uid("trx"),
      tipe: formTipe,
      nominal,
      kategoriId: formKategoriId,
      tanggalISO: formTanggal,
      catatan: formCatatan.trim(),
      dibuatPadaISO: new Date().toISOString(),
    };

    setData((prev) => ({ ...prev, transaksi: [trx, ...prev.transaksi] }));

    setFormNominal("");
    setFormCatatan("");
    toast.success("Transaksi tersimpan");
  }

  function hapusTransaksi(id: string) {
    setData((prev) => ({ ...prev, transaksi: prev.transaksi.filter((t) => t.id !== id) }));
    toast.success("Transaksi dihapus");
  }

  const kategoriUntukForm = formTipe === "pemasukan" ? kategoriPemasukan : kategoriPengeluaran;

  return (
    <div className="w-full max-w-6xl px-2 py-4 sm:px-6 md:py-8 mx-auto">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <PieChart className="h-5 w-5 text-muted-foreground" />
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Pelacak Keuangan Pribadi</h1>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Semua data tersimpan di browser (localStorage).
          </p>
        </div>
        <div className="flex gap-2 mt-2 sm:mt-0">
          <Button
            variant="secondary"
            onClick={() => setOpenDialog((p) => ({ ...p, resetData: true }))}
          >
            Reset Data
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 grid-cols-1 sm:grid-cols-3">
        <CardKpi label="Total Pengeluaran" value={formatRupiah(totalPengeluaran)} />
        <CardKpi label="Total Pemasukan" value={formatRupiah(totalPemasukan)} />
        <CardKpi label="Saldo" value={formatRupiah(saldo)} />
      </div>

      <div className="mt-4 grid gap-3 grid-cols-1 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-muted-foreground" />
              Catat Transaksi
            </CardTitle>
            <CardDescription>
              Masukkan pemasukan atau pengeluaran.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <Label>Tipe</Label>
              <Select value={formTipe} onValueChange={(v) => setFormTipe(v as TipeTransaksi)}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih tipe" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pengeluaran">Pengeluaran</SelectItem>
                  <SelectItem value="pemasukan">Pemasukan</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="nominal">Nominal</Label>
                <Input
                  id="nominal"
                  inputMode="numeric"
                  placeholder="Contoh: 150000"
                  value={formNominal}
                  onChange={(e) => setFormNominal(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="tanggal">Tanggal</Label>
                <Input
                  id="tanggal"
                  type="date"
                  value={formTanggal}
                  onChange={(e) => setFormTanggal(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label>Kategori</Label>
              <Select
                defaultValue={formKategoriId || undefined}
                onValueChange={(v) => setFormKategoriId(v ?? "")}
              >
                <SelectTrigger className="w-full">
                  {/* Baris ini memastikan jika ada ID, tampilkan namanya. Jika tidak, tampilkan placeholder */}
                  <SelectValue placeholder="Pilih kategori" />
                </SelectTrigger>

                <SelectContent>
                  {kategoriUntukForm.length === 0 ? (
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">
                      Belum ada kategori.
                    </div>
                  ) : (
                    kategoriUntukForm.map((k) => (
                      <SelectItem key={k.id} value={k.id}>
                        {k.nama}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <DialogKategoriForm
                  mode="tambah"
                  tipe={formTipe}
                  onSubmit={(nama) => tambahKategori(formTipe, nama)}
                  trigger={
                    <Button variant="secondary" className="w-full sm:w-auto">
                      <CirclePlus className="h-4 w-4" />
                      Tambah Kategori
                    </Button>
                  }
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="catatan">Catatan</Label>
              <Textarea
                id="catatan"
                placeholder="Opsional"
                value={formCatatan}
                onChange={(e) => setFormCatatan(e.target.value)}
              />
            </div>

            <Button onClick={submitTransaksi}>
              Simpan Transaksi
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BadgeDollarSign className="h-5 w-5 text-muted-foreground" />
              Kelola Kategori
            </CardTitle>
            <CardDescription>
              CRUD kategori pemasukan dan pengeluaran.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="pengeluaran" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="pengeluaran">Kategori Pengeluaran</TabsTrigger>
                <TabsTrigger value="pemasukan">Kategori Pemasukan</TabsTrigger>
              </TabsList>

              <TabsContent value="pengeluaran" className="mt-4">
                <KategoriList
                  kategori={kategoriPengeluaran}
                  onTambah={(nama) => tambahKategori("pengeluaran", nama)}
                  onEdit={editKategori}
                  onHapus={hapusKategori}
                />
              </TabsContent>

              <TabsContent value="pemasukan" className="mt-4">
                <KategoriList
                  kategori={kategoriPemasukan}
                  onTambah={(nama) => tambahKategori("pemasukan", nama)}
                  onEdit={editKategori}
                  onHapus={hapusKategori}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5 text-muted-foreground" />
              Distribusi Pengeluaran
            </CardTitle>
            <CardDescription>Per kategori</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            <PieSection emptyText="Belum ada data pengeluaran." data={chartPengeluaran} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5 text-muted-foreground" />
              Distribusi Pemasukan
            </CardTitle>
            <CardDescription>Per kategori</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            <PieSection emptyText="Belum ada data pemasukan." data={chartPemasukan} />
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-muted-foreground" />
            Laporan Transaksi
          </CardTitle>
          <CardDescription>Daftar transaksi + filter.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label>Tipe</Label>
              <Select onValueChange={(v) => setFilterTipe(v as FilterTipe)}>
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
                value={rentang.sampai ?? ""}
                onChange={(e) => setRentang((p) => ({ ...p, sampai: e.target.value }))}
              />
            </div>
          </div>

          <Separator />

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Tipe</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Catatan</TableHead>
                  <TableHead className="text-right">Nominal</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transaksiTersaring.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      Belum ada transaksi untuk filter ini.
                    </TableCell>
                  </TableRow>
                ) : (
                  transaksiTersaring.map((t) => {
                    const kat = kategoriById.get(t.kategoriId);
                    return (
                      <TableRow key={t.id}>
                        <TableCell className="font-medium">{t.tanggalISO}</TableCell>
                        <TableCell>
                          <ChipTipe tipe={t.tipe} />
                        </TableCell>
                        <TableCell>{kat?.nama ?? "(Kategori dihapus)"}</TableCell>
                        <TableCell className="max-w-[240px] truncate">{t.catatan || "-"}</TableCell>
                        <TableCell className="text-right">{formatRupiah(t.nominal)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setTransactionToDelete(t.id);
                              setOpenDialog((p) => ({ ...p, deleteTransaction: true }));
                            }}
                            aria-label="Hapus"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={openDialog.resetData} onOpenChange={(open) => setOpenDialog((p) => ({ ...p, resetData: open }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Data</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <p>Apakah Anda yakin ingin mereset semua data? Tindakan ini tidak dapat dibatalkan.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog((p) => ({ ...p, resetData: false }))}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setData(DEFAULT_DATA);
                setOpenDialog((p) => ({ ...p, resetData: false }));
                toast.success("Data direset");
              }}
            >
              Reset Data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={openDialog.deleteTransaction} onOpenChange={(open) => setOpenDialog((p) => ({ ...p, deleteTransaction: open }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus Transaksi</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <p>Apakah Anda yakin ingin menghapus transaksi ini?</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog((p) => ({ ...p, deleteTransaction: false }))}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (transactionToDelete) {
                  hapusTransaksi(transactionToDelete);
                  setOpenDialog((p) => ({ ...p, deleteTransaction: false }));
                }
              }}
            >
              Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <p className="mt-4 text-xs text-muted-foreground text-center">
        Catatan: aplikasi ini tidak memakai server/database. Data tersimpan di localStorage.
      </p>
    </div>
  );
}

function KategoriList({
  kategori,
  onTambah,
  onEdit,
  onHapus,
}: {
  kategori: Kategori[];
  onTambah: (nama: string) => void;
  onEdit: (id: string, nama: string) => void;
  onHapus: (id: string) => void;
}) {
  return (
    <div className="grid gap-3">
      <DialogKategoriForm
        mode="tambah"
        tipe={kategori[0]?.tipe ?? "pemasukan"}
        onSubmit={onTambah}
        trigger={
          <Button variant="secondary" className="w-full mr-auto sm:w-auto">
            <CirclePlus className="h-4 w-4" />
            Tambah Kategori
          </Button>
        }
      />

      <div className="grid gap-2">
        {kategori.length === 0 ? (
          <div className="text-sm text-muted-foreground">Belum ada kategori.</div>
        ) : null}

        {kategori.map((k) => (
          <div key={k.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
            <div className="min-w-0">
              <div className="truncate font-medium">{k.nama}</div>
              <div className="text-xs text-muted-foreground">ID: {k.id}</div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger>
                <Button variant="ghost" size="icon" aria-label="Menu">
                  <Pencil className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DialogKategoriForm
                  mode="edit"
                  tipe={k.tipe}
                  initialNama={k.nama}
                  onSubmit={(nama) => onEdit(k.id, nama)}
                  trigger={
                    <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                      <Pencil className="mr-2 h-4 w-4" />
                      Edit
                    </DropdownMenuItem>
                  }
                />
                <DropdownMenuItem
                  className="text-destructive"
                  onSelect={(e) => {
                    e.preventDefault();
                    onHapus(k.id);
                  }}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Hapus
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ))}
      </div>
    </div>
  );
}

function PieSection({
  data,
  emptyText,
}: {
  data: Array<{ nama: string; value: number; fill: string }>;
  emptyText: string;
}) {
  if (!data.length) {
    return <div className="flex h-full items-center justify-center text-sm text-muted-foreground">{emptyText}</div>;
  }

  return (
    <div className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RechartsPieChart>
          <Tooltip
            formatter={(value: any) => {
              if (typeof value === 'number') {
                return formatRupiah(value);
              }
              return value; // Kembalikan apa adanya jika bukan angka
            }}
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
