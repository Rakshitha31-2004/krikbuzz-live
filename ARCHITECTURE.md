# KrikBuzz Live architecture

## Services

- **React/Vite client**: `client/src/LiveDemo.jsx` renders the demo scoreboard, last-ball feed, predictions, participation leaderboard, chat, and Ask the Match.
- **Express API**: `server/index.js` serves the demo match snapshot, ball history, demo-name sign-in, chat, predictions, leaderboard, and Q&A endpoints.
- **Socket.IO hub**: broadcasts `ball:new`, `chat:new`, and `predictions:update`. On connect, clients receive `match:snapshot`; clients send their last seen ball sequence and receive `balls:catchup` when deliveries were missed.
- **Simulator**: the server emits a generated delivery every three seconds, advancing innings and looping the demo match.
- **Persistence**: JSON file store at `server/data/store.json` persists match state, ball history, users, predictions, and chat on a single server instance.
- **AI**: when `GEMINI_API_KEY` exists, the server uses Gemini for match questions and chat moderation. With no key, a score-aware fallback answers basic questions and a basic word filter moderates chat.

## Local data flow

1. Client loads `GET /api/matches/demo` and `GET /api/chat/demo`.
2. Socket connects and receives a snapshot plus missed balls after its saved sequence.
3. Simulator persists each generated delivery, updates match totals, then broadcasts it to connected clients.
4. Demo sign-in issues an in-memory bearer token. Authenticated requests can submit a prediction or chat message; those records are persisted and broadcast.
5. Ask the Match sends the question to the server, which uses Gemini if configured, otherwise the local fallback.

## Production caveats

This is a time-boxed single-instance demo. The file store is not safe for multiple replicas and may be ephemeral on common free hosting. Use a persistent disk for evaluation availability; use a database, real authentication, rate limiting, and a licensed cricket feed before production. API keys stay server-side. The client must be built with `VITE_API_URL` set to the API's public URL, and the server must allow the deployed client origin using `CLIENT_ORIGIN`.
