import { io } from 'socket.io-client';

function waitFor(socket, event, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${event}`)), timeout);
    socket.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

function emitWithAck(socket, event, payload) {
  return new Promise((resolve) => socket.emit(event, payload, resolve));
}

const host = io('http://localhost:3001', { transports: ['websocket'] });
const player = io('http://localhost:3001', { transports: ['websocket'] });

await Promise.all([waitFor(host, 'connect'), waitFor(player, 'connect')]);

const created = await emitWithAck(host, 'host:create', { packId: 'general', origin: 'http://localhost:5173' });
if (!created.ok) throw new Error(created.error);

const roomCode = created.state.roomCode;
const joined = await emitWithAck(player, 'player:join', { roomCode, name: 'Smoke Test' });
if (!joined.ok) throw new Error(joined.error);

host.emit('host:start');
let state = await waitFor(player, 'game:state');
while (state.phase !== 'question') state = await waitFor(player, 'game:state');

player.emit('player:answer', { optionIndex: 0 });
await waitFor(player, 'answer:locked');
host.emit('host:reveal');
state = await waitFor(player, 'game:state');
while (state.phase !== 'reveal') state = await waitFor(player, 'game:state');

host.close();
player.close();

console.log(JSON.stringify({
  ok: true,
  roomCode,
  phase: state.phase,
  players: state.players.length,
  firstPlayerScore: state.players[0]?.score ?? 0,
}, null, 2));
