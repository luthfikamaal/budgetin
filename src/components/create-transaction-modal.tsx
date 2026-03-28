"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { useBudgetinStore } from "@/lib/budgetin-store";
import { formatRupiah } from "@/lib/finance";
import { onOpenCreateTransactionModal } from "@/lib/fab-event";

type Tipe = "pemasukan" | "pengeluaran";

function PillOption<T extends string>({
  value,
  selected,
  onSelect,
  children,
}: {
  value: T;
  selected: boolean;
  onSelect: (v: T) => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className={
        "inline-flex items-center justify-center rounded-full border px-3 py-2 text-sm font-medium transition-colors " +
        (selected
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-background text-foreground hover:bg-muted")
      }
    >
      {children}
    </button>
  );
}

export default function CreateTransactionModal() {
  const { today, kategoriAktif, kategoriById, submitTransaksi } = useBudgetinStore();

  const [open, setOpen] = useState(false);
  const [formTipe, setFormTipe] = useState<Tipe>("pengeluaran");
  const [formNominal, setFormNominal] = useState<string>("");
  const [formKategoriId, setFormKategoriId] = useState<string>("");
  const [formTanggal, setFormTanggal] = useState<string>(today);
  const [formCatatan, setFormCatatan] = useState<string>("");

  const kategoriUntukForm = useMemo(
    () => kategoriAktif.filter((k) => k.tipe === formTipe),
    [kategoriAktif, formTipe],
  );

  useEffect(() => {
    const firstId = kategoriUntukForm[0]?.id ?? "";
    if (!firstId) {
      if (formKategoriId) setFormKategoriId("");
      return;
    }

    const stillValid = kategoriUntukForm.some((k) => k.id === formKategoriId);
    if (!formKategoriId || !stillValid) setFormKategoriId(firstId);
  }, [formKategoriId, kategoriUntukForm]);

  useEffect(() => {
    return onOpenCreateTransactionModal(() => setOpen(true));
  }, []);

  useEffect(() => {
    if (!open) return;
    setFormTanggal(today);
  }, [open, today]);

  const nominalNumber = useMemo(() => {
    const cleaned = formNominal.replace(/[^0-9]/g, "");
    if (!cleaned) return 0;
    return Number.parseInt(cleaned, 10);
  }, [formNominal]);

  const nominalDisplay = useMemo(() => {
    const cleaned = formNominal.replace(/[^0-9]/g, "");
    if (!cleaned) return "";
    return cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }, [formNominal]);

  const selectedKategoriName = useMemo(() => {
    const kat = kategoriById.get(formKategoriId);
    return kat?.nama ?? "";
  }, [formKategoriId, kategoriById]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tambah Transaksi</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label>Tipe</Label>
            <div className="flex flex-wrap gap-2">
              <PillOption value="pengeluaran" selected={formTipe === "pengeluaran"} onSelect={setFormTipe}>
                Pengeluaran
              </PillOption>
              <PillOption value="pemasukan" selected={formTipe === "pemasukan"} onSelect={setFormTipe}>
                Pemasukan
              </PillOption>
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Kategori</Label>
            {kategoriUntukForm.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada kategori untuk tipe ini.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {kategoriUntukForm.map((k) => (
                  <PillOption
                    key={k.id}
                    value={k.id}
                    selected={formKategoriId === k.id}
                    onSelect={(v) => setFormKategoriId(v)}
                  >
                    {k.nama}
                  </PillOption>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="nominal">Nominal</Label>
            <Input
              id="nominal"
              inputMode="numeric"
              placeholder="Contoh: 50000"
              value={nominalDisplay}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/[^0-9]/g, "");
                setFormNominal(digitsOnly);
              }}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="tanggal">Tanggal</Label>
            <Input id="tanggal" type="date" value={formTanggal} onChange={(e) => setFormTanggal(e.target.value)} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="catatan">Catatan (opsional)</Label>
            <Textarea
              id="catatan"
              placeholder="Contoh: Makan siang"
              value={formCatatan}
              onChange={(e) => setFormCatatan(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Batal
          </Button>
          <Button
            onClick={() => {
              if (!formKategoriId) {
                toast.error("Kategori wajib dipilih");
                return;
              }
              if (!nominalNumber || nominalNumber <= 0) {
                toast.error("Nominal wajib diisi");
                return;
              }
              if (!formTanggal) {
                toast.error("Tanggal wajib diisi");
                return;
              }

              submitTransaksi({
                tipe: formTipe,
                nominal: nominalNumber,
                tanggalISO: formTanggal,
                kategoriId: formKategoriId,
                catatan: formCatatan.trim(),
              });
              toast.success("Transaksi ditambahkan");
              setOpen(false);
              setFormNominal("");
              setFormCatatan("");
            }}
          >
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
