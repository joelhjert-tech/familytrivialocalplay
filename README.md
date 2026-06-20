# Local WiFi Trivia

A local Kahoot-style multiplayer trivia web app. One host creates a room on a computer or phone. Players join from their phone browsers while connected to the same WiFi network.

## Stack

- Node.js
- Express
- Socket.IO
- React
- Vite
- TypeScript
- Tailwind CSS
- JSON question packs

## Setup

Install dependencies:

```powershell
npm install
```

Run the app:

```powershell
npm run dev
```

Open the host screen:

```text
http://localhost:5173/host
```

The backend runs on port `3001`. The frontend runs on port `5173`.

## Find Your Local IP Address

On Windows PowerShell:

```powershell
ipconfig
```

Look for the IPv4 address under your WiFi adapter, for example:

```text
192.168.1.42
```

Players should open:

```text
http://192.168.1.42:5173/join
```

The host lobby also displays a QR code and direct join URL.

## How To Play

1. Host opens `/host`.
2. Host selects a question pack and creates a room.
3. Players scan the QR code or open the join URL.
4. Players enter their name and room code.
5. Host starts the game.
6. Players answer on their phones.
7. Host screen shows timer, reveal, answer stats, leaderboard, and final results.

## Game Rules

- Each question supports 2 to 4 answer options.
- The host server is authoritative.
- Players cannot answer after time expires.
- Duplicate connected names are blocked per room.
- Reconnect is attempted using the browser's saved player id.
- Correct answers score between 500 and 1000 points depending on speed.
- Wrong or missing answers score 0.

Score formula is in:

```text
server/gameManager.ts
```

## Question Packs

Question packs are stored as JSON files:

```text
data/question-packs/
```

Included example:

```text
data/question-packs/general.json
```

Copyable template:

```text
data/question-packs/template.json
```

Detailed question-writing guide:

```text
QUESTION_TEMPLATE.md
```

ChatGPT prompt template for picture-based questions:

```text
CHATGPT_PICTURE_QUESTIONS_TEMPLATE.md
```

Format:

```json
{
  "id": "general",
  "title": "General Party Trivia",
  "description": "A sample pack",
  "questions": [
    {
      "question": "What planet is known as the Red Planet?",
      "options": ["Earth", "Mars", "Venus", "Jupiter"],
      "correctIndex": 1,
      "category": "Space",
      "difficulty": "Easy",
      "timeLimit": 20,
      "image": "/assets/questions/mars.png"
    }
  ]
}
```

Use `/packs` to add, edit, delete, load, and save question packs.

## UI Assets

The app references all UI art through stable paths under `public/assets/ui/`. PixelLab-generated PNG assets are active in `src/lib/assets.ts`; fallback SVG assets remain beside them for easy rollback or replacement.

PixelLab prompts are documented in:

```text
PIXELLAB_PROMPTS.md
```

## PixelLab MCP Setup

Codex reads MCP configuration from `~/.codex/config.toml` or from a trusted project-scoped `.codex/config.toml`.

This project includes:

```text
.codex/config.toml
```

It uses the native Codex Streamable HTTP MCP format:

```toml
[mcp_servers.pixellab]
url = "https://api.pixellab.ai/mcp"
bearer_token_env_var = "PIXELLAB_API_TOKEN"
startup_timeout_sec = 20
tool_timeout_sec = 180
enabled = true
```

Set your token in the environment before starting Codex:

```powershell
$env:PIXELLAB_API_TOKEN="your_pixellab_token_here"
```

Then restart Codex in this trusted project. In the Codex TUI you can run `/mcp` to confirm `pixellab` is active.

Do not commit real PixelLab tokens. `.env` is ignored, and `.env.example` only contains a placeholder.

Generated PixelLab PNG asset paths:

- `public/assets/ui/logo/trivia-logo.png`
- `public/assets/ui/backgrounds/host-lobby.png`
- `public/assets/ui/backgrounds/player-lobby.png`
- `public/assets/ui/backgrounds/final-results.png`
- `public/assets/ui/buttons/answer-red.png`
- `public/assets/ui/buttons/answer-blue.png`
- `public/assets/ui/buttons/answer-yellow.png`
- `public/assets/ui/buttons/answer-green.png`
- `public/assets/ui/buttons/answer-correct.png`
- `public/assets/ui/buttons/answer-wrong.png`
- `public/assets/ui/buttons/answer-locked.png`
- `public/assets/ui/icons/timer.png`
- `public/assets/ui/icons/winner-crown.png`
- `public/assets/ui/panels/room-code-panel.png`
- `public/assets/ui/panels/qr-code-frame.png`
- `public/assets/ui/panels/leaderboard-panel.png`
- `public/assets/ui/panels/player-name-badge.png`
- `public/assets/ui/panels/score-badge.png`
- `public/assets/ui/pixellab-manifest.json`

Question images should go here:

```text
public/assets/questions/
```

Then reference them in JSON as:

```text
/assets/questions/image-name.png
```

## Notes

- All players must be on the same WiFi network.
- Firewall prompts may appear the first time Node.js accepts local connections. Allow private network access.
- This prototype uses in-memory rooms. Restarting the server clears active games.
- No accounts or external database are required.
