import { promises as fs } from 'node:fs';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const token = process.env.PIXELLAB_API_TOKEN;
if (!token) throw new Error('PIXELLAB_API_TOKEN is not set.');

const workspace = process.cwd();
const manifestPath = path.join(workspace, 'public', 'assets', 'ui', 'pixellab-manifest.json');

const assets = [
  {
    key: 'host-lobby-background',
    tool: 'create_map_object',
    getTool: 'get_map_object',
    idField: 'object_id',
    output: 'public/assets/ui/backgrounds/host-lobby.png',
    args: {
      description: 'pixel art rectangular host lobby background, colorful party trivia stage, confetti, bright glossy mobile game UI, readable empty center, no text',
      width: 400,
      height: 240,
      view: 'side',
      outline: 'lineless',
      shading: 'medium shading',
      detail: 'high detail',
    },
  },
  {
    key: 'player-lobby-background',
    tool: 'create_map_object',
    getTool: 'get_map_object',
    idField: 'object_id',
    output: 'public/assets/ui/backgrounds/player-lobby.png',
    args: {
      description: 'pixel art rectangular mobile player lobby background, colorful friendly trivia party gradient, confetti, readable center area, no text',
      width: 240,
      height: 400,
      view: 'side',
      outline: 'lineless',
      shading: 'medium shading',
      detail: 'high detail',
    },
  },
  {
    key: 'final-results-background',
    tool: 'create_map_object',
    getTool: 'get_map_object',
    idField: 'object_id',
    output: 'public/assets/ui/backgrounds/final-results.png',
    args: {
      description: 'pixel art rectangular final results celebration background, colorful party trivia stage, confetti, winner energy, readable center, no text',
      width: 400,
      height: 260,
      view: 'side',
      outline: 'lineless',
      shading: 'medium shading',
      detail: 'high detail',
    },
  },
  {
    key: 'timer-icon',
    tool: 'create_map_object',
    getTool: 'get_map_object',
    idField: 'object_id',
    output: 'public/assets/ui/icons/timer.png',
    args: {
      description: 'pixel art stopwatch timer icon, bold readable silhouette, colorful party trivia game UI, glossy highlight, high contrast, transparent background',
      width: 96,
      height: 96,
      view: 'side',
      outline: 'single color outline',
      shading: 'medium shading',
      detail: 'medium detail',
    },
  },
  {
    key: 'winner-crown',
    tool: 'create_map_object',
    getTool: 'get_map_object',
    idField: 'object_id',
    output: 'public/assets/ui/icons/winner-crown.png',
    args: {
      description: 'pixel art golden winner crown icon, celebratory trivia game reward, glossy 3D shading, high contrast, transparent background',
      width: 128,
      height: 128,
      view: 'side',
      outline: 'single color outline',
      shading: 'medium shading',
      detail: 'high detail',
    },
  },
  {
    key: 'trivia-logo',
    tool: 'create_map_object',
    getTool: 'get_map_object',
    idField: 'object_id',
    output: 'public/assets/ui/logo/trivia-logo.png',
    args: {
      description: 'pixel art app logo icon for local wifi trivia, quiz speech bubble with lightning bolt, colorful party game style, glossy, no words, transparent background',
      width: 192,
      height: 192,
      view: 'side',
      outline: 'single color outline',
      shading: 'medium shading',
      detail: 'high detail',
    },
  },
  {
    key: 'room-code-panel',
    tool: 'create_map_object',
    getTool: 'get_map_object',
    idField: 'object_id',
    output: 'public/assets/ui/panels/room-code-panel.png',
    args: {
      description: 'pixel art rounded rectangular room code display panel, colorful party trivia UI, glossy 3D border, empty readable center, transparent background',
      width: 400,
      height: 320,
      view: 'side',
      outline: 'single color outline',
      shading: 'medium shading',
      detail: 'medium detail',
    },
  },
  {
    key: 'qr-code-frame',
    tool: 'create_map_object',
    getTool: 'get_map_object',
    idField: 'object_id',
    output: 'public/assets/ui/panels/qr-code-frame.png',
    args: {
      description: 'pixel art square QR code frame, colorful glossy border, white empty center safe area, party trivia game UI, transparent background',
      width: 320,
      height: 320,
      view: 'side',
      outline: 'single color outline',
      shading: 'medium shading',
      detail: 'medium detail',
    },
  },
  {
    key: 'leaderboard-panel',
    tool: 'create_map_object',
    getTool: 'get_map_object',
    idField: 'object_id',
    output: 'public/assets/ui/panels/leaderboard-panel.png',
    args: {
      description: 'pixel art leaderboard panel, tall rounded glossy game UI board, colorful party trivia style, empty readable center, transparent background',
      width: 360,
      height: 400,
      view: 'side',
      outline: 'single color outline',
      shading: 'medium shading',
      detail: 'medium detail',
    },
  },
  {
    key: 'player-name-badge',
    tool: 'create_map_object',
    getTool: 'get_map_object',
    idField: 'object_id',
    output: 'public/assets/ui/panels/player-name-badge.png',
    args: {
      description: 'pixel art rounded pill player name badge, bright cyan glossy game UI, empty center area, transparent background',
      width: 256,
      height: 96,
      view: 'side',
      outline: 'single color outline',
      shading: 'medium shading',
      detail: 'medium detail',
    },
  },
  {
    key: 'score-badge',
    tool: 'create_map_object',
    getTool: 'get_map_object',
    idField: 'object_id',
    output: 'public/assets/ui/panels/score-badge.png',
    args: {
      description: 'pixel art rounded pill score badge, golden yellow glossy game UI, empty readable center, transparent background',
      width: 220,
      height: 96,
      view: 'side',
      outline: 'single color outline',
      shading: 'medium shading',
      detail: 'medium detail',
    },
  },
  ...[
    ['answer-red', 'red'],
    ['answer-blue', 'blue'],
    ['answer-yellow', 'yellow'],
    ['answer-green', 'green'],
    ['answer-correct', 'green correct answer state with subtle check mark'],
    ['answer-wrong', 'red wrong answer state with subtle X mark'],
    ['answer-locked', 'gray blue disabled locked answer state'],
  ].map(([key, color]) => ({
    key,
    tool: 'create_map_object',
    getTool: 'get_map_object',
    idField: 'object_id',
    output: `public/assets/ui/buttons/${key}.png`,
    args: {
      description: `pixel art large rounded rectangular ${color} answer button, colorful party trivia mobile game UI, glossy slight 3D, high contrast border, empty center, transparent background`,
      width: 400,
      height: 160,
      view: 'side',
      outline: 'single color outline',
      shading: 'medium shading',
      detail: 'medium detail',
    },
  })),
];

function extractJson(result) {
  const content = result?.content ?? [];
  for (const item of content) {
    if (item.type === 'text') {
      const text = item.text.trim();
      const firstJson = text.match(/\{[\s\S]*\}/);
      if (firstJson) {
        try {
          return JSON.parse(firstJson[0]);
        } catch {}
      }
    }
  }
  return result;
}

function findId(result, idField) {
  const json = extractJson(result);
  const direct = json?.[idField] ?? json?.id ?? json?.object_id ?? json?.tile_id;
  if (direct) return direct;
  const text = JSON.stringify(result);
  const match = text.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  return match?.[0];
}

function findDownloadUrl(result) {
  const text = JSON.stringify(result);
  const urls = [...text.matchAll(/https?:\\?\/\\?\/[^"\\\s]+/g)].map((match) => match[0].replaceAll('\\/', '/'));
  return urls.find((url) => /\.(png|webp|zip)(\?|$)/i.test(url)) ?? urls[0];
}

async function download(url, output) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed ${response.status}: ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const target = path.join(workspace, output);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, bytes);
  return { output, bytes: bytes.length };
}

async function main() {
  const client = new Client({ name: 'local-wifi-trivia-asset-generator', version: '1.0.0' });
  const transport = new StreamableHTTPClientTransport(new URL('https://api.pixellab.ai/mcp'), {
    requestInit: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
  let manifest = [];
  try {
    manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  } catch {}
  try {
    await client.connect(transport);
    for (const asset of assets) {
      let item = manifest.find((candidate) => candidate.key === asset.key);
      if (item?.status === 'downloaded') {
        console.log(`Already downloaded ${asset.key}`);
        continue;
      }
      if (!item || item.status === 'failed') {
        console.log(`Queueing ${asset.key}`);
        const createResult = await client.callTool({ name: asset.tool, arguments: asset.args }, undefined, { timeout: 120000 });
        const id = findId(createResult, asset.idField);
        if (!id) throw new Error(`No id returned for ${asset.key}: ${JSON.stringify(createResult)}`);
        item = { key: asset.key, id, output: asset.output, status: 'queued' };
        manifest = manifest.filter((candidate) => candidate.key !== asset.key);
        manifest.push(item);
        await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
      } else {
        console.log(`Polling ${asset.key}`);
      }

      const deadline = Date.now() + 8 * 60 * 1000;
      while (Date.now() < deadline && item.status !== 'downloaded') {
        const status = await client.callTool({ name: asset.getTool, arguments: { object_id: item.id } }, undefined, { timeout: 120000 });
        const text = JSON.stringify(status);
        if (/failed/i.test(text)) {
          item.status = 'failed';
          item.raw = status;
          break;
        }
        const url = findDownloadUrl(status);
        if (url && /completed|image|download|storage/i.test(text)) {
          const downloaded = await download(url, item.output);
          item.status = 'downloaded';
          item.url = url;
          item.bytes = downloaded.bytes;
          console.log(`Saved ${item.output}`);
          break;
        }
        item.status = 'processing';
        await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
        await new Promise((resolve) => setTimeout(resolve, 15000));
      }
      await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
    }
  } finally {
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
    await client.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
