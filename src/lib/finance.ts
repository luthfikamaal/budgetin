export type TipeTransaksi = "pemasukan" | "pengeluaran";

export type Kategori = {
  id: string;
  tipe: TipeTransaksi;
  nama: string;
  dibuatPadaISO: string;
};

export type Transaksi = {
  id: string;
  tipe: TipeTransaksi;
  nominal: number;
  kategoriId: string;
  tanggalISO: string; // YYYY-MM-DD
  catatan: string;
  dibuatPadaISO: string;
};

export type RentangTanggal = {
  dari?: string; // YYYY-MM-DD
  sampai?: string; // YYYY-MM-DD
};

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
}

export function formatRupiah(nominal: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
    useGrouping: true,
  })
    .format(nominal)
    .toString()
    .replace(/\s/g, "");
}

export function toISODateOnly(d: Date) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function dalamRentang(tanggalISO: string, rentang: RentangTanggal) {
  const t = tanggalISO;
  if (rentang.dari && t < rentang.dari) return false;
  if (rentang.sampai && t > rentang.sampai) return false;
  return true;
}

export function validNominal(n: number) {
  return Number.isFinite(n) && n > 0;
}
