"use client";

import * as React from "react";
import { CirclePlus, Pencil, Trash2, Undo2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

import { TipeTransaksi } from "@/lib/finance";
import { KategoriPersisted, useBudgetinStore } from "@/lib/budgetin-store";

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
      <DialogTrigger className="mr-auto">{trigger}</DialogTrigger>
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

function KategoriList({
  kategori,
  tipe,
  onTambah,
  onEdit,
  onSoftDelete,
  onRestore,
  showDeleted,
}: {
  kategori: KategoriPersisted[];
  tipe: TipeTransaksi;
  onTambah: (nama: string) => void;
  onEdit: (id: string, nama: string) => void;
  onSoftDelete: (id: string) => void;
  onRestore: (id: string) => void;
  showDeleted: boolean;
}) {
  const items = showDeleted ? kategori : kategori.filter((k) => !k.dihapusPadaISO);

  return (
    <div className="grid gap-3">
      <DialogKategoriForm
        mode="tambah"
        tipe={tipe}
        onSubmit={onTambah}
        trigger={
          <Button variant="secondary" className="w-full mr-auto sm:w-auto">
            <CirclePlus className="h-4 w-4" />
            Tambah Kategori
          </Button>
        }
      />

      <div className="grid gap-2">
        {items.length === 0 ? <div className="text-sm text-muted-foreground">Belum ada kategori.</div> : null}

        {items.map((k) => (
          <div
            key={k.id}
            className={
              k.dihapusPadaISO
                ? "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 opacity-60"
                : "flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
            }
          >
            <div className="min-w-0">
              <div className="truncate font-medium">{k.nama}</div>
              <div className="text-xs text-muted-foreground">ID: {k.id}</div>
            </div>

            {k.dihapusPadaISO ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onRestore(k.id);
                  toast.success("Kategori dipulihkan");
                }}
              >
                <Undo2 className="h-4 w-4" />
                Pulihkan
              </Button>
            ) : (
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
                    onSubmit={(nama) => {
                      onEdit(k.id, nama);
                      toast.success("Kategori diperbarui");
                    }}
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
                      onSoftDelete(k.id);
                      toast.success("Kategori diarsipkan");
                    }}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Arsipkan
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function KategoriView() {
  const { data, tambahKategori, editKategori, softDeleteKategori, restoreKategori } = useBudgetinStore();
  const [showDeleted, setShowDeleted] = React.useState(false);

  const kategoriPemasukan = data.kategori.filter((k) => k.tipe === "pemasukan");
  const kategoriPengeluaran = data.kategori.filter((k) => k.tipe === "pengeluaran");

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Kategori</CardTitle>
          <CardDescription>Atur kategori untuk transaksi Anda.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Tampilkan kategori diarsipkan</span>
              <Button variant="secondary" size="sm" onClick={() => setShowDeleted((v) => !v)}>
                {showDeleted ? "Sembunyikan" : "Tampilkan"}
              </Button>
            </div>

            <Tabs defaultValue="pengeluaran" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="pengeluaran">Kategori Pengeluaran</TabsTrigger>
                <TabsTrigger value="pemasukan">Kategori Pemasukan</TabsTrigger>
              </TabsList>

              <TabsContent value="pengeluaran" className="mt-4">
                <KategoriList
                  tipe="pengeluaran"
                  kategori={kategoriPengeluaran}
                  showDeleted={showDeleted}
                  onTambah={(nama) => {
                    try {
                      tambahKategori("pengeluaran", nama);
                      toast.success("Kategori ditambahkan");
                    } catch (e: any) {
                      toast.error(e?.message ?? "Gagal menambah kategori");
                    }
                  }}
                  onEdit={(id, nama) => {
                    try {
                      editKategori(id, nama);
                    } catch (e: any) {
                      toast.error(e?.message ?? "Gagal mengubah kategori");
                    }
                  }}
                  onSoftDelete={softDeleteKategori}
                  onRestore={restoreKategori}
                />
              </TabsContent>

              <TabsContent value="pemasukan" className="mt-4">
                <KategoriList
                  tipe="pemasukan"
                  kategori={kategoriPemasukan}
                  showDeleted={showDeleted}
                  onTambah={(nama) => {
                    try {
                      tambahKategori("pemasukan", nama);
                      toast.success("Kategori ditambahkan");
                    } catch (e: any) {
                      toast.error(e?.message ?? "Gagal menambah kategori");
                    }
                  }}
                  onEdit={(id, nama) => {
                    try {
                      editKategori(id, nama);
                    } catch (e: any) {
                      toast.error(e?.message ?? "Gagal mengubah kategori");
                    }
                  }}
                  onSoftDelete={softDeleteKategori}
                  onRestore={restoreKategori}
                />
              </TabsContent>
            </Tabs>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
