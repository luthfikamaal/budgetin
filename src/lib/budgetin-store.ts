"use client";

import * as React from "react";
import {
  dalamRentang,
  Kategori,
  RentangTanggal,
  TipeTransaksi,
  toISODateOnly,
  Transaksi,
  uid,
  validNominal,
} from "@/lib/finance";
import { useLocalStorageState } from "@/lib/storage";

const STORAGE_KEY = "budgetin:v1";

export type KategoriPersisted = Kategori & {
  dihapusPadaISO?: string;
};

export type Persisted = {
  kategori: KategoriPersisted[];
  transaksi: Transaksi[];
};

const DEFAULT_DATA: Persisted = {
  kategori: [
    {
      id: uid("kat"),
      tipe: "pemasukan",
      nama: "Gaji",
      dibuatPadaISO: new Date().toISOString(),
    },
    {
      id: uid("kat"),
      tipe: "pemasukan",
      nama: "Bonus",
      dibuatPadaISO: new Date().toISOString(),
    },
    {
      id: uid("kat"),
      tipe: "pengeluaran",
      nama: "Makan",
      dibuatPadaISO: new Date().toISOString(),
    },
    {
      id: uid("kat"),
      tipe: "pengeluaran",
      nama: "Transport",
      dibuatPadaISO: new Date().toISOString(),
    },
  ],
  transaksi: [],
};

export type FilterTipe = "semua" | TipeTransaksi;

export function useBudgetinStore() {
  const [data, setData] = useLocalStorageState<Persisted>(
    STORAGE_KEY,
    DEFAULT_DATA,
  );

  const kategoriAktif = React.useMemo(
    () => data.kategori.filter((k) => !k.dihapusPadaISO),
    [data.kategori],
  );

  const kategoriById = React.useMemo(() => {
    const m = new Map<string, KategoriPersisted>();
    for (const k of data.kategori) m.set(k.id, k);
    return m;
  }, [data.kategori]);

  const kategoriAktifById = React.useMemo(() => {
    const m = new Map<string, KategoriPersisted>();
    for (const k of kategoriAktif) m.set(k.id, k);
    return m;
  }, [kategoriAktif]);

  function tambahKategori(tipe: TipeTransaksi, nama: string) {
    const trimmed = nama.trim();
    if (!trimmed) throw new Error("Nama kategori wajib diisi");

    setData((prev) => ({
      ...prev,
      kategori: [
        {
          id: uid("kat"),
          tipe,
          nama: trimmed,
          dibuatPadaISO: new Date().toISOString(),
        },
        ...prev.kategori,
      ],
    }));
  }

  function editKategori(id: string, nama: string) {
    const trimmed = nama.trim();
    if (!trimmed) throw new Error("Nama kategori wajib diisi");

    setData((prev) => ({
      ...prev,
      kategori: prev.kategori.map((k) =>
        k.id === id ? { ...k, nama: trimmed } : k,
      ),
    }));
  }

  function softDeleteKategori(id: string) {
    setData((prev) => ({
      ...prev,
      kategori: prev.kategori.map((k) =>
        k.id === id ? { ...k, dihapusPadaISO: new Date().toISOString() } : k,
      ),
    }));
  }

  function restoreKategori(id: string) {
    setData((prev) => ({
      ...prev,
      kategori: prev.kategori.map((k) =>
        k.id === id ? { ...k, dihapusPadaISO: undefined } : k,
      ),
    }));
  }

  function submitTransaksi(input: {
    tipe: TipeTransaksi;
    nominal: number;
    kategoriId: string;
    tanggalISO: string;
    catatan: string;
  }) {
    if (!validNominal(input.nominal))
      throw new Error("Nominal harus lebih dari 0");
    if (!input.kategoriId) throw new Error("Kategori wajib dipilih");
    if (!input.tanggalISO) throw new Error("Tanggal wajib diisi");

    const kat = kategoriAktifById.get(input.kategoriId);
    if (!kat || kat.tipe !== input.tipe)
      throw new Error("Kategori tidak sesuai tipe transaksi");

    const trx: Transaksi = {
      id: uid("trx"),
      tipe: input.tipe,
      nominal: input.nominal,
      kategoriId: input.kategoriId,
      tanggalISO: input.tanggalISO,
      catatan: input.catatan.trim(),
      dibuatPadaISO: new Date().toISOString(),
    };

    setData((prev) => ({ ...prev, transaksi: [trx, ...prev.transaksi] }));
  }

  function hapusTransaksi(id: string) {
    setData((prev) => ({
      ...prev,
      transaksi: prev.transaksi.filter((t) => t.id !== id),
    }));
  }

  function resetData() {
    setData(DEFAULT_DATA);
  }

  function setSemuaData(data: Persisted) {
    setData(data);
  }

  function transaksiDalamRentang(
    filterTipe: FilterTipe,
    rentang: RentangTanggal,
  ) {
    return data.transaksi
      .filter((t) => (filterTipe === "semua" ? true : t.tipe === filterTipe))
      .filter((t) => dalamRentang(t.tanggalISO, rentang))
      .sort((a, b) => (a.tanggalISO < b.tanggalISO ? 1 : -1));
  }

  const today = React.useMemo(() => toISODateOnly(new Date()), []);

  return {
    data,
    setData,
    today,
    kategoriById,
    kategoriAktif,
    kategoriAktifById,
    tambahKategori,
    editKategori,
    softDeleteKategori,
    restoreKategori,
    submitTransaksi,
    hapusTransaksi,
    resetData,
    setSemuaData,
    transaksiDalamRentang,
  };
}
