import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnswerGrid } from '../components/AnswerGrid';
import { Leaderboard } from '../components/Leaderboard';
import { PlayerNameBadge, ScoreBadge } from '../components/PlayerBadges';
import { Timer } from '../components/Timer';
import { socket } from '../lib/socket';
import { PublicGameState } from '../types';

function shuffleIndices(n: number): number[] {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function PlayerGame() {
  const [params] = useSearchParams();
  const [name, setName] = useState(localStorage.getItem('trivia:name') ?? '');
  const [roomCode, setRoomCode] = useState(params.get('room') ?? '');
  const [playerId, setPlayerId] = useState(localStorage.getItem('trivia:playerId') ?? '');
  const [state, setState] = useState<PublicGameState | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);
  const [shuffleOrder, setShuffleOrder] = useState<number[]>([]);

  useEffect(() => {
    if (state?.phase === 'question' && state.currentQuestion) {
      setShuffleOrder(shuffleIndices(state.currentQuestion.options.length));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.questionIndex, state?.phase]);

  const activeRoomRef = useRef<string | null>(null);
  const [urgentRemaining, setUrgentRemaining] = useState(0);

  useEffect(() => {
    if (!state?.timerEndsAt || state.phase !== 'question') { setUrgentRemaining(0); return; }
    const update = () => setUrgentRemaining(Math.max(0, Math.ceil((state.timerEndsAt! - Date.now()) / 1000)));
    update();
    const id = window.setInterval(update, 200);
    return () => window.clearInterval(id);
  }, [state?.timerEndsAt, state?.phase]);

  useEffect(() => {
    socket.on('game:state', (next: PublicGameState) => {
      activeRoomRef.current = next.roomCode;
      setState((prev) => {
        if (next.phase === 'question' && next.questionIndex !== prev?.questionIndex) {
          setSelected(null);
          setPending(null);
        }
        return next;
      });
    });
    socket.on('answer:locked', ({ optionIndex }: { optionIndex: number }) => setSelected(optionIndex));
    socket.on('room:closed', () => {
      setError('The host closed the room.');
      setState(null);
      activeRoomRef.current = null;
      localStorage.removeItem('trivia:roomCode');
    });
    const handleReconnect = () => {
      const code = activeRoomRef.current ?? localStorage.getItem('trivia:roomCode');
      const storedId = localStorage.getItem('trivia:playerId');
      const storedName = localStorage.getItem('trivia:name');
      if (!code || !storedId || !storedName) return;
      socket.emit('player:join', { roomCode: code, name: storedName, previousPlayerId: storedId }, (reply: any) => {
        if (reply.ok) {
          activeRoomRef.current = code;
          setPlayerId(reply.playerId);
          setState(reply.state);
        } else {
          localStorage.removeItem('trivia:roomCode');
        }
      });
    };
    socket.on('connect', handleReconnect);
    return () => {
      socket.off('game:state');
      socket.off('answer:locked');
      socket.off('room:closed');
      socket.off('connect', handleReconnect);
    };
  }, [playerId]);

  const me = useMemo(() => state?.players.find((player) => player.id === playerId), [playerId, state?.players]);
  const rank = useMemo(() => {
    if (!state || !playerId) return null;
    const index = state.leaderboard.findIndex((player) => player.id === playerId);
    return index >= 0 ? index + 1 : null;
  }, [playerId, state]);

  const canJoin = name.trim().length > 0 && roomCode.trim().length === 4 && !joining;

  const join = () => {
    if (!canJoin) return;
    setError('');
    setJoining(true);
    const cleanRoom = roomCode.trim().toUpperCase();
    socket.emit('player:join', { roomCode: cleanRoom, name: name.trim(), previousPlayerId: playerId || undefined }, (reply: any) => {
      setJoining(false);
      if (!reply.ok) {
        setError(reply.error ?? 'Could not join room.');
        return;
      }
      setPlayerId(reply.playerId);
      localStorage.setItem('trivia:name', name.trim());
      localStorage.setItem('trivia:playerId', reply.playerId);
      localStorage.setItem('trivia:roomCode', cleanRoom);
      activeRoomRef.current = cleanRoom;
      setState(reply.state);
    });
  };

  const select = (optionIndex: number) => {
    if (selected != null) return;
    setPending(optionIndex);
  };

  const submit = () => {
    if (selected != null || pending == null) return;
    setSelected(pending);
    socket.emit('player:answer', { optionIndex: pending });
  };

  if (!state || !me) {
    return (
      <main className="game-bg min-h-dvh p-5 text-white">
        <div className="mx-auto max-w-md">
          <Link to="/" className="btn-press rounded-full bg-white/15 px-4 py-2 font-bold">Home</Link>
          <section className="panel mt-8 rounded-[2rem] p-6">
            <div
              className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-[1.25rem] border-2 border-white/25 bg-white/10 text-3xl font-black"
              aria-hidden="true"
            >
              ?
            </div>
            <h1 className="text-center text-4xl font-black">Join Game</h1>
            <p className="mt-2 text-center text-sm text-white/70">Ask the host for the 4-letter room code shown on screen.</p>

            <label htmlFor="player-name" className="mt-5 block text-sm font-bold uppercase text-white/70">Your name</label>
            <input
              id="player-name"
              className="input mt-2 text-lg"
              placeholder="e.g. Alex"
              autoComplete="nickname"
              value={name}
              maxLength={18}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && join()}
            />

            <label htmlFor="room-code" className="mt-4 block text-sm font-bold uppercase text-white/70">Room code</label>
            <input
              id="room-code"
              className="input mt-2 text-center text-3xl uppercase tracking-[0.25em]"
              placeholder="ABCD"
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              value={roomCode}
              maxLength={4}
              onChange={(event) => setRoomCode(event.target.value.toUpperCase())}
              onKeyDown={(event) => event.key === 'Enter' && join()}
            />
            <p className="mt-2 text-center text-xs text-white/60">{roomCode.length}/4 characters</p>

            <button
              className="btn-press mt-4 w-full rounded-[1.75rem] bg-emerald-400 p-5 text-2xl font-black text-slate-950 shadow-game"
              onClick={join}
              disabled={!canJoin}
            >
              {joining ? 'Joining…' : 'Join'}
            </button>
            {error && (
              <p role="alert" aria-live="polite" className="mt-4 rounded-2xl bg-red-500/30 p-3 text-center font-bold">
                {error}
              </p>
            )}
          </section>
        </div>
      </main>
    );
  }

  const isUrgent = urgentRemaining > 0 && urgentRemaining <= 5;
  const blinkDuration = isUrgent ? (Math.pow(urgentRemaining / 5, 2) * 1.2 + 0.15).toFixed(2) + 's' : '1s';

  return (
    <main className="game-bg min-h-dvh p-4 text-white">
      {isUrgent && (
        <div
          className="pointer-events-none fixed inset-0 z-40"
          style={{ background: 'rgba(220, 38, 38, 0.38)', animation: `danger-flash ${blinkDuration} ease-in-out infinite` }}
        />
      )}
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <PlayerNameBadge name={me.name} />
          <div className="flex items-center gap-2">
            {rank && <div className="rounded-full bg-white/15 px-4 py-2 font-black">#{rank}</div>}
            <ScoreBadge score={me.score} />
          </div>
        </div>

        {state.phase === 'lobby' && <PlayerWaiting roomCode={state.roomCode} state={state} isAdmin={playerId === state.adminPlayerId} myTeamId={me.teamId ?? null} />}
        {state.phase === 'question' && state.currentQuestion && (
          me.eliminated ? (
            <SpectatorView state={state} />
          ) : (
            <PlayerQuestion state={state} pending={pending} locked={selected != null} onSelect={select} onSubmit={submit} isAdmin={playerId === state.adminPlayerId} shuffleOrder={shuffleOrder} />
          )
        )}
        {state.phase === 'reveal' && state.currentQuestion && (
          <PlayerResult state={state} selected={me.lastAnswer?.optionIndex ?? selected} meCorrect={me.lastAnswer?.correct ?? false} points={me.lastAnswer?.points ?? 0} onReady={() => socket.emit('player:ready')} isAdmin={playerId === state.adminPlayerId} shuffleOrder={shuffleOrder} eliminated={!!me.eliminated} />
        )}
        {state.phase === 'final' && (
          <section className="panel rounded-[2rem] p-6 text-center">
            <h1 className="text-4xl font-black">Final Score</h1>
            <p className="mt-4 text-2xl font-black">
              {state.mode === 'survivor' ? (me.eliminated ? 'Eliminated' : 'You survived!') : `You placed #${rank}`}
            </p>
            <ScoreBadge score={me.score} />
            {state.teamLeaderboard && (
              <div className="mt-4">
                <TeamLeaderboardCard teams={state.teamLeaderboard} />
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

const TIMER_OPTIONS = [10, 15, 20, 30, 45, 60];

function TeamLeaderboardCard({ teams }: { teams: { id: string; name: string; color: string; score: number }[] }) {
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

function SpectatorView({ state }: { state: PublicGameState }) {
  return (
    <section className="panel rounded-[2rem] p-6 text-center">
      <h1 className="text-3xl font-black">You're out!</h1>
      <p className="mt-2 text-white/70">Watch the rest of the round play out.</p>
      {state.currentQuestion && <h2 className="mt-5 text-xl font-bold text-white/80">{state.currentQuestion.question}</h2>}
      <div className="mt-5">
        <Timer endsAt={state.timerEndsAt} />
      </div>
    </section>
  );
}

function PlayerWaiting({ roomCode, state, isAdmin, myTeamId }: { roomCode: string; state: PublicGameState; isAdmin: boolean; myTeamId: string | null }) {
  return (
    <section className="panel rounded-[2rem] p-6 text-center">
      <p className="text-sm font-bold uppercase text-white/70">Room</p>
      <div className="my-3 text-6xl font-black tracking-[0.22em] text-amber-200">{roomCode}</div>
      <h1 className="text-3xl font-black">{isAdmin ? 'You are the admin' : 'Waiting for host to start'}</h1>
      {state.teams.length > 0 && (
        <div className="mt-5 text-left">
          <p className="mb-2 text-sm font-bold uppercase text-white/70">Your team</p>
          <div className="flex flex-wrap gap-2">
            {state.teams.map((team) => (
              <button
                key={team.id}
                type="button"
                className={`btn-press rounded-xl px-4 py-2 font-black transition-opacity ${myTeamId === team.id ? 'opacity-100 ring-2 ring-white' : 'opacity-70'}`}
                style={{ backgroundColor: team.color }}
                onClick={() => socket.emit('player:set-team', { teamId: team.id })}
              >
                {team.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {isAdmin && (
        <div className="mt-5 space-y-4 text-left">
          {state.mode === 'speed' ? (
            <p className="rounded-2xl bg-black/25 p-3 text-center text-sm font-bold text-white/85">Speed Rush: timer locked to 10s.</p>
          ) : (
            <div>
              <p className="mb-2 text-sm font-bold uppercase text-white/70">Timer per question</p>
              <div className="flex flex-wrap gap-2">
                {TIMER_OPTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`btn-press rounded-xl px-4 py-2 font-black transition-colors ${state.timerSeconds === s ? 'bg-amber-300 text-slate-950' : 'bg-white/15'}`}
                    onClick={() => socket.emit('player:admin-set-timer', { timerSeconds: s })}
                  >
                    {s}s
                  </button>
                ))}
              </div>
            </div>
          )}
          <button
            className="btn-press w-full rounded-[1.75rem] bg-emerald-400 p-4 text-xl font-black text-slate-950 shadow-game"
            disabled={state.players.length === 0}
            onClick={() => socket.emit('player:admin-start')}
          >
            Start Game
          </button>
        </div>
      )}
    </section>
  );
}

function PlayerQuestion({ state, pending, locked, onSelect, onSubmit, isAdmin, shuffleOrder }: {
  state: PublicGameState;
  pending: number | null;
  locked: boolean;
  onSelect: (index: number) => void;
  onSubmit: () => void;
  isAdmin: boolean;
  shuffleOrder: number[];
}) {
  const options = state.currentQuestion!.options;
  const order = shuffleOrder.length === options.length ? shuffleOrder : options.map((_, i) => i);
  const displayOptions = order.map(i => options[i]);
  const pendingDisplay = pending != null ? order.indexOf(pending) : null;
  const handleSelect = (displayIdx: number) => onSelect(order[displayIdx]);

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="rounded-full bg-white/15 px-4 py-2 font-black">
          {state.questionIndex + 1}/{state.totalQuestions}
        </div>
        {state.currentQuestion!.category && (
          <div className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white/70">
            {state.currentQuestion!.category}
          </div>
        )}
      </div>
      {state.currentQuestion!.image && (
        <img
          src={state.currentQuestion!.image}
          className="mb-5 max-h-56 w-full rounded-[1.5rem] bg-white/10 object-contain"
          alt=""
        />
      )}
      <h1 className="mb-5 text-2xl font-black">{state.currentQuestion!.question}</h1>
      <AnswerGrid options={displayOptions} selectedIndex={pendingDisplay} disabled={locked} onAnswer={handleSelect} />
      <div className="mt-4 flex items-center gap-3">
        <Timer endsAt={state.timerEndsAt} />
        {!locked ? (
          <button
            className="btn-press flex-1 rounded-[1.75rem] bg-emerald-400 p-4 text-lg font-black text-slate-950 shadow-game disabled:opacity-40"
            disabled={pending == null}
            onClick={onSubmit}
          >
            Submit Answer
          </button>
        ) : (
          <p className="flex-1 rounded-2xl bg-white/15 p-4 text-center text-lg font-black">Answer locked in!</p>
        )}
      </div>
      {isAdmin && (
        <button
          className="btn-press mt-3 w-full rounded-2xl bg-amber-300 p-3 text-base font-black text-slate-950"
          onClick={() => socket.emit('player:admin-reveal')}
        >
          Reveal Now
        </button>
      )}
    </section>
  );
}

function PlayerResult({ state, selected, meCorrect, points, onReady, isAdmin, shuffleOrder, eliminated }: { state: PublicGameState; selected: number | null; meCorrect: boolean; points: number; onReady: () => void; isAdmin: boolean; shuffleOrder: number[]; eliminated: boolean }) {
  const [ready, setReady] = useState(false);
  const connectedCount = state.players.filter((p) => p.connected).length;

  const options = state.currentQuestion!.options;
  const order = shuffleOrder.length === options.length ? shuffleOrder : options.map((_, i) => i);
  const displayOptions = order.map(i => options[i]);
  const selectedDisplay = selected != null ? order.indexOf(selected) : null;
  const correctDisplay = order.indexOf(state.reveal!.correctIndex);

  const handleReady = () => {
    if (ready) return;
    setReady(true);
    onReady();
  };

  return (
    <section>
      <h1 className={`mb-4 text-center text-3xl font-black ${meCorrect ? 'text-emerald-200' : 'text-red-200'}`}>
        {eliminated ? "You're out!" : meCorrect ? `Correct +${points}` : points < 0 ? `Wrong ${points}` : 'Not this time'}
      </h1>
      <AnswerGrid options={displayOptions} selectedIndex={selectedDisplay} correctIndex={correctDisplay} disabled />
      {state.teamLeaderboard && <div className="mt-4"><TeamLeaderboardCard teams={state.teamLeaderboard} /></div>}
      {!ready ? (
        <button
          className="btn-press mt-6 w-full rounded-[1.75rem] bg-emerald-400 p-4 text-lg font-black text-slate-950 shadow-game"
          onClick={handleReady}
        >
          Ready!
        </button>
      ) : (
        <p className="mt-6 rounded-2xl bg-white/15 p-4 text-center text-lg font-black">
          Waiting… {state.readyCount}/{connectedCount} ready
        </p>
      )}
      {isAdmin && (
        <button
          className="btn-press mt-3 w-full rounded-2xl bg-amber-300 p-3 text-base font-black text-slate-950"
          onClick={() => socket.emit('player:admin-next')}
        >
          Force Next Round
        </button>
      )}
      <Leaderboard players={state.leaderboard} compact />
    </section>
  );
}
