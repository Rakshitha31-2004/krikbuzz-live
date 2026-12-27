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

From `client`: `npm run lint` and `npm run build`. For a two-service deployment, host the Node server on a persistent Node platform with a persistent disk and set `CLIENT_ORIGIN` to the deployed client origin. Deploy the Vite client as a static site and set `VITE_API_URL` to the server's public origin before building. Keep both services available for the submitted link. The JSON file store is suitable only for this small demo, not production-scale multi-instance use.

## Demo limitations

Scores and ball outcomes are generated sample data, not a real cricket feed. Demo sign-in is not production authentication. Leaderboard points are participation points, not verified match-prediction accuracy. Configure Gemini for model-based Q&A/moderation; otherwise the app clearly falls back to local demo behavior.
