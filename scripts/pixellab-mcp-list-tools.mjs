import { spawn } from 'node:child_process';

const token = process.env.PIXELLAB_API_TOKEN;
if (!token) throw new Error('PIXELLAB_API_TOKEN is not set.');

const child = spawn('npx', [
  '-y',
  'mcp-remote@latest',
  'https://api.pixellab.ai/mcp',
  '--transport',
  'http-only',
  '--header',
  `Authorization:Bearer ${token}`,
], {
  stdio: ['pipe', 'pipe', 'pipe'],
  shell: process.platform === 'win32',
});

let nextId = 1;
const pending = new Map();
let buffer = '';

function send(method, params) {
  const id = nextId++;
  child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    setTimeout(() => reject(new Error(`Timed out waiting for ${method}`)), 30000);
  });
}

child.stdout.on('data', (chunk) => {
  buffer += chunk.toString();
  const lines = buffer.split(/\r?\n/);
  buffer = lines.pop() ?? '';
  for (const line of lines) {
    if (!line.trim().startsWith('{')) continue;
    const msg = JSON.parse(line);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  }
});

child.stderr.on('data', (chunk) => {
  const text = chunk.toString();
  if (!text.includes('Press Ctrl+C')) process.stderr.write(text);
});

try {
  await send('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'local-wifi-trivia-builder', version: '1.0.0' },
  });
  child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
  const tools = await send('tools/list', {});
  console.log(JSON.stringify(tools, null, 2));
} finally {
  child.kill();
}
