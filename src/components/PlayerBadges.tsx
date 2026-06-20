export function PlayerNameBadge({ name }: { name: string }) {
  return (
    <div className="rounded-full bg-white/15 px-4 py-2 font-black">
      {name}
    </div>
  );
}

export function ScoreBadge({ score }: { score: number }) {
  return (
    <div className="rounded-full bg-amber-300 px-4 py-2 font-black text-slate-950">
      {score} pts
    </div>
  );
}
