import BlindRankGame from "./ui/BlindRankGame";

export default function Page() {
  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <div className="mx-auto max-w-6xl px-6 py-8">
        <h1 className="text-3xl font-extrabold tracking-tight">IGN Blind Rank</h1>
        <p className="mt-2 text-white/70">
          Commit to a 1–10 ranking before you see what’s next.
        </p>

        <div className="mt-6">
          <BlindRankGame />
        </div>
      </div>
    </main>
  );
}
