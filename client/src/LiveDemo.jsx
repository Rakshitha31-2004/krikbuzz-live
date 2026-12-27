import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { Activity, Bot, Check, CircleHelp, MessageCircle, Send, Sparkles, Wifi, WifiOff } from 'lucide-react'
import './LiveDemo.css'

const API = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3001' : window.location.origin)
const savedUser = () => {
  try { return JSON.parse(localStorage.getItem('krikbuzz-user') || 'null') } catch { return null }
}
const formatOvers = (balls = 0) => `${Math.floor(balls / 6)}.${balls % 6}`

export default function LiveDemo() {
  const [snapshot, setSnapshot] = useState(null)
  const [connected, setConnected] = useState(false)
  const [user, setUser] = useState(savedUser)
  const [name, setName] = useState(savedUser()?.name || 'Rakshitha')
  const [chat, setChat] = useState([])
  const [message, setMessage] = useState('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const chatEnd = useRef(null)
  const token = user?.token

  useEffect(() => {
    let alive = true
    const load = async () => {
      try {
        const response = await fetch(`${API}/api/matches/demo`)
        if (!response.ok) throw new Error('API unavailable')
        const data = await response.json()
        if (alive) setSnapshot(data)
        const chatResponse = await fetch(`${API}/api/chat/demo`)
        const chatData = await chatResponse.json()
        if (alive) setChat(chatData.messages || [])
      } catch {
        if (alive) setError('Start the API server to connect to the live demo.')
      }
    }
    load()
    return () => { alive = false }
  }, [])

  useEffect(() => {
    const socket = io(API, { transports: ['websocket', 'polling'], auth: { after: Number(localStorage.getItem('krikbuzz-last-sequence') || 0) } })
    socket.on('connect', () => { setConnected(true); setError('') })
    socket.on('disconnect', () => setConnected(false))
    socket.on('connect_error', () => { setConnected(false); setError('Waiting for the live server…') })
    socket.on('match:snapshot', (data) => {
      setSnapshot((previous) => ({ ...previous, ...data }))
    })
    socket.on('balls:catchup', (balls) => {
      setSnapshot((previous) => {
        if (!previous) return previous
        const existing = new Set((previous.balls || []).map((ball) => ball.sequence))
        const additions = balls.filter((ball) => !existing.has(ball.sequence))
        return { ...previous, balls: [...(previous.balls || []), ...additions].slice(-40) }
      })
      if (balls.length) localStorage.setItem('krikbuzz-last-sequence', String(balls.at(-1).sequence))
    })
    socket.on('ball:new', (data) => {
      setSnapshot((previous) => {
        const existing = new Set((previous?.balls || []).map((ball) => ball.sequence))
        const balls = existing.has(data.ball.sequence) ? previous.balls : [...(previous?.balls || []), data.ball].slice(-40)
        return { ...previous, ...data, balls }
      })
      localStorage.setItem('krikbuzz-last-sequence', String(data.ball.sequence))
    })
    socket.on('ball:commentary', ({ sequence, commentary }) => {
      setSnapshot((previous) => previous ? ({ ...previous, balls: (previous.balls || []).map((ball) => ball.sequence === sequence ? { ...ball, commentary } : ball) }) : previous)
    })
    socket.on('predictions:update', (prediction) => setSnapshot((previous) => ({ ...previous, prediction })))
    socket.on('chat:new', (newMessage) => setChat((previous) => [...previous, newMessage].slice(-60)))
    return () => socket.disconnect()
  }, [])

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [chat])

  const signIn = async (event) => {
    event.preventDefault()
    setBusy(true); setError('')
    try {
      const response = await fetch(`${API}/api/auth/demo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      const nextUser = { ...data.user, token: data.token }
      localStorage.setItem('krikbuzz-user', JSON.stringify(nextUser))
      setUser(nextUser)
    } catch (issue) { setError(issue.message || 'Could not sign in.') }
    finally { setBusy(false) }
  }

  const sendMessage = async (event) => {
    event.preventDefault()
    if (!message.trim() || !token) return
    setBusy(true); setError('')
    try {
      const response = await fetch(`${API}/api/chat/demo`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ text: message }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setChat((previous) => previous.some((item) => item.id === data.message.id) ? previous : [...previous, data.message].slice(-60))
      setMessage('')
    } catch (issue) { setError(issue.message || 'Could not send message.') }
    finally { setBusy(false) }
  }

  const predict = async (pick) => {
    if (!token) { setError('Join the demo to save a prediction.'); return }
    setBusy(true); setError('')
    try {
      const response = await fetch(`${API}/api/predictions/demo`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ pick }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setSnapshot((previous) => ({ ...previous, prediction: data }))
    } catch (issue) { setError(issue.message || 'Could not save your pick.') }
    finally { setBusy(false) }
  }

  const ask = async (event) => {
    event.preventDefault()
    if (!question.trim()) return
    setAsking(true); setAnswer(''); setError('')
    try {
      const response = await fetch(`${API}/api/ask`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setAnswer(data.answer)
    } catch (issue) { setError(issue.message || 'Could not reach Ask the Match.') }
    finally { setAsking(false) }
  }

  const match = snapshot?.match
  const prediction = snapshot?.prediction
  const indiaVotes = prediction?.votes?.INDIA || 0
  const australiaVotes = prediction?.votes?.AUSTRALIA || 0
  const totalVotes = indiaVotes + australiaVotes
  const yourPick = user && prediction?.yourPickByUser?.[user.id]

  return (
    <section className="live-demo" aria-label="Live demo match centre">
      <div className="live-demo-heading">
        <div><span className="live-demo-kicker"><i /> LIVE DEMO · MATCH ID: DEMO</span><h2>Every ball. As it happens.</h2><p>A real-time match simulator — one new ball every three seconds.</p></div>
        <span className={`connection-badge ${connected ? 'is-connected' : ''}`}>{connected ? <Wifi size={14} /> : <WifiOff size={14} />}{connected ? 'Connected' : 'Connecting'}</span>
      </div>

      <div className="live-score-panel">
        <div className="live-score-top"><span>{match?.format || 'T20 · DEMO MATCH'}</span><span className="live-status"><i /> {match?.status || 'LIVE'}</span></div>
        <div className="live-score-main"><div className="score-team"><span className="score-team-mark">{match?.batting?.slice(0, 3).toUpperCase() || 'IND'}</span><div><strong>{match?.batting || 'India'}</strong><small>Batting · Innings {match?.innings || 1}</small></div></div><strong className="live-score-number">{match ? `${match.runs}/${match.wickets}` : '—/—'}<small> ({formatOvers(match?.balls)} ov)</small></strong></div>
        {match?.target && <div className="chase-note">Target: {match.target} runs</div>}
        <div className="live-score-bottom"><span><Activity size={13} /> {match?.bowling || 'Australia'} bowling</span><span>Updated {match?.updatedAt ? new Date(match.updatedAt).toLocaleTimeString() : 'waiting…'}</span></div>
      </div>

      <div className="live-demo-grid">
        <div className="demo-card ball-feed-card">
          <div className="demo-card-title"><div><Activity size={16} /><strong>Ball-by-ball</strong></div><span>Latest first</span></div>
          <div className="ball-feed" aria-live="polite">
            {[...(snapshot?.balls || [])].reverse().map((ball) => <article className="ball-item" key={ball.sequence}><span className={`ball-result ${ball.wicket ? 'ball-wicket' : ball.runs === 4 || ball.runs === 6 ? 'ball-boundary' : ''}`}>{ball.result}</span><div><strong>{ball.label}</strong><p>{ball.commentary}</p></div><small>{ball.over}</small></article>)}
            {!snapshot?.balls?.length && <p className="demo-placeholder">Waiting for the next delivery…</p>}
          </div>
          <div className="feed-footnote">Reconnect catch-up is enabled: missed deliveries are replayed.</div>
        </div>

        <div className="demo-side-column">
          <div className="demo-card prediction-card">
            <div className="demo-card-title"><div><Sparkles size={16} /><strong>Fan prediction</strong></div><span>{totalVotes} picks</span></div>
            <p>Who takes this demo match?</p>
            <div className="prediction-buttons"><button type="button" className={yourPick === 'INDIA' ? 'pick-selected' : ''} disabled={busy} onClick={() => predict('INDIA')}>🇮🇳 India {yourPick === 'INDIA' && <Check size={13} />}</button><button type="button" className={yourPick === 'AUSTRALIA' ? 'pick-selected' : ''} disabled={busy} onClick={() => predict('AUSTRALIA')}>🇦🇺 Australia {yourPick === 'AUSTRALIA' && <Check size={13} />}</button></div>
            <div className="vote-bars"><div><span>India <b>{indiaVotes}</b></span><i><em style={{ width: `${totalVotes ? indiaVotes / totalVotes * 100 : 50}%` }} /></i></div><div><span>Australia <b>{australiaVotes}</b></span><i><em style={{ width: `${totalVotes ? australiaVotes / totalVotes * 100 : 50}%` }} /></i></div></div>
          </div>

          <div className="demo-card leaderboard-card">
            <div className="demo-card-title"><div><Activity size={16} /><strong>Prediction leaderboard</strong></div><span>Top fans</span></div>
            {(snapshot?.leaderboard || []).slice(0, 4).map((fan, index) => <div className="leader-row" key={`${fan.name}-${index}`}><b>{String(index + 1).padStart(2, '0')}</b><span>{fan.name}</span><small>{fan.points} pts</small></div>)}
            {!snapshot?.leaderboard?.length && <p className="demo-placeholder">Make a pick to join the board.</p>}
          </div>

          <div className="demo-card ask-card">
            <div className="demo-card-title"><div><Bot size={16} /><strong>Ask the match</strong></div><span>AI assistant</span></div>
            <form className="ask-form" onSubmit={ask}><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="How many runs so far?" aria-label="Ask a question about the match" /><button disabled={asking} aria-label="Ask"><Send size={14} /></button></form>
            {asking && <p className="ask-answer">Thinking about the live score…</p>}{answer && <p className="ask-answer"><CircleHelp size={13} />{answer}</p>}
            <p className="ai-note">Uses Gemini when GEMINI_API_KEY is configured; otherwise gives a local demo answer.</p>
          </div>
        </div>

        <div className="demo-card chat-card">
          <div className="demo-card-title"><div><MessageCircle size={16} /><strong>Fan chat</strong></div><span>{connected ? 'Live' : 'Reconnecting'}</span></div>
          {!user ? <form className="join-form" onSubmit={signIn}><input value={name} onChange={(event) => setName(event.target.value)} maxLength={24} placeholder="Your name" aria-label="Your name" /><button disabled={busy}>Join chat</button></form> : <div className="joined-as">Joined as <b>{user.name}</b></div>}
          <div className="chat-messages" aria-live="polite">{chat.slice(-12).map((item) => <div className="chat-message" key={item.id}><span>{item.user?.name?.slice(0, 1).toUpperCase() || '?'}</span><p><b>{item.user?.name || 'Fan'}</b><br />{item.text}</p></div>)}{chat.length === 0 && <p className="demo-placeholder">Be the first to say something.</p>}<div ref={chatEnd} /></div>
          <form className="chat-form" onSubmit={sendMessage}><input value={message} onChange={(event) => setMessage(event.target.value)} placeholder={user ? 'Send a message…' : 'Join to chat'} maxLength={240} disabled={!user || busy} aria-label="Chat message" /><button disabled={!user || busy || !message.trim()} aria-label="Send chat message"><Send size={15} /></button></form>
        </div>
      </div>
      {error && <p className="live-demo-error" role="status">{error}</p>}
    </section>
  )
}
