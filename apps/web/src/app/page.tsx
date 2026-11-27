export default function Home() {
  return (
    <main className="min-h-screen bg-ink text-white flex flex-col">
      <div className="mx-auto w-full max-w-5xl px-6 py-8 flex items-center gap-3">
        <span className="h-8 w-8 rounded-[9px] bg-ember" aria-hidden />
        <span className="font-display text-xl">STRIDE</span>
      </div>
      <section className="mx-auto w-full max-w-5xl px-6 flex-1 flex flex-col justify-center gap-6 pb-16">
        <p className="text-xs font-extrabold tracking-[0.14em] text-[#A3A9B5]">STRIDE PERFORMANCE · ONLINE COACHING</p>
        <h1 className="font-display text-4xl sm:text-6xl leading-[1.02] max-w-3xl">TRAIN WITH A COACH WHO KNOWS YOUR NUMBERS.</h1>
        <p className="text-lg text-[#C9CDD4] max-w-xl">A programme built for you, every set logged, nutrition targets and weekly check-ins with Coach Ryan Hale.</p>
        <div className="flex flex-wrap gap-3">
          <a href="/app" className="h-14 px-6 rounded-2xl bg-ember text-ink font-extrabold flex items-center">Open the client app</a>
          <a href="/coach" className="h-14 px-6 rounded-2xl border border-[#3A3F49] font-extrabold flex items-center">Coach dashboard</a>
        </div>
      </section>
    </main>
  );
}
