import { useEffect, useRef, useState } from 'react';
import { Player } from '../types';

const rankStyles = [
  'bg-amber-300 text-slate-950',
  'bg-violet-500 text-white',
  'bg-violet-500 text-white',
];

const RANK_TITLES = ['Trivia Overlord', 'Fact Goblin', 'Lucky Guess Gremlin', 'Quiz Wanderer', 'Knowledge Nomad', 'Curious Contender', 'Trivia Apprentice'];

function rankTitleFor(index: number) {
  return RANK_TITLES[index] ?? RANK_TITLES[(index % (RANK_TITLES.length - 3)) + 3];
}

function statusFor(index: number, total: number) {
  const isLast = index === total - 1;
  if (isLast && total > 1) return 'Still Technically Playing';
  if (index === 0) return 'Currently Unbearable';
  if (index === 1) return 'Dangerously Close';
  return null;
}

function PixelCrown() {
  return <img src="/assets/crown.png" alt="" aria-hidden="true" style={{ width: 20, height: 20, imageRendering: 'pixelated' }} />;
}

function PixelJester() {
  return <img src="/assets/jester.png" alt="" aria-hidden="true" style={{ width: 20, height: 20, imageRendering: 'pixelated' }} />;
}

function PixelPoop() {
  return <img src="/assets/poop.png" alt="" aria-hidden="true" style={{ width: 20, height: 20, imageRendering: 'pixelated' }} />;
}

export function Leaderboard({ players, compact = false }: { players: Player[]; compact?: boolean }) {
  const previousScores = useRef<Map<string, number>>(new Map());
  const [bumped, setBumped] = useState<Set<string>>(new Set());
  const [deltas, setDeltas] = useState<Map<string, number>>(new Map());

  useEffect(() => {
    const nextBumped = new Set<string>();
    const nextDeltas = new Map<string, number>();
    for (const player of players) {
      const prev = previousScores.current.get(player.id);
      if (prev != null && player.score !== prev) {
        nextBumped.add(player.id);
        nextDeltas.set(player.id, player.score - prev);
      }
      previousScores.current.set(player.id, player.score);
    }
    if (nextBumped.size > 0) {
      setBumped(nextBumped);
      setDeltas(nextDeltas);
      const timeout = window.setTimeout(() => { setBumped(new Set()); setDeltas(new Map()); }, 2500);
      return () => window.clearTimeout(timeout);
    }
  }, [players]);

  return (
    <div className="panel rounded-[2rem] p-3">
      <h2 className="mb-2 text-lg font-black">Scoreboard</h2>
      <ol className="space-y-1.5">
        {players.map((player, index) => {
          const title = rankTitleFor(index);
          const status = statusFor(index, players.length);
          return (
            <li
              key={player.id}
              className={`rank-move flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-base font-extrabold ${
                index === 0 ? 'bg-white/25 ring-2 ring-amber-300' : 'bg-white/15'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-black ${rankStyles[index] ?? 'bg-violet-500 text-white'}`}>
                  {/kebab/i.test(player.name) ? <PixelPoop /> : index === 0 ? <PixelCrown /> : <PixelJester />}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5">
                    <span className={`truncate ${player.eliminated ? 'text-white/40 line-through' : ''} ${compact ? 'max-w-28' : 'max-w-[10rem]'}`}>{player.name}</span>
                    {!player.connected && (
                      <span className="shrink-0 rounded-full bg-black/30 px-2 py-1 text-xs font-bold uppercase tracking-wide">offline</span>
                    )}
                    {player.eliminated && (
                      <span className="shrink-0 rounded-full bg-red-500/40 px-2 py-1 text-xs font-bold uppercase tracking-wide">out</span>
                    )}
                    {!player.eliminated && player.lives != null && (
                      <span className="shrink-0 text-sm" aria-label={`${player.lives} lives left`}>{'❤'.repeat(player.lives)}</span>
                    )}
                  </span>
                  {!compact && (
                    <span className="block truncate text-xs font-bold uppercase tracking-wide text-white/60">
                      {title}
                      {status ? ` · ${status}` : ''}
                    </span>
                  )}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {player.lastAnswer && player.lastAnswer.optionIndex >= 0 && (
                  <span className={`text-sm font-black tabular-nums ${player.lastAnswer.points > 0 ? 'text-emerald-300' : player.lastAnswer.points < 0 ? 'text-red-300' : 'text-white/50'}`}>
                    {player.lastAnswer.points > 0 ? '+' : ''}{player.lastAnswer.points}
                  </span>
                )}
                <span className={`tabular-nums ${bumped.has(player.id) ? 'score-pop' : ''}`}>{player.score}</span>
              </div>
            </li>
          );
        })}
        {players.length === 0 && <li className="rounded-2xl bg-white/10 p-4 text-white/80">No players yet.</li>}
      </ol>
    </div>
  );
}
