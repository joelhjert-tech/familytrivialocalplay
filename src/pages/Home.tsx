import { Link } from 'react-router-dom';

export function Home() {
  return (
    <main className="game-bg flex min-h-dvh items-center px-5 py-10 text-white">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-10 text-center">
        <div
          className="grid h-20 w-20 place-items-center rounded-[1.5rem] border-2 border-white/25 bg-white/10 text-4xl font-black md:h-24 md:w-24 md:text-5xl"
          aria-hidden="true"
        >
          ?
        </div>
        <div>
          <h1 className="text-4xl font-black tracking-tight md:text-7xl">Local WiFi Trivia</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-white/80 md:text-xl">
            Host a real-time party trivia game on your local network. Players join from their phone browsers — no app needed.
          </p>
        </div>
        <nav className="grid w-full max-w-3xl gap-4 sm:grid-cols-3" aria-label="Main actions">
          <Link
            className="btn-press flex flex-col items-center gap-1 text-center rounded-[1.75rem] bg-emerald-400 p-6 text-2xl font-black text-slate-950 shadow-game"
            to="/host"
          >
            Host Game
            <span className="text-sm font-bold text-slate-950/70">Run the show</span>
          </Link>
          <Link
            className="btn-press flex flex-col items-center gap-1 text-center rounded-[1.75rem] bg-sky-400 p-6 text-2xl font-black text-slate-950 shadow-game"
            to="/join"
          >
            Join Game
            <span className="text-sm font-bold text-slate-950/70">Play on your phone</span>
          </Link>
          <Link
            className="btn-press flex flex-col items-center gap-1 text-center rounded-[1.75rem] bg-amber-300 p-6 text-2xl font-black text-slate-950 shadow-game"
            to="/packs"
          >
            Question Packs
            <span className="text-sm font-bold text-slate-950/70">Edit & create</span>
          </Link>
        </nav>
      </div>
    </main>
  );
}
