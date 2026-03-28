"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { TrendingDown, TrendingUp, UserPen } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { useBudgetinStore } from "@/lib/budgetin-store";
import { formatRupiah } from "@/lib/finance";
import { getGreeting, useProfile } from "@/lib/profile";
import { cn } from "@/lib/utils";

export default function BerandaView() {
  const { data, today, kategoriAktif, kategoriById, submitTransaksi } = useBudgetinStore();
  const { profile, setName } = useProfile();

  const totalPemasukan = data.transaksi.filter((t) => t.tipe === "pemasukan").reduce((a, t) => a + t.nominal, 0);
  const totalPengeluaran = data.transaksi.filter((t) => t.tipe === "pengeluaran").reduce((a, t) => a + t.nominal, 0);
  const saldo = totalPemasukan - totalPengeluaran;

  const greeting = useMemo(() => getGreeting(new Date()), []);

  const last5Transaksi = useMemo(() => {
    return [...data.transaksi]
      .sort((a, b) => (a.tanggalISO < b.tanggalISO ? 1 : -1))
      .slice(0, 5);
  }, [data.transaksi]);

  const [formTipe, setFormTipe] = useState<"pemasukan" | "pengeluaran">("pengeluaran");
  const [formNominal, setFormNominal] = useState<string>("");
  const [formKategoriId, setFormKategoriId] = useState<string>("");
  const [formTanggal, setFormTanggal] = useState<string>(today);
  const [formCatatan, setFormCatatan] = useState<string>("");

  const [profileOpen, setProfileOpen] = useState(false);
  const [profileNameDraft, setProfileNameDraft] = useState("");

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
    if (profile.name.trim()) return;
    setProfileOpen(true);
  }, [profile.name]);

  useEffect(() => {
    if (!profileOpen) return;
    setProfileNameDraft(profile.name);
  }, [profile.name, profileOpen]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-muted-foreground">{greeting}</div>
          <div className="text-xl font-semibold tracking-tight truncate">{profile.name.trim() || "Tamu"}</div>
        </div>

        <Button variant="outline" size="icon" onClick={() => setProfileOpen(true)} aria-label="Edit nama" className="rounded-xl">
          <UserPen className="h-4 w-4" />
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ringkasan</CardTitle>
          <CardDescription>Ringkasan saldo Anda.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="relative overflow-hidden rounded-2xl border bg-muted/30 p-4">
              <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-background/0 via-background/0 to-background/30" />
              <div className="relative">
                <div className="text-xs font-medium text-muted-foreground">Saldo</div>
                <div className="mt-1 text-3xl font-semibold tracking-tight">{formatRupiah(saldo)}</div>
                <div className="mt-2 text-xs text-muted-foreground">Update otomatis dari transaksi Anda.</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border bg-card p-4">
                <div className="text-xs font-medium text-muted-foreground">Pengeluaran</div>
                <div className="mt-1 text-base font-semibold tracking-tight">{formatRupiah(totalPengeluaran)}</div>
              </div>
              <div className="rounded-2xl border bg-card p-4">
                <div className="text-xs font-medium text-muted-foreground">Pemasukan</div>
                <div className="mt-1 text-base font-semibold tracking-tight">{formatRupiah(totalPemasukan)}</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Transaksi Terakhir</CardTitle>
          <CardDescription>5 transaksi terbaru Anda.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2">
            {last5Transaksi.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada transaksi.</p>
            ) : (
              last5Transaksi.map((t) => {
                const kat = kategoriById.get(t.kategoriId);
                const katNama = kat?.nama ?? "(Kategori dihapus)";
                return (
                  <div key={t.id} className="flex w-full items-center gap-3 rounded-2xl border bg-card px-2 py-2">
                    <span
                      className={
                        "flex h-10 w-10 items-center justify-center rounded-lg border " +
                        (t.tipe === "pemasukan"
                          ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                          : "bg-rose-100 text-rose-700 border-rose-200")
                      }
                    >
                      {t.tipe == 'pemasukan' ? <TrendingUp /> : <TrendingDown />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm line-clamp-1 font-medium">{katNama}</div>
                      <div className="text-xs line-clamp-1 text-muted-foreground">
                        {t.tanggalISO} • {t.tipe === "pemasukan" ? "Pemasukan" : "Pengeluaran"}
                        {t.catatan ? ` • ${t.catatan}` : ""}
                      </div>
                    </div>
                    <div
                      className={cn(
                        "ml-auto text-right truncate",
                        t.tipe === "pemasukan"
                          ? "text-sm font-semibold text-emerald-600"
                          : "text-sm font-semibold text-rose-600"
                      )
                      }
                    >
                      {t.tipe === "pemasukan" ? "+" : "-"}
                      {formatRupiah(t.nominal)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
        <CardFooter className="flex justify-end">
          <Link href="/transaction">
            <Button className="ml-auto">
              Lihat semua
            </Button>
          </Link>
        </CardFooter>
      </Card>

      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Edit Profil
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-2">
            <Label htmlFor="profile-name">Nama</Label>
            <Input id="profile-name" placeholder="Contoh: John Doe" value={profileNameDraft} onChange={(e) => setProfileNameDraft(e.target.value)} />
            <p className="text-xs text-muted-foreground">
              Nama ini hanya disimpan di perangkat Anda dan tidak dibagikan ke mana pun. Anda bisa mengubahnya kapan saja.
            </p>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                if (!profile.name.trim()) return;
                setProfileOpen(false);
              }}
            >
              Batal
            </Button>
            <Button
              onClick={() => {
                const trimmed = profileNameDraft.trim();
                if (!trimmed) {
                  toast.error("Nama wajib diisi");
                  return;
                }
                setName(trimmed);
                setProfileOpen(false);
                toast.success("Profil tersimpan");
              }}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div >
  );
}
