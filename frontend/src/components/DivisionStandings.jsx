import { useState } from 'react'
import { readableColor } from '../teamColors'

function logoFor(abbr) {
  return `https://a.espncdn.com/i/teamlogos/nfl/500/${abbr.toLowerCase()}.png`
}

function conferenceLabel(conference) {
  if (conference.abbreviation) return conference.abbreviation
  if (/american/i.test(conference.name)) return 'AFC'
  if (/national/i.test(conference.name)) return 'NFC'
  return conference.name
}

export default function DivisionStandings({ conferences, favorite }) {
  const [selected, setSelected] = useState(null)

  if (!conferences.length) {
    return (
      <section className="standings">
        <span className="standings__label">Division Standings</span>
        <p className="standings__empty">Loading standings…</p>
      </section>
    )
  }

  const favoriteConference = conferences.find((item) =>
    item.divisions.some((division) =>
      division.teams.some((team) => team.abbr === favorite),
    ),
  )

  const conference =
    conferences.find((item) => conferenceLabel(item) === selected) ??
    favoriteConference ??
    conferences[0]

  return (
    <section className="standings">
      <div className="standings__head">
        <span className="standings__label">Division Standings</span>

        {conferences.length > 1 && (
          <div
            className="standings__tabs"
            role="tablist"
            aria-label="Conference"
          >
            {conferences.map((item) => {
              const label = conferenceLabel(item)
              const isActive = item === conference

              return (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`standings__tab${
                    isActive ? ' standings__tab--active' : ''
                  }`}
                  onClick={() => setSelected(label)}
                >
                  {label}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="standings__grid">
        {conference.divisions.map((division) => (
          <div className="standings__division" key={division.name}>
            <span className="standings__division-name">{division.name}</span>

            <ol className="standings__teams">
              {division.teams.map((team) => {
                const isFavorite = team.abbr === favorite

                return (
                  <li
                    key={team.abbr}
                    className={`standings__team${
                      isFavorite ? ' standings__team--favorite' : ''
                    }`}
                    style={
                      isFavorite
                        ? { '--team-color': readableColor(team) }
                        : undefined
                    }
                  >
                    <img
                      className="standings__logo"
                      src={team.logo || logoFor(team.abbr)}
                      alt=""
                    />
                    <span className="standings__abbr">{team.abbr}</span>
                    <span className="standings__record">
                      {team.record || `${team.wins}-${team.losses}`}
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
      </div>
    </section>
  )
}
