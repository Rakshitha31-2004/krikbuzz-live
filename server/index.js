import cors from 'cors'
import express from 'express'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'

const here = dirname(fileURLToPath(import.meta.url))
const dataFile = join(here, 'data', 'store.json')
const clientDist = join(here, '..', 'client', 'dist')
const port = Number(process.env.PORT || 3001)
const clientOrigins = process.env.CLIENT_ORIGIN?.split(',') || true
const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: { origin: clientOrigins, methods: ['GET', 'POST'] },
})
const tokens = new Map()

const initialStore = () => ({
  match: {
    id: 'demo', status: 'LIVE', format: 'T20 · DEMO MATCH', innings: 1,
    batting: 'India', bowling: 'Australia', runs: 76, wickets: 2, balls: 52,
    target: null, updatedAt: new Date().toISOString(),
  },
  balls: [], users: [], predictions: [], chat: [],
})

mkdirSync(dirname(dataFile), { recursive: true })
let store = initialStore()
if (existsSync(dataFile)) {
  try { store = { ...store, ...JSON.parse(readFileSync(dataFile, 'utf8')) } } catch { /* start with fresh demo state */ }
}
const persist = () => writeFileSync(dataFile, JSON.stringify(store, null, 2))
const json = (res, value) => res.json(value)
const safeUser = (user) => ({ id: user.id, name: user.name })

app.use(cors({ origin: clientOrigins }))
app.use(express.json({ limit: '16kb' }))
app.get('/api/health', (_req, res) => json(res, { ok: true, matchId: 'demo', socket: 'ready' }))

app.post('/api/auth/demo', (req, res) => {
  const name = String(req.body?.name || 'Cricket fan').trim().slice(0, 24) || 'Cricket fan'
  let user = store.users.find((item) => item.name.toLowerCase() === name.toLowerCase())
  if (!user) {
    user = { id: randomUUID(), name, createdAt: new Date().toISOString() }
    store.users.push(user)
    persist()
  }
  const token = randomUUID()
  tokens.set(token, user.id)
  json(res, { token, user: safeUser(user) })
})

const authenticated = (req, res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
  const userId = token && tokens.get(token)
  const user = store.users.find((item) => item.id === userId)
  if (!user) return res.status(401).json({ error: 'Sign in to the demo first.' })
  req.user = user
  next()
}

const currentSnapshot = () => ({
  match: store.match,
  balls: store.balls.slice(-40),
  prediction: predictionSummary(),
  leaderboard: leaderboard(),
})

app.get('/api/matches/demo', (_req, res) => json(res, currentSnapshot()))
app.get('/api/matches/demo/balls', (req, res) => {
  const after = Number(req.query.after || 0)
  json(res, { balls: store.balls.filter((ball) => ball.sequence > after), latestSequence: store.balls.at(-1)?.sequence || 0 })
})
app.get('/api/chat/demo', (_req, res) => json(res, { messages: store.chat.slice(-60) }))
app.post('/api/chat/demo', authenticated, async (req, res) => {
  const text = String(req.body?.text || '').trim().slice(0, 240)
  if (!text) return res.status(400).json({ error: 'Write a message first.' })
  if (await isUnsafe(text)) return res.status(422).json({ error: 'That message was blocked by demo moderation.' })
  const message = { id: randomUUID(), user: safeUser(req.user), text, createdAt: new Date().toISOString() }
  store.chat.push(message)
  store.chat = store.chat.slice(-300)
  persist()
  io.emit('chat:new', message)
  json(res, { message })
})
app.get('/api/predictions/demo', (_req, res) => json(res, predictionSummary()))
app.post('/api/predictions/demo', authenticated, (req, res) => {
  const pick = String(req.body?.pick || '').toUpperCase()
  if (!['INDIA', 'AUSTRALIA'].includes(pick)) return res.status(400).json({ error: 'Pick India or Australia.' })
  const old = store.predictions.find((item) => item.userId === req.user.id)
  if (old) { old.pick = pick; old.updatedAt = new Date().toISOString() }
  else store.predictions.push({ userId: req.user.id, userName: req.user.name, pick, points: 10, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
  persist()
  const result = predictionSummary()
  io.emit('predictions:update', result)
  json(res, { ...result, yourPick: pick })
})
app.get('/api/leaderboard/demo', (_req, res) => json(res, { leaderboard: leaderboard() }))

app.post('/api/ask', async (req, res) => {
  const question = String(req.body?.question || '').trim().slice(0, 400)
  if (question.length < 3) return res.status(400).json({ error: 'Ask a little more about the match.' })
  const answer = await answerQuestion(question)
  json(res, { answer, mode: process.env.GEMINI_API_KEY ? 'gemini' : 'demo-fallback' })
})

function predictionSummary() {
  const india = store.predictions.filter((item) => item.pick === 'INDIA').length
  const australia = store.predictions.filter((item) => item.pick === 'AUSTRALIA').length
  return { total: store.predictions.length, votes: { INDIA: india, AUSTRALIA: australia }, yourPickByUser: Object.fromEntries(store.predictions.map((item) => [item.userId, item.pick])) }
}
function leaderboard() {
  return store.predictions
    .map((item) => ({ name: item.userName, points: item.points || 10, pick: item.pick }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
    .slice(0, 10)
}

async function gemini(prompt) {
  if (!process.env.GEMINI_API_KEY) return null
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash'
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 180, temperature: 0.6 } }),
    })
    if (!response.ok) return null
    const data = await response.json()
    return data.candidates?.[0]?.content?.parts?.map((part) => part.text).join('').trim() || null
  } catch { return null }
}
async function answerQuestion(question) {
  const match = store.match
  const prompt = `You are KrikBuzz's friendly cricket match assistant. Be concise, do not invent facts, and say when data is unavailable. Current DEMO match: ${match.batting} ${match.runs}/${match.wickets} after ${Math.floor(match.balls / 6)}.${match.balls % 6} overs, innings ${match.innings}${match.target ? `, target ${match.target}` : ''}. Fan asks: ${question}`
  const ai = await gemini(prompt)
  if (ai) return ai
  const over = `${Math.floor(match.balls / 6)}.${match.balls % 6}`
  if (/score|run|wicket|over|match|who/i.test(question)) return `Demo match update: ${match.batting} are ${match.runs}/${match.wickets} after ${over} overs in innings ${match.innings}${match.target ? ` (target ${match.target})` : ''}. Ask me again as the simulator sends more balls.`
  return 'I can answer questions about the current demo score. Try asking “What is the score?” or “How many wickets have fallen?”'
}
async function isUnsafe(text) {
  const verdict = await gemini(`Moderate this cricket fan chat message. Return exactly SAFE or BLOCK. Block abusive, threatening, sexually explicit or hateful content. Text: ${text}`)
  if (verdict) return /BLOCK/i.test(verdict)
  return /\b(fuck|shit|bitch|cunt|kill yourself)\b/i.test(text)
}

const outcomes = [0, 1, 0, 4, 1, 2, 0, 6, 1, 'W', 0, 2, 1, 4, 0, 1, 3, 0, 2, 1]
let ballIndex = store.balls.at(-1)?.sequence || 0
const createBall = () => {
  const outcome = outcomes[ballIndex % outcomes.length]
  const before = store.match
  const wicket = outcome === 'W'
  const runs = wicket ? 0 : outcome
  const nextBalls = before.balls + 1
  const nextWickets = before.wickets + Number(wicket)
  const label = wicket ? 'WICKET!' : runs === 0 ? 'Dot ball' : runs === 4 ? 'FOUR!' : runs === 6 ? 'SIX!' : `${runs} run${runs === 1 ? '' : 's'}`
  const ball = {
    id: randomUUID(), sequence: ++ballIndex, innings: before.innings,
    over: `${Math.floor(before.balls / 6)}.${before.balls % 6 + 1}`,
    batting: before.batting, result: wicket ? 'W' : String(runs), runs, wicket,
    commentary: wicket ? 'The batter is beaten — a wicket for the bowling side!' : runs === 4 ? 'Cracked away to the boundary. That races away for four!' : runs === 6 ? 'Up, up, and over the rope! Maximum!' : runs === 0 ? 'Tight line, no run. The fielding side keeps it tidy.' : `Good running between the wickets — ${runs} taken.`,
    label, createdAt: new Date().toISOString(),
  }
  store.balls.push(ball)
  store.balls = store.balls.slice(-500)
  store.match = { ...before, runs: before.runs + runs, wickets: nextWickets, balls: nextBalls, updatedAt: ball.createdAt }
  const inningsOver = nextBalls >= 120 || nextWickets >= 10
  if (inningsOver && before.innings === 1) {
    store.match = { ...store.match, innings: 2, batting: before.bowling, bowling: before.batting, target: store.match.runs + 1, runs: 0, wickets: 0, balls: 0 }
    ball.inningsBreak = true
  } else if (inningsOver) {
    store.match = { ...initialStore().match, updatedAt: ball.createdAt }
    ball.matchReset = true
  }
  persist()
  io.emit('ball:new', { ball, match: store.match, prediction: predictionSummary(), leaderboard: leaderboard() })
  if (process.env.GEMINI_API_KEY) {
    gemini(`Write one short, original cricket commentary sentence for this demo delivery. The result was ${ball.label}; current score is ${store.match.batting} ${store.match.runs}/${store.match.wickets}. Do not add facts not given.`)
      .then((commentary) => {
        if (!commentary) return
        ball.commentary = commentary.slice(0, 220)
        persist()
        io.emit('ball:commentary', { sequence: ball.sequence, commentary: ball.commentary })
      })
      .catch(() => {})
  }
}

io.on('connection', (socket) => {
  const after = Number(socket.handshake.auth?.after || 0)
  socket.emit('match:snapshot', currentSnapshot())
  const missed = store.balls.filter((ball) => ball.sequence > after)
  if (after > 0 && missed.length) socket.emit('balls:catchup', missed)
})

app.use(express.static(clientDist))
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'API route not found.' })
  res.sendFile(join(clientDist, 'index.html'), (error) => {
    if (error && !res.headersSent) res.status(error.statusCode || 500).send('Frontend build is missing.')
  })
})

httpServer.listen(port, () => {
  console.log(`KrikBuzz API + Socket.IO listening on http://localhost:${port}`)
  setInterval(createBall, 3000)
})
