import { readableColor } from '../teamColors'

function linePoints(values, width, height) {
  return values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * width
      const y = height - Math.min(Math.max(value, 0), 1) * height
      return `${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')
}

export default function WinProbability({ series, loading, error, home, away }) {
  if (loading) {
    return (
      <section className="winprob">
        <span className="winprob__label">Win Probability</span>
        <p className="winprob__empty">Loading…</p>
      </section>
    )
  }

  if (error || series.length < 2) {
    return (
      <section className="winprob">
        <span className="winprob__label">Win Probability</span>
        <p className="winprob__empty">
          {error ? 'Unavailable right now.' : 'Appears once the game starts.'}
        </p>
      </section>
    )
  }

  const width = 100
  const height = 100
  const points = linePoints(
    series.map((point) => point.home),
    width,
    height,
  )
  const latest = series[series.length - 1]
  const homePct = Math.round(latest.home * 100)
  const awayPct = Math.round(latest.away * 100)
  const homeColor = readableColor(home)
  const awayColor = readableColor(away)

  return (
    <section className="winprob">
      <div className="winprob__head">
        <span className="winprob__label">Win Probability</span>
        <span className="winprob__legend">
          <span className="winprob__legend-item">
            <span
              className="winprob__swatch"
              style={{ background: homeColor }}
            />
            {home.abbr} {homePct}%
          </span>
          <span className="winprob__legend-item">
            <span
              className="winprob__swatch"
              style={{ background: awayColor }}
            />
            {away.abbr} {awayPct}%
          </span>
        </span>
      </div>

      <div className="winprob__chart-wrap">
        <span className="winprob__axis winprob__axis--home">{home.abbr}</span>

        <svg
          className="winprob__chart"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label="Win probability: home above, away below"
        >
          <rect
            x="0"
            y="0"
            width={width}
            height={height / 2}
            fill={homeColor}
            fillOpacity="0.16"
          />
          <rect
            x="0"
            y={height / 2}
            width={width}
            height={height / 2}
            fill={awayColor}
            fillOpacity="0.16"
          />
          <line
            x1="0"
            y1={height / 2}
            x2={width}
            y2={height / 2}
            className="winprob__midline"
          />
          <polyline
            points={points}
            className="winprob__line"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <span className="winprob__axis winprob__axis--away">{away.abbr}</span>
      </div>
    </section>
  )
}
