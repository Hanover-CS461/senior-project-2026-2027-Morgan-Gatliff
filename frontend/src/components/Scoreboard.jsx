import { useState } from 'react'

import DivisionStandings from './DivisionStandings'
import WinProbability from './WinProbability'
import { formatKickoffParts } from '../format'
import { readableColor } from '../teamColors'
import { useStandings } from '../useStandings'
import { useWinProbability } from '../useWinProbability'
import Field from './Field'

const STAT_LABELS = {
  passingYards: 'Passing Yards',
  rushingYards: 'Rushing Yards',
  receivingYards: 'Receiving Yards',
}

function isLeading(team, other, state) {
  if (state === 'pre') return false
  if (team.winner && !other.winner) return true
  return Number(team.score) > Number(other.score)
}

function TeamPanel({ team, side, leading, isFavorite, onSelect }) {
  const teamColor = readableColor(team)
  const panelStyle = {
    '--panel-team-color': teamColor,
  }

  if (isFavorite) {
    panelStyle.borderColor = teamColor
  }
  if (leading) {
    panelStyle.background = `${teamColor}22`
  }

  return (
    <button
      type="button"
      className={`team-panel${leading ? ' team-panel--leading' : ''}${
        isFavorite ? ' team-panel--favorite' : ''
      }`}
      style={panelStyle}
      onClick={() => onSelect?.(team.abbr)}
      aria-label={`Follow ${team.name}`}
      title={`Follow ${team.name}`}
    >
      <span className="team-panel__side">{side}</span>
      {team.logo ? (
        <img
          className="team-panel__logo"
          src={team.logo}
          alt={`${team.name} logo`}
        />
      ) : (
        <span
          className="team-panel__abbr"
          style={{ color: leading ? teamColor : '#fff' }}
        >
          {team.abbr}
        </span>
      )}
      <span className="team-panel__record">({team.record})</span>
      <span
        className="team-panel__score"
        style={{ color: leading ? teamColor : '#fff' }}
      >
        {team.score}
      </span>
    </button>
  )
}

function StatCard({ leader }) {
  return (
    <article className="stat-card">
      <span className="stat-card__label">
        {STAT_LABELS[leader.category] ?? leader.category}
      </span>
      <div className="stat-card__body">
        {leader.headshot && (
          <img className="stat-card__headshot" src={leader.headshot} alt="" />
        )}
        <div className="stat-card__text">
          <span className="stat-card__player">{leader.player}</span>
          <span className="stat-card__value">{leader.value}</span>
        </div>
      </div>
    </article>
  )
}

function HighlightVideo({ videos }) {
  const [index, setIndex] = useState(0)

  const clip = videos[index] ?? videos[0]
  if (!clip) return null

  return (
    <div className="highlights__video-wrap">
      <video
        key={`${clip.id}-${index}`}
        className="highlights__video"
        src={clip.mp4}
        poster={clip.poster || undefined}
        autoPlay
        muted
        playsInline
        controls
        loop={videos.length === 1}
        onEnded={() => setIndex((current) => (current + 1) % videos.length)}
      />
      {clip.headline && (
        <span className="highlights__caption">{clip.headline}</span>
      )}
    </div>
  )
}

function HighlightsCard({ videos }) {
  return (
    <section className="highlights">
      <div className="highlights__head">
        <span className="highlights__label">Highlights</span>
      </div>
      <HighlightVideo videos={videos} />
    </section>
  )
}

function TimeoutDots({ remaining = 0, color }) {
  const filled = Math.max(0, Math.min(3, Number(remaining) || 0))

  return (
    <span
      className="latest-play__timeout-dots"
      aria-label={`${filled} timeouts remaining`}
    >
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className={`latest-play__timeout-dot${
            index < filled ? ' latest-play__timeout-dot--on' : ''
          }`}
          style={index < filled && color ? { background: color } : undefined}
        />
      ))}
    </span>
  )
}

function LatestPlay({ play, timeouts, home, away }) {
  const text = play?.text?.trim()
  const yardage = Number.isFinite(play?.yardage) ? play.yardage : null
  const timeoutTeams = [
    { team: away, remaining: timeouts?.awayTimeouts ?? 3 },
    { team: home, remaining: timeouts?.homeTimeouts ?? 3 },
  ].filter((entry) => entry.team)

  return (
    <section className="latest-play">
      <div className="latest-play__head">
        <span className="latest-play__label">Latest Play</span>
        {play?.type && (
          <span className="latest-play__type">{play.type}</span>
        )}
      </div>

      <p
        className={`latest-play__text${
          text ? '' : ' latest-play__text--empty'
        }`}
      >
        {text || 'No plays yet.'}
      </p>

      <div className="latest-play__foot">
        {yardage !== null && (
          <span className="latest-play__yards">
            {yardage > 0 ? `+${yardage}` : yardage} yds
          </span>
        )}
        {(play?.period || play?.clock) && (
          <span className="latest-play__when">
            {play.period ? `Q${play.period}` : ''}
            {play.period && play.clock ? ' · ' : ''}
            {play.clock ?? ''}
          </span>
        )}
      </div>

      {timeoutTeams.length > 0 && (
        <div className="latest-play__timeouts">
          {timeoutTeams.map(({ team, remaining }) => (
            <span className="latest-play__timeouts-team" key={team.abbr}>
              <span className="latest-play__timeouts-abbr">{team.abbr}</span>
              <TimeoutDots
                remaining={remaining}
                color={readableColor(team)}
              />
            </span>
          ))}
        </div>
      )}
    </section>
  )
}

export default function Scoreboard({ game, weekSelector, favorite, season, onSelectTeam }) {
  const teams = Object.fromEntries(
    game.teams.map((team) => [team.homeAway, team])
  )
  const away = teams.away ?? game.teams[0]
  const home = teams.home ?? game.teams[1]
  const { status, situation } = game
  const timeouts = {
    awayTimeouts: situation?.awayTimeouts ?? game.timeouts?.awayTimeouts,
    homeTimeouts: situation?.homeTimeouts ?? game.timeouts?.homeTimeouts,
  }
  const kickoff = formatKickoffParts(game.date)
  const details = useWinProbability(
    game.id,
    status.state === 'in',
    status.state !== 'pre'
  )
  
  const isPost = status.state === 'post'
  const isLive = status.state === 'in'
  const paused = isPost || status.label === 'Halftime'
  const { conferences } = useStandings(isLive ? null : season)
  const lastPlay = situation?.lastPlay ?? details.lastPlay

  return (
    <section className="scoreboard">
      <div className="scoreboard__teams">
        
      <TeamPanel
          team={away}
          side="Away"
          leading={isLeading(away, home, status.state)}
          isFavorite={away.abbr === favorite}
          onSelect={onSelectTeam}
        />

        <div className="scoreboard__status">
          {weekSelector}
          {status.state === 'pre' && kickoff.date ? (
            <span className="status-pill status-pill--pre kickoff">
              <span className="kickoff__date">{kickoff.date}</span>
              <span className="kickoff__time">{kickoff.time}</span>
            </span>
          ) : (
            <span className={`status-pill status-pill--${status.state}`}>
              {status.label}
            </span>
          )}
          {situation && status.label !== "Halftime" && (
            <div className="scoreboard__meta">
                <span>
                    {situation.down > 0
                    ? `${situation.down} & ${situation.distance}`
                    : 'In progress'}
                </span>
                <span>
                    {situation.possessionText || `Ball on the ${situation.yardLine}`}
                </span>
                {situation.isRedZone && <span className="red-zone">Red Zone</span>}
                {lastPlay.type === 'Penalty' && <span className='penalty-marker'>Penalty</span>}
                </div>
            )}
        </div>

        <TeamPanel
          team={home}
          side="Home"
          leading={isLeading(home, away, status.state)}
          isFavorite={home.abbr === favorite}
          onSelect={onSelectTeam}
        />

      </div>

      <Field
        situation={situation}
        home={home}
        away={away}
        status={status}
        favorite={favorite}
      />

      <div className="scoreboard__details">
        <div className="scoreboard__details-stack">
          {isLive ? (
            <LatestPlay
              play={lastPlay}
              timeouts={timeouts}
              home={home}
              away={away}
            />
          ) : (
            <DivisionStandings conferences={conferences} favorite={favorite} />
          )}
        </div>
        {paused && (details.videos?.length ?? 0) > 0 ? (
          <HighlightsCard videos={details.videos} />
        ) : (
          <WinProbability
            series={details.series}
            loading={details.loading}
            error={details.error}
            home={home}
            away={away}
          />
        )}
      </div>

      {game.leaders?.length > 0 && (
        <div className="stats">
          {game.leaders.slice(0, 3).map((leader) => (
            <StatCard key={leader.category} leader={leader} />
          ))}
        </div>
      )}
    </section>
  )
}
