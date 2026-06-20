import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listPacks } from '../lib/api';
import { socket } from '../lib/socket';
import { GAME_MODES, GameMode, PublicGameState, QuestionPackSummary, TIMER_OPTIONS } from '../types';
import { AnswerGrid } from '../components/AnswerGrid';
import { Leaderboard } from '../components/Leaderboard';
import { Timer } from '../components/Timer';

type CategoryGroup = {
  category: string;
  packs: QuestionPackSummary[];
  subcategories: string[];
};

function groupPacks(packs: QuestionPackSummary[]): CategoryGroup[] {
  const order: string[] = [];
  const map = new Map<string, QuestionPackSummary[]>();
  for (const pack of packs) {
    const category = pack.category || 'General';
    if (!map.has(category)) {
      map.set(category, []);
      order.push(category);
    }
    map.get(category)!.push(pack);
  }
  return order
    .sort((a, b) => a.localeCompare(b))
    .map((category) => {
      const categoryPacks = map.get(category)!;
      const subcategories = new Set<string>();
      for (const pack of categoryPacks) {
        if (pack.subcategory) subcategories.add(pack.subcategory);
      }
      return { category, packs: categoryPacks, subcategories: [...subcategories].sort() };
    });
}

export function HostGame() {
  const [params] = useSearchParams();
  const requestedPackId = params.get('pack');
  const [packs, setPacks] = useState<QuestionPackSummary[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>(requestedPackId ? [requestedPackId] : []);
  const [timerSeconds, setTimerSeconds] = useState<number>(20);
  const [questionCount, setQuestionCount] = useState<number | null>(null);
  const [mode, setMode] = useState<GameMode>('classic');
  const [subFilters, setSubFilters] = useState<Record<string, string>>({});
  const [state, setState] = useState<PublicGameState | null>(null);
  const [qr, setQr] = useState('');
  const [error, setError] = useState('');

  const togglePack = (id: string) => {
    setSelectedIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  useEffect(() => {
    listPacks().then((items) => {
      setPacks(items);
      const requested = requestedPackId && items.some((item) => item.id === requestedPackId) ? requestedPackId : null;
      if (requested) setSelectedIds([requested]);
      else if (items[0]) setSelectedIds([items[0].id]);
    });
    socket.on('game:state', setState);
    socket.on('room:closed', () => setState(null));
    return () => {
      socket.off('game:state', setState);
    };
  }, []);

  useEffect(() => {
    if (!state?.joinUrl) return;
    QRCode.toDataURL(state.joinUrl, { margin: 1, width: 260 }).then(setQr);
  }, [state?.joinUrl]);

  const createRoom = () => {
    setError('');
    socket.emit(
      'host:create',
      { packIds: selectedIds, origin: window.location.origin, timerSeconds, questionCount: questionCount ?? undefined, mode },
      (reply: { ok: boolean; error?: string; state?: PublicGameState }) => {
        if (!reply.ok) setError(reply.error ?? 'Could not create room.');
        if (reply.state) setState(reply.state);
      },
    );
  };

  const connectedPlayerCount = state?.players.filter((player) => player.connected).length ?? 0;
  const totalSelectedQuestions = packs.filter((pack) => selectedIds.includes(pack.id)).reduce((sum, pack) => sum + pack.count, 0);
  const packGroups = useMemo(() => groupPacks(packs), [packs]);

  const QUESTION_COUNT_OPTIONS = [5, 10, 15, 20, 25, 30, 40, 50];
  const availableCounts = QUESTION_COUNT_OPTIONS.filter((n) => n < totalSelectedQuestions);

  useEffect(() => {
    if (questionCount != null && questionCount >= totalSelectedQuestions) setQuestionCount(null);
  }, [totalSelectedQuestions, questionCount]);

  return (
    <main className="game-bg min-h-dvh p-2 text-white md:p-3">
      <div className="mx-auto max-w-7xl">
        <div className="mb-2 flex items-center justify-between gap-3">
          <Link to="/" className="btn-press rounded-full bg-white/15 px-3 py-1.5 text-sm font-bold">Home</Link>
          <div className="text-center">
            <h1 className="text-base font-black md:text-xl">{state ? state.packTitle : 'Host Screen'}</h1>
            {state && <p className="text-xs font-bold text-white/50">Room: {state.roomCode}</p>}
          </div>
          <Link to="/packs" className="btn-press rounded-full bg-white/15 px-3 py-1.5 text-sm font-bold">Edit Packs</Link>
        </div>

        {!state && (
          <section className="panel mx-auto max-w-2xl rounded-[2rem] p-6">
            <h2 className="text-3xl font-black">Create a new game room</h2>
            <p className="mt-2 text-white/70">Pick one or more question packs to combine, then share the room code or QR with players.</p>

            <p className="mt-5 text-sm font-bold uppercase text-white/70">Game mode</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2" role="group" aria-label="Select game mode">
              {GAME_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`btn-press flex flex-col items-start gap-0.5 rounded-2xl border-2 px-4 py-3 text-left transition-colors ${
                    mode === m.id ? 'border-emerald-300 bg-emerald-400/20' : 'border-white/15 bg-white/10'
                  }`}
                  aria-pressed={mode === m.id}
                  onClick={() => setMode(m.id)}
                >
                  <span className="font-black">{m.label}</span>
                  <span className="text-sm font-normal text-white/60">{m.description}</span>
                </button>
              ))}
            </div>

            <p className="mt-5 text-sm font-bold uppercase text-white/70">Question packs</p>
            {packs.length === 0 ? (
              <p className="mt-2 rounded-2xl bg-white/10 p-4 text-white/80">
                No question packs found. <Link to="/packs" className="underline">Create one</Link> to get started.
              </p>
            ) : (
              <div className="mt-2 space-y-3">
                {packGroups.map((group) => {
                  const selectedInGroup = group.packs.filter((pack) => selectedIds.includes(pack.id)).length;
                  const activeSub = subFilters[group.category] ?? 'All';
                  const visiblePacks = activeSub === 'All' ? group.packs : group.packs.filter((pack) => pack.subcategory === activeSub);
                  return (
                    <details key={group.category} className="overflow-hidden rounded-2xl bg-white/5" open={selectedInGroup > 0}>
                      <summary className="btn-press flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-black">
                        <span>{group.category}</span>
                        <span className="flex items-center gap-2 text-sm font-bold text-white/60">
                          {selectedInGroup > 0 && (
                            <span className="rounded-full bg-emerald-400/30 px-3 py-1 text-emerald-200">{selectedInGroup} selected</span>
                          )}
                          <span>{group.packs.length} packs</span>
                        </span>
                      </summary>
                      <div className="space-y-3 px-4 pb-4">
                        {group.subcategories.length > 1 && (
                          <div className="flex flex-wrap gap-2" role="group" aria-label={`Filter ${group.category} by type`}>
                            {['All', ...group.subcategories].map((sub) => {
                              const active = sub === activeSub;
                              return (
                                <button
                                  key={sub}
                                  type="button"
                                  className={`btn-press rounded-full px-3 py-1.5 text-sm font-bold transition-colors ${
                                    active ? 'bg-amber-300 text-slate-950' : 'bg-white/10 text-white/80'
                                  }`}
                                  onClick={() => setSubFilters((current) => ({ ...current, [group.category]: sub }))}
                                >
                                  {sub}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={`Select ${group.category} question packs to combine`}>
                          {visiblePacks.map((pack) => {
                            const checked = selectedIds.includes(pack.id);
                            return (
                              <label
                                key={pack.id}
                                className={`btn-press flex min-h-[44px] cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left font-bold transition-colors ${
                                  checked ? 'border-emerald-300 bg-emerald-400/20' : 'border-white/15 bg-white/10'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  className="h-5 w-5 shrink-0 accent-emerald-400"
                                  checked={checked}
                                  onChange={() => togglePack(pack.id)}
                                />
                                <span>
                                  {pack.title}
                                  <span className="block text-sm font-normal text-white/60">
                                    {pack.count} questions
                                    {pack.decade ? ` · ${pack.decade}` : ''}
                                    {pack.theme && pack.theme !== group.category && pack.theme !== pack.subcategory ? ` · ${pack.theme}` : ''}
                                  </span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </details>
                  );
                })}
              </div>
            )}
            {selectedIds.length > 1 && (
              <p className="mt-3 rounded-2xl bg-black/25 p-3 text-sm font-bold text-white/85">
                Combining {selectedIds.length} packs — questions split evenly across each, {totalSelectedQuestions} available total.
              </p>
            )}

            <p className="mt-6 text-sm font-bold uppercase text-white/70">Number of questions</p>
            <p className="mt-1 text-sm text-white/60">
              {selectedIds.length > 1 ? 'Split evenly across the selected packs.' : 'How many questions to play this game.'}
            </p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Select number of questions">
              {availableCounts.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`btn-press min-w-[64px] rounded-2xl px-4 py-3 text-lg font-black transition-colors ${
                    questionCount === n ? 'bg-amber-300 text-slate-950' : 'bg-white/10 text-white/80'
                  }`}
                  aria-pressed={questionCount === n}
                  onClick={() => setQuestionCount(n)}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                className={`btn-press min-w-[64px] rounded-2xl px-4 py-3 text-lg font-black transition-colors ${
                  questionCount === null ? 'bg-amber-300 text-slate-950' : 'bg-white/10 text-white/80'
                }`}
                aria-pressed={questionCount === null}
                onClick={() => setQuestionCount(null)}
              >
                All ({totalSelectedQuestions})
              </button>
            </div>

            <p className="mt-6 text-sm font-bold uppercase text-white/70">Question timer</p>
            <p className="mt-1 text-sm text-white/60">
              {mode === 'speed' ? 'Speed Rush locks every question to 10 seconds.' : 'Applies to every question this game.'}
            </p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Select question timer duration">
              {TIMER_OPTIONS.map((seconds) => (
                <button
                  key={seconds}
                  type="button"
                  disabled={mode === 'speed'}
                  className={`btn-press min-w-[64px] rounded-2xl px-4 py-3 text-lg font-black transition-colors disabled:opacity-40 ${
                    (mode === 'speed' ? 10 : timerSeconds) === seconds ? 'bg-amber-300 text-slate-950' : 'bg-white/10 text-white/80'
                  }`}
                  aria-pressed={(mode === 'speed' ? 10 : timerSeconds) === seconds}
                  onClick={() => setTimerSeconds(seconds)}
                >
                  {seconds}s
                </button>
              ))}
            </div>
            <p className="mt-2 rounded-2xl bg-black/25 p-3 text-center text-sm font-bold text-white/85">
              Each question gives players {mode === 'speed' ? 10 : timerSeconds} seconds to answer.
            </p>

            <button
              className="btn-press mt-6 w-full rounded-[1.75rem] bg-emerald-400 p-5 text-2xl font-black text-slate-950 shadow-game"
              onClick={createRoom}
              disabled={selectedIds.length === 0}
            >
              Create Room
            </button>
            {error && (
              <p role="alert" aria-live="polite" className="mt-4 rounded-2xl bg-red-500/30 p-3 text-center font-bold">
                {error}
              </p>
            )}
          </section>
        )}

        {state?.phase === 'lobby' && (
          <section className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <div className="panel rounded-[2rem] p-6">
              <p className="text-sm font-bold uppercase text-white/70">Room code</p>
              <div className="my-4 text-center text-7xl font-black tracking-[0.25em] text-amber-200">{state.roomCode}</div>
              <p className="break-all rounded-2xl bg-black/25 p-3 text-center text-lg">{state.joinUrl}</p>
              <p className="mt-4 rounded-2xl bg-black/25 p-3 text-center text-sm font-bold text-white/85">
                Question timer: {state.timerSeconds}s per question
              </p>
              <div className="mt-5 rounded-[2rem] bg-white p-4">
                {qr && <img src={qr} className="mx-auto h-64 w-64" alt="Join QR code" />}
              </div>
              <button
                className="btn-press mt-6 w-full rounded-[1.75rem] bg-rose-400 p-5 text-2xl font-black text-slate-950 shadow-game"
                onClick={() => socket.emit('host:start')}
              >
                {connectedPlayerCount === 0 ? 'Test Questions' : 'Start Game'}
              </button>
              {connectedPlayerCount === 0 && (
                <p className="mt-4 rounded-2xl bg-black/25 p-3 text-center text-sm font-bold text-white/85">
                  Test mode starts with no players, so you can check images, answers, reveal screens, and next-question flow.
                </p>
              )}
            </div>
            <div className="panel rounded-[2rem] p-6">
              <h2 className="mb-4 text-3xl font-black">Players</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {state.players.map((player) => {
                  const team = state.teams.find((t) => t.id === player.teamId);
                  return (
                    <div key={player.id} className="flex items-center justify-between gap-2 rounded-2xl bg-white/15 p-4 text-xl font-black">
                      <span className="truncate">{player.name}</span>
                      {team && (
                        <span className="shrink-0 rounded-full px-3 py-1 text-sm font-bold" style={{ backgroundColor: team.color }}>
                          {team.name}
                        </span>
                      )}
                    </div>
                  );
                })}
                {state.players.length === 0 && (
                  <div className="rounded-2xl bg-white/15 p-4 text-lg font-bold text-white/80">
                    No players connected. Press Test Questions to preview this pack.
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {state?.phase === 'question' && state.currentQuestion && (
          <HostQuestionView state={state} />
        )}

        {state?.phase === 'reveal' && state.currentQuestion && (
          <HostAnswerReveal state={state} />
        )}

        {state?.phase === 'final' && <FinalScoreboard state={state} />}
      </div>
    </main>
  );
}

function HostQuestionView({ state }: { state: PublicGameState }) {
  const question = state.currentQuestion;
  if (!question) return null;

  return (
    <section className="grid gap-3 lg:grid-cols-[1fr_280px]">
      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <div className="rounded-full bg-white/15 px-4 py-1.5 text-base font-black">
            Q{state.questionIndex + 1}/{state.totalQuestions}
          </div>
          <Timer endsAt={state.timerEndsAt} />
        </div>
        {question.image && <img src={question.image} className="mb-2 max-h-40 rounded-2xl object-cover" alt="Question illustration" />}
        <h2 className="mb-3 text-2xl font-black md:text-4xl">{question.question}</h2>
        <AnswerGrid options={question.options} disabled />
        <button className="btn-press mt-3 rounded-2xl bg-amber-300 px-6 py-2.5 text-base font-black text-slate-950 shadow-game" onClick={() => socket.emit('host:reveal')}>
          Reveal Now
        </button>
      </div>
      <div className="space-y-3">
        {state.teamLeaderboard && <TeamLeaderboard teams={state.teamLeaderboard} />}
        <Leaderboard players={state.leaderboard} compact />
      </div>
    </section>
  );
}

function TeamLeaderboard({ teams }: { teams: { id: string; name: string; color: string; score: number }[] }) {
  return (
    <div className="panel rounded-[2rem] p-3">
      <h2 className="mb-2 text-lg font-black">Team Scores</h2>
      <ol className="space-y-1.5">
        {teams.map((team) => (
          <li key={team.id} className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-base font-extrabold" style={{ backgroundColor: team.color }}>
            <span className="truncate">{team.name}</span>
            <span className="tabular-nums">{team.score}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function HostAnswerReveal({ state }: { state: PublicGameState }) {
  const connected = state.players.filter((p) => p.connected).length;
  return (
    <section className="grid gap-3 lg:grid-cols-[1fr_280px]">
      <div>
        <h2 className="mb-2 text-xl font-black">Answer Reveal</h2>
        <AnswerGrid options={state.currentQuestion!.options} correctIndex={state.reveal!.correctIndex} disabled />
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {state.currentQuestion!.options.map((option, index) => (
            <div key={option} className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-1.5 text-sm font-bold">
              <span className="truncate">{option}</span>
              <span className="ml-2 shrink-0 text-white/60">{state.reveal!.stats[index] ?? 0}</span>
            </div>
          ))}
        </div>
        {connected > 0 ? (
          <div className="mt-3 flex items-center gap-3">
            <div className="rounded-xl bg-white/15 px-4 py-2 font-black">
              {state.readyCount}/{connected} ready
            </div>
            <button className="btn-press rounded-2xl bg-emerald-400 px-6 py-2.5 text-base font-black text-slate-950 shadow-game" onClick={() => socket.emit('host:next')}>
              Skip
            </button>
          </div>
        ) : (
          <button className="btn-press mt-3 rounded-2xl bg-emerald-400 px-6 py-2.5 text-base font-black text-slate-950 shadow-game" onClick={() => socket.emit('host:next')}>
            Next
          </button>
        )}
      </div>
      <div className="space-y-3">
        {state.teamLeaderboard && <TeamLeaderboard teams={state.teamLeaderboard} />}
        <Leaderboard players={state.leaderboard} />
      </div>
    </section>
  );
}

function FinalScoreboard({ state }: { state: PublicGameState }) {
  const winner = state.mode === 'survivor'
    ? state.leaderboard.find((p) => !p.eliminated) ?? state.leaderboard[0]
    : state.leaderboard[0];
  return (
    <section className="panel rounded-[2rem] p-6 text-center">
      <h2 className="text-5xl font-black">Final Results</h2>
      {winner && (
        <div className="my-6">
          <svg className="mx-auto h-20 w-20 text-amber-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 4h16l-1.5 9h-13L4 4Z" />
            <path d="M2 4h2M22 4h-2M7 21h10M9 17v4M15 17v4" />
          </svg>
          <div className="text-4xl font-black text-amber-200">{winner.name} wins!</div>
        </div>
      )}
      {state.teamLeaderboard && <TeamLeaderboard teams={state.teamLeaderboard} />}
      <Leaderboard players={state.leaderboard} />
      <button
        className="btn-press mt-6 rounded-[1.75rem] bg-sky-400 px-8 py-4 text-xl font-black text-slate-950 shadow-game"
        onClick={() => {
          if (window.confirm('Restart the lobby? This resets everyone’s score and returns to the waiting room.')) {
            socket.emit('host:restart');
          }
        }}
      >
        Restart Lobby
      </button>
    </section>
  );
}
