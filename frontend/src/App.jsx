import { useEffect, useMemo, useState } from 'react'
import { useScoreboard } from './useScoreboard'
import { useWeeks } from './useWeeks'
import { useTeams } from './useTeams'
import { readableColor } from './teamColors'
import './App.css'

import FavoriteTeamPicker from './components/FavoriteTeamPicker'
import Scoreboard from './components/Scoreboard'
import Ticker from './components/Ticker'
import WeekSelector from './components/WeekSelector'

const FAVORITE_KEY = 'nfl-display.favorite'

function pickFeatured(games, favorite) {
  if (games.length === 0) return null
  return (
    games.find((game) => game.teams.some((team) => team.abbr === favorite)) ??
    games.find((game) => game.status.state === 'in') ??
    games[0]
  )
}

function findCurrentWeek(weeks, now = new Date()) {
  return weeks.find((entry) => {
    const start = new Date(entry.start)
    const end = new Date(entry.end)
    return start <= now && now < end
  })
}

function StarIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z" />
    </svg>
  )
}

function ResetSimulation() {
  const [mock, setMock] = useState(false)

  useEffect(() => {
    let cancelled = false

    fetch('/api/mock/status')
      .then((response) => (response.ok ? response.json() : { mock: false }))
      .then((data) => {
        if (!cancelled) setMock(!!data.mock)
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [])

  if (!mock) return null

  async function handleReset() {
    try {
      await fetch('/api/mock/reset', { method: 'POST' })
    } finally {
      window.location.reload()
    }
  }

  return (
    <button
      type="button"
      className="mock-reset"
      onClick={handleReset}
      title="Restart the mock simulation"
    >
      Reset simulation
    </button>
  )
}

function App() {
  const { weeks } = useWeeks()
  const { teams } = useTeams()
  const current = useMemo(() => findCurrentWeek(weeks), [weeks])

  const [selected, setSelected] = useState(null)
  const [favorite, setFavorite] = useState(
    () => localStorage.getItem(FAVORITE_KEY) ?? 'DEN'
  )
  const [pinnedTeam, setPinnedTeam] = useState(null)

  useEffect(() => {
    localStorage.setItem(FAVORITE_KEY, favorite)
  }, [favorite])

  const favoriteTeam = teams.find((team) => team.abbr === favorite)
  const favoriteColor = readableColor(favoriteTeam)

  const active = selected ?? current ?? null
  const isCurrent =
    !!active &&
    !!current &&
    active.week === current.week &&
    active.seasontype === current.seasontype

  function handleFavoriteChange(abbr) {
    setFavorite(abbr)
    setPinnedTeam(null)
  }

  const { state, error, loading } = useScoreboard({
    week: active?.week ?? null,
    seasontype: active?.seasontype ?? 2,
    poll: !active || isCurrent,
  })

  const games = useMemo(() => state?.games ?? [], [state])
  const byeTeams = state?.byeTeams ?? []
  const activeTeam = pinnedTeam ?? favorite
  const activeTeamOnBye = byeTeams.includes(activeTeam)
  const featured = activeTeamOnBye ? null : pickFeatured(games, activeTeam)

  const liveTeams = useMemo(() => {
    const live = new Set()
    for (const game of games) {
      if (game.status.state === 'in') {
        for (const team of game.teams) live.add(team.abbr)
      }
    }
    return live
  }, [games])

  const index = active
    ? weeks.findIndex(
        (entry) =>
          entry.week === active.week &&
          entry.seasontype === active.seasontype
      )
    : -1

  function selectByIndex(nextIndex) {
    const entry = weeks[nextIndex]
    if (entry) {
      setSelected({ week: entry.week, seasontype: entry.seasontype })
    }
  }

  const isOffCurrent = !!selected && !!current && (selected.week !== current.week || selected.seasontype !== current.seasontype)

  function handleCurrentWeek() {
    setSelected(null)
  }

  const weekSelector = (
    <div className="week-stack">
      {isOffCurrent && (
        <button
          type="button"
          className="current-week"
          onClick={handleCurrentWeek}
          aria-label="Return to current week"
          title="Return to current week"
        >
          Return to current week
        </button>
      )}

      <WeekSelector
        weeks={weeks}
        active={active}
        onPrev={() => selectByIndex(index - 1)}
        onNext={() => selectByIndex(index + 1)}
        canPrev={index > 0}
        canNext={index >= 0 && index < weeks.length - 1}
      />
    </div>
  )

  if (weeks.length === 0) return <p className="app-loading">Loading…</p>
  if (loading) return <p className="app-loading">Loading…</p>
  if (error) return <p className="app-error">API error: {error}</p>

  return (
    <main className="app" style={{ '--team-color': favoriteColor }}>
      <header className="topbar">
        <div className="topbar__title">
          <p className="eyebrow">Live NFL Display</p>
          <h1>{state.season ? `${state.season} Season` : 'NFL'}</h1>
        </div>

        <div className="topbar__actions">
          {pinnedTeam && pinnedTeam !== favorite && (
            <button
              type="button"
              className="favorite-reset"
              onClick={() => setPinnedTeam(null)}
              aria-label="Return to favorite team"
              title="Return to favorite team"
            >
              <StarIcon />
              <span>Return to favorite team</span>
            </button>
          )}

          <ResetSimulation />

          <FavoriteTeamPicker
            teams={teams}
            value={favorite}
            onChange={handleFavoriteChange}
            liveTeams={liveTeams}
          />
        </div>
      </header>


      {activeTeamOnBye ? (
        <section className="bye">
          {weekSelector}
          <h2>{activeTeam} — BYE</h2>
        </section>
      ) : featured ? (
        <Scoreboard
          game={featured}
          weekSelector={weekSelector}
          favorite={activeTeam}
          season={state.season}
          onSelectTeam={setPinnedTeam}
        />
      ) : (
        <section className="bye">
          {weekSelector}
          <p>No games this week.</p>
        </section>
      )}

      <Ticker
        games={games}
        featuredId={featured?.id}
        onSelect={(game) => {
          const homeTeam =
            game.teams.find((team) => team.homeAway === 'home') ??
            game.teams[0]
          setPinnedTeam(homeTeam.abbr)
        }}
      />
    </main>
  )
}

export default App
