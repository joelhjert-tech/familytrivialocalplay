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
await waitFor(host, 'connect');

const created = await emitWithAck(host, 'host:create', { packId: 'famous-monuments', origin: 'http://localhost:5173' });
if (!created.ok) throw new Error(created.error);

host.emit('host:start');
let state = await waitFor(host, 'game:state');
while (state.phase !== 'question') state = await waitFor(host, 'game:state');

host.emit('host:reveal');
state = await waitFor(host, 'game:state');
while (state.phase !== 'reveal') state = await waitFor(host, 'game:state');

host.close();
console.log(JSON.stringify({
  ok: true,
  phase: state.phase,
  players: state.players.length,
  question: state.currentQuestion?.question,
  correctIndex: state.reveal?.correctIndex
}, null, 2));
