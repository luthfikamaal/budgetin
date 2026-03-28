import BerandaView from "@/components/beranda-view";

export default function Home() {
  return (
    <div className="bg-zinc-50 dark:bg-black">
      <main className="w-full max-w-6xl mx-auto px-2 sm:px-6 py-4 md:py-8">
        <BerandaView />
      </main>
    </div>
  );
}
