# KrikBuzz Live

A mobile-friendly cricket match centre demo with a continuously running ball simulator, live WebSocket updates, reconnect catch-up, fan predictions, a small leaderboard, fan chat, and a match Q&A assistant.

## Run locally

Requires Node.js 20.19+ (or 22.12+).

1. In `server`, run `npm install`, then `npm run dev`.
2. In `client`, run `npm install`, then `npm run dev`.
3. Open the Vite URL (usually `http://localhost:5173`). Keep both processes running.

The simulator is match `demo` and creates a delivery every 3 seconds. Fan chat and predictions use a demo-name sign-in; no password is requested. Server state is saved in `server/data/store.json`.

## Optional Gemini

Set `GEMINI_API_KEY` in the server environment to enable Gemini-powered match Q&A and chat moderation. Optionally set `GEMINI_MODEL` (defaults to `gemini-2.0-flash`). Without a key, Ask the Match uses a small local score-aware fallback and moderation uses a basic word filter. Never commit API keys.

## Production checks

From `client`, run `npm run lint` and `npm run build`. The repository includes `render.yaml` for a one-service demo deployment: in Render, choose **New → Blueprint**, connect this GitHub repository, and approve the `krikbuzz-live` service. Render reads the blueprint, builds the client, and starts the API/WebSocket server that also serves the client. The URL Render gives the service is the public live link.

The blueprint uses Render's free plan for a quick demo. Free instances can sleep and their local file storage is not durable, so this is not a guarantee of always-on service or persistent data through restarts. For those requirements, use an always-on plan with a persistent disk or move the store to a managed database. Configure `GEMINI_API_KEY` in Render's environment settings if you want model-backed answers, moderation, and commentary; do not commit the key.

## Demo limitations

Scores and ball outcomes are generated sample data, not a real cricket feed. Demo sign-in is not production authentication. Leaderboard points are participation points, not verified match-prediction accuracy. Configure Gemini for model-based Q&A/moderation; otherwise the app clearly falls back to local demo behavior.
