import { useEffect, useRef, useState } from 'react'
import { readableColor } from '../teamColors'

function ChevronDown() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

export default function FavoriteTeamPicker({
  teams,
  value,
  onChange,
  liveTeams,
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) return

    function onPointerDown(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false)
      }
    }

    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const selected = teams.find((team) => team.abbr === value)

  return (
    <div className="team-picker" ref={rootRef}>
      <button
        type="button"
        className="team-picker__trigger"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Choose favorite team"
      >
        <span className="team-picker__badge">
          <span className="team-picker__logo">
            {selected?.logo ? (
              <img src={selected.logo} alt={selected.name} />
            ) : (
              <span className="team-picker__abbr">{value}</span>
            )}
          </span>
          {liveTeams.has(value) && (
            <span className="live-dot live-dot--large" />
          )}
        </span>
        <span className="team-picker__chevron">
          <ChevronDown />
        </span>
      </button>

      {open && (
        <div className="team-picker__menu" role="listbox" aria-label="Teams">
          {teams.map((team) => {
            const isSelected = team.abbr === value

            return (
              <button
                type="button"
                key={team.abbr}
                role="option"
                aria-selected={isSelected}
                className={`team-picker__row${
                  isSelected ? ' team-picker__row--selected' : ''
                }`}
                style={{ '--row-team-color': readableColor(team) }}
                onClick={() => {
                  onChange(team.abbr)
                  setOpen(false)
                }}
              >
                <span className="team-picker__row-logo">
                  {team.logo ? (
                    <img src={team.logo} alt="" />
                  ) : (
                    <span>{team.abbr}</span>
                  )}
                </span>
                <span className="team-picker__row-text">
                  <span className="team-picker__row-abbr">
                    {team.abbr}
                    {liveTeams.has(team.abbr) && (
                      <span className="live-dot live-dot--inline" />
                    )}
                  </span>
                  <span className="team-picker__row-name">{team.name}</span>
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
