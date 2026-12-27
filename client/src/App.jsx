import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  Bell,
  Bookmark,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  Flame,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  Search,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import LiveDemo from './LiveDemo.jsx'
import './App.css'

const fixtures = [
  {
    id: 'ind-aus',
    status: 'LIVE',
    format: '2ND ODI · INNINGS 2',
    venue: 'Narendra Modi Stadium, Ahmedabad',
    time: 'Live now',
    teams: [
      { code: 'IND', name: 'India', score: '236/4', detail: '38.2 overs', color: 'blue' },
      { code: 'AUS', name: 'Australia', score: '247/10', detail: '49.1 overs', color: 'gold' },
    ],
    summary: 'India need 12 runs to win from 68 balls',
    progress: 78,
  },
  {
    id: 'mi-csk',
    status: 'UPCOMING',
    format: 'T20 · MATCH 24',
    venue: 'Wankhede Stadium, Mumbai',
    time: 'Today, 7:30 PM',
    teams: [
      { code: 'MI', name: 'Mumbai Indians', score: '—', detail: 'Playing XI soon', color: 'blue' },
      { code: 'CSK', name: 'Chennai Super Kings', score: '—', detail: 'Playing XI soon', color: 'gold' },
    ],
    summary: 'Toss at 7:00 PM · Mumbai, India',
    progress: 0,
  },
  {
    id: 'rcb-srh',
    status: 'UPCOMING',
    format: 'T20 · MATCH 25',
    venue: 'M. Chinnaswamy Stadium, Bengaluru',
    time: 'Tomorrow, 3:30 PM',
    teams: [
      { code: 'RCB', name: 'Royal Challengers Bengaluru', score: '—', detail: 'Playing XI soon', color: 'red' },
      { code: 'SRH', name: 'Sunrisers Hyderabad', score: '—', detail: 'Playing XI soon', color: 'orange' },
    ],
    summary: 'Toss at 3:00 PM · Bengaluru, India',
    progress: 0,
  },
  {
    id: 'rr-kkr',
    status: 'RESULT',
    format: 'T20 · MATCH 23',
    venue: 'Sawai Mansingh Stadium, Jaipur',
    time: 'Yesterday',
    teams: [
      { code: 'RR', name: 'Rajasthan Royals', score: '185/6', detail: '20 overs', color: 'pink' },
      { code: 'KKR', name: 'Kolkata Knight Riders', score: '172/9', detail: '20 overs', color: 'purple' },
    ],
    summary: 'Rajasthan Royals won by 13 runs',
    progress: 100,
  },
]

const standings = [
  { rank: 1, code: 'RR', name: 'Rajasthan Royals', played: 5, won: 4, points: 8, rate: '+0.871', color: 'pink' },
  { rank: 2, code: 'CSK', name: 'Chennai Super Kings', played: 5, won: 3, points: 6, rate: '+0.666', color: 'gold' },
  { rank: 3, code: 'KKR', name: 'Kolkata Knight Riders', played: 5, won: 3, points: 6, rate: '+0.320', color: 'purple' },
  { rank: 4, code: 'SRH', name: 'Sunrisers Hyderabad', played: 5, won: 3, points: 6, rate: '+0.197', color: 'orange' },
]

const stories = [
  { category: 'MATCH PREVIEW', title: 'Rivalry renewed: Mumbai welcome Chennai under the lights', time: '12 min ago', icon: Flame },
  { category: 'TEAM NEWS', title: 'What to watch as the playoff race starts to take shape', time: '1 hr ago', icon: Activity },
  { category: 'ANALYSIS', title: 'The numbers behind Rajasthan’s strong start this season', time: '3 hrs ago', icon: Sparkles },
]

const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Matches', icon: Activity },
  { label: 'Teams', icon: Users },
  { label: 'News', icon: Sparkles },
]

function App() {
  const [activeNav, setActiveNav] = useState('Overview')
  const [matchFilter, setMatchFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [favorites, setFavorites] = useState(['ind-aus'])
  const [subscribed, setSubscribed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const visibleMatches = useMemo(() => fixtures.filter((match) => {
    const matchesFilter = matchFilter === 'All'
      || (matchFilter === 'Live' && match.status === 'LIVE')
      || (matchFilter === 'Upcoming' && match.status === 'UPCOMING')
      || (matchFilter === 'Results' && match.status === 'RESULT')
    const matchesSearch = `${match.teams.map((team) => `${team.name} ${team.code}`).join(' ')} ${match.venue}`
      .toLowerCase()
      .includes(query.toLowerCase())
    return matchesFilter && matchesSearch
  }), [matchFilter, query])

  const toggleFavorite = (id) => {
    setFavorites((current) => current.includes(id)
      ? current.filter((favorite) => favorite !== id)
      : [...current, id])
  }

  const openSection = (label) => {
    setActiveNav(label)
    setMobileMenuOpen(false)
  }

  const isOverview = activeNav === 'Overview'
  const isMatches = activeNav === 'Matches'
  const isTeams = activeNav === 'Teams'
  const isNews = activeNav === 'News'

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#overview" onClick={() => openSection('Overview')} aria-label="KrikBuzz home">
          <span className="brand-mark"><Activity size={21} strokeWidth={2.8} /></span>
          <span>Krik<span>Buzz</span><small>CRICKET, CLOSER.</small></span>
        </a>
        <div className="sidebar-label">MENU</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navItems.map(({ label, icon: Icon }) => (
            <button
              className={`nav-link ${activeNav === label ? 'nav-active' : ''}`}
              key={label}
              onClick={() => openSection(label)}
              type="button"
            >
              <Icon size={18} />
              <span>{label}</span>
              {label === 'Matches' && <span className="nav-count">4</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-label leagues-label">YOUR LEAGUES</div>
        <button className="league-link" type="button" onClick={() => openSection('Matches')}>
          <span className="league-dot dot-purple">T</span><span>IPL 2026</span><ChevronDown size={15} />
        </button>
        <button className="league-link" type="button" onClick={() => openSection('Matches')}>
          <span className="league-dot dot-green">W</span><span>World Cricket</span><ChevronDown size={15} />
        </button>
        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <span className="upgrade-icon"><Sparkles size={16} /></span>
            <strong>Make it your game</strong>
            <p>Follow your teams and never miss a moment.</p>
            <button type="button" onClick={() => setSubscribed((value) => !value)}>
              {subscribed ? 'You’re all set' : 'Get match alerts'} <ArrowRight size={14} />
            </button>
          </div>
          <button className="help-link" type="button"><CircleHelp size={17} /> Help & feedback</button>
          <div className="profile-row">
            <div className="avatar">R</div>
            <div><strong>Rakshitha</strong><small>Cricket fan</small></div>
            <MoreHorizontal size={19} className="profile-more" />
          </div>
        </div>
      </aside>

      {mobileMenuOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu-button icon-button" type="button" aria-label="Open menu" onClick={() => setMobileMenuOpen(true)}>
            <Menu size={20} />
          </button>
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{activeNav}</strong></div>
          <div className="topbar-actions">
            <span className="demo-chip"><span /> DEMO SCORES</span>
            <button className="icon-button notification-button" type="button" aria-label="Notifications" onClick={() => setSubscribed((value) => !value)}>
              <Bell size={18} /><i />
            </button>
            <div className="top-avatar">R</div>
          </div>
        </header>

        <div className="content-wrap">
          <div className="page-heading">
            <div>
              <div className="eyebrow"><CalendarDays size={14} /> IPL 2026 <span className="eyebrow-divider">·</span> MATCHDAY 24</div>
              <h1>{isOverview ? <>The game, <em>in motion.</em></> : isMatches ? 'All matches' : isTeams ? 'League standings' : 'From around the game'}</h1>
              <p>{isOverview ? 'Every score, story, and turning point — all in one place.' : isMatches ? 'Find the fixtures and results you’re looking for.' : isTeams ? 'The table so far in the 2026 season.' : 'The latest stories and talking points from cricket.'}</p>
            </div>
            <button className={`alert-button ${subscribed ? 'alert-enabled' : ''}`} type="button" onClick={() => setSubscribed((value) => !value)}>
              <Bell size={16} /> {subscribed ? 'Alerts on' : 'Match alerts'}
            </button>
          </div>

          {(isOverview || isMatches) && <>
            {isOverview && <LiveDemo />}
            <section className="section-block matches-section">
              <div className="section-heading">
                <div><div className="section-kicker">ON THE FIELD</div><h2>{isOverview ? 'The match centre' : 'Fixtures & results'} <span className="heading-count">04</span></h2></div>
                <div className="match-tools">
                  <label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search teams..." aria-label="Search matches and teams" />{query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={14} /></button>}</label>
                  <button className="date-button" type="button"><CalendarDays size={15} /> Today <ChevronDown size={14} /></button>
                </div>
              </div>
              <div className="filter-row" role="tablist" aria-label="Filter matches">
                {['All', 'Live', 'Upcoming', 'Results'].map((filter) => <button key={filter} type="button" role="tab" aria-selected={matchFilter === filter} className={matchFilter === filter ? 'filter-active' : ''} onClick={() => setMatchFilter(filter)}>{filter}{filter === 'Live' && <span className="filter-live-dot" />}</button>)}
                <span className="filter-note"><span className="demo-dot" /> Scores shown are demo data</span>
              </div>
              <div className="match-list">
                {visibleMatches.map((match) => <article className="match-card" key={match.id}>
                  <div className="match-card-top"><span className={`match-status status-${match.status.toLowerCase()}`}>{match.status === 'LIVE' && <i />}{match.status}</span><span className="match-format">{match.format}</span><button className={`bookmark-button ${favorites.includes(match.id) ? 'bookmarked' : ''}`} aria-label={favorites.includes(match.id) ? 'Remove from saved matches' : 'Save match'} type="button" onClick={() => toggleFavorite(match.id)}><Bookmark size={16} fill={favorites.includes(match.id) ? 'currentColor' : 'none'} /></button></div>
                  <div className="match-card-main"><div className="match-teams">{match.teams.map((team) => <div className="match-team" key={team.code}><span className={`team-crest crest-${team.color}`}>{team.code}</span><div className="team-name"><strong>{team.name}</strong><small>{team.detail}</small></div><b className="team-score">{team.score}</b></div>)}</div><div className="match-side"><strong className={match.status === 'LIVE' ? 'live-side-time' : ''}>{match.time}</strong><span>{match.venue}</span><ArrowRight size={16} /></div></div>
                  {match.status === 'LIVE' && <div className="match-progress"><span style={{ width: `${match.progress}%` }} /></div>}
                  <div className="match-card-bottom"><span>{match.summary}</span>{match.status === 'LIVE' && <button type="button" onClick={() => openSection('Matches')}>Scorecard <ArrowRight size={13} /></button>}</div>
                </article>)}
                {visibleMatches.length === 0 && <div className="empty-state"><Search size={22} /><strong>No matches found</strong><span>Try another team name or filter.</span></div>}
              </div>
              {isOverview && <button className="view-all-button" type="button" onClick={() => openSection('Matches')}>View all matches <ArrowRight size={15} /></button>}
            </section>
          </>}

          {(isOverview || isTeams || isNews) && <section className="lower-grid">
            {(isOverview || isTeams) && <div className="section-block standings-section">
              <div className="section-heading compact-heading"><div><div className="section-kicker">THE RACE</div><h2>League standings</h2></div><button className="text-action" type="button" onClick={() => openSection('Teams')}>Full table <ArrowRight size={14} /></button></div>
              <div className="standings-table"><div className="table-row table-head"><span>TEAM</span><span>PLAYED</span><span>WON</span><span>PTS</span><span>NRR</span></div>{standings.map((team) => <div className="table-row" key={team.code}><span className="standing-team"><b>{team.rank}</b><i className={`mini-crest crest-${team.color}`}>{team.code}</i><strong>{team.name}</strong></span><span>{team.played}</span><span>{team.won}</span><span className="points-cell">{team.points}</span><span className="rate-cell">{team.rate}</span></div>)}</div>
              <div className="table-foot"><span><i className="qualification-dot" /> Playoff qualification zone</span><button type="button" onClick={() => openSection('Teams')}>See complete table <ArrowRight size={13} /></button></div>
            </div>}
            {(isOverview || isNews) && <div className="section-block stories-section">
              <div className="section-heading compact-heading"><div><div className="section-kicker">THE BUZZ</div><h2>Latest stories</h2></div><button className="text-action" type="button" onClick={() => openSection('News')}>All stories <ArrowRight size={14} /></button></div>
              <div className="story-list">{stories.map(({ category, title, time, icon: Icon }) => <button className="story-row" key={title} type="button"><span className="story-icon"><Icon size={17} /></span><span className="story-copy"><small>{category} <i>·</i> {time}</small><strong>{title}</strong></span><ArrowRight size={15} className="story-arrow" /></button>)}</div>
              <div className="editor-note"><span><Sparkles size={15} /></span><p><strong>A note from KrikBuzz</strong><br />Scores and fixtures on this demo page are sample content, not live match data.</p></div>
            </div>}
          </section>}

          <footer className="page-footer"><span>© 2026 KrikBuzz <i>·</i> Made for the love of cricket</span><span><Shield size={13} /> Demo experience</span><button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><ArrowDownRight size={14} /> Back to top</button></footer>
        </div>
      </main>
    </div>
  )
}

export default App
