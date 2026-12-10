import { useEffect, useRef } from 'react'
import { readableColor } from '../teamColors'
import { formatKickoffParts } from '../format'

export default function Ticker({ games, featuredId, onSelect }) {
  const scrollerRef = useRef(null)

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame
    let hovering = false
    let dragging = false

    const step = () => {
      if (!hovering && !dragging && el.scrollWidth > el.clientWidth + 1) {
        const half = el.scrollWidth / 2
        el.scrollLeft += 0.6
        if (el.scrollLeft >= half) {
          el.scrollLeft -= half
        }
      }
      frame = requestAnimationFrame(step)
    }

    const onEnter = () => {
      hovering = true
    }
    const onLeave = () => {
      hovering = false
    }
    const onDown = () => {
      dragging = true
    }
    const onUp = () => {
      dragging = false
    }

    frame = requestAnimationFrame(step)
    el.addEventListener('pointerenter', onEnter)
    el.addEventListener('pointerleave', onLeave)
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)

    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointerenter', onEnter)
      el.removeEventListener('pointerleave', onLeave)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
    }
  }, [games.length])

  if (games.length === 0) return null

  const loop = [...games, ...games]

  return (
    <section className="ticker" aria-label="All games" ref={scrollerRef}>
      {loop.map((game, index) => {
        const teams = Object.fromEntries(
          game.teams.map((team) => [team.homeAway, team]),
        )
        const away = teams.away ?? game.teams[0]
        const home = teams.home ?? game.teams[1]
        const isFeatured = game.id === featuredId
        const kickoff = formatKickoffParts(game.date)
        const preText = kickoff.date
          ? `${kickoff.date} · ${kickoff.time}`
          : game.status.label

        return (
          <button
            type="button"
            key={`${game.id}-${index}`}
            className={`ticker__game${
              isFeatured ? ' ticker__game--active' : ''
            }`}
            style={{ '--team-color': readableColor(home) }}
            onClick={() => onSelect(game)}
          >
            <span className="ticker__team">
              {away.logo ? <img src={away.logo} alt={away.abbr} /> : away.abbr}
              <span className="ticker__score">{away.score}</span>
            </span>
            <span className="ticker__at">@</span>
            <span className="ticker__team">
              {home.logo ? <img src={home.logo} alt={home.abbr} /> : home.abbr}
              <span className="ticker__score">{home.score}</span>
            </span>
            <span
              className={`ticker__status ticker__status--${game.status.state}`}
            >
              {game.status.state === 'in'
                ? game.status.clock
                : game.status.state === 'pre'
                  ? preText
                  : game.status.label}
            </span>
          </button>
        )
      })}
    </section>
  )
}
