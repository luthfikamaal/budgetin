import TransaksiView from "@/components/transaksi-view";

export default function TransactionPage() {
  return (
    <div className="bg-zinc-50 dark:bg-black">
      <main className="w-full max-w-6xl mx-auto px-2 sm:px-6 py-4 md:py-8">
        <TransaksiView />
      </main>
    </div>
  );
}
