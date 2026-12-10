function FootballIcon({ team }) {
  if (!team?.logo) return null
  return (
    <img
      className="team__logo"
      src={team.logo}
      alt={`${team.name ?? 'Team'} logo`}
    />
  )
  // return (
  //   <svg viewBox="0 0 32 20" aria-hidden="true">
  //     <ellipse
  //       cx="16"
  //       cy="10"
  //       rx="14"
  //       ry="7.5"
  //       fill={color}
  //       stroke="rgba(255,255,255,0.85)"
  //       strokeWidth="1.4"
  //     />
  //     <path
  //       d="M10 10h12"
  //       stroke="#fff"
  //       strokeWidth="1.4"
  //       strokeLinecap="round"
  //     />
  //     <path
  //       d="M13 7v6M16 6.5v7M19 7v6"
  //       stroke="#fff"
  //       strokeWidth="1.1"
  //       strokeLinecap="round"
  //     />
  //   </svg>
  // )
}

export default function Field({ situation, home, away, status, favorite }) {
  const state = status?.state
  const isPost = state === 'post'
  const isPre = state === 'pre'

  const favoriteTeam =
    [home, away].find((team) => team?.abbr === favorite) ?? home

  const homeScore = Number(home?.score ?? 0)
  const awayScore = Number(away?.score ?? 0)
  const winner = home?.winner
    ? home
    : away?.winner
      ? away
      : homeScore > awayScore
        ? home
        : awayScore > homeScore
          ? away
          : null

  let yard = null
  let possessionTeam = null

  const findTeam = (id) =>
    id == null
      ? null
      : ([home, away].find((team) => team && String(team.id) === String(id)) ??
        null)

  if (situation) {
    const rawYard = situation.yardLine
    const liveYard = Number(rawYard)
    if (rawYard != null && Number.isFinite(liveYard)) {
      yard = Math.min(Math.max(liveYard, 0), 100)
    }

    const lastPlay = situation.lastPlay
    possessionTeam =
      findTeam(situation.possession) ??
      findTeam(lastPlay?.teamId) ??
      favoriteTeam

    const isTouchdown =
      /touchdown/i.test(lastPlay?.type ?? '') ||
      /touchdown/i.test(lastPlay?.text ?? '')

    if (isTouchdown) {
      possessionTeam = findTeam(lastPlay?.teamId) ?? possessionTeam
      yard = 100
    }

    if (status.label === 'Halftime') {
      possessionTeam =
        Math.max(homeScore, awayScore) === homeScore ? home : away
      yard = 50
    }
  } else if (isPost) {
    possessionTeam = winner ?? favoriteTeam
    yard = 100
  } else if (isPre) {
    possessionTeam = favoriteTeam
    yard = 50
  }

  const hasBall = Number.isFinite(yard)

  return (
    <section className="field" aria-label="Field position">
      <div className="field__track">
        <div className="field__axis" />

        {Array.from({ length: 21 }, (_, index) => {
          const tick = index * 5
          return (
            <span
              key={tick}
              className={`field__tick${
                tick % 10 === 0 ? ' field__tick--major' : ''
              }`}
              style={{ left: `${tick}%` }}
            />
          )
        })}

        {[10, 20, 30, 40, 50, 40, 30, 20, 10].map((number, index) => {
          const tick = index <= 4 ? number : 100 - number
          return (
            <span
              key={`${number}-${index}`}
              className="field__number"
              style={{ left: `${tick}%` }}
            >
              {number}
            </span>
          )
        })}

        {hasBall && (
          <span
            className="field__ball"
            style={{
              left: possessionTeam === away ? `${yard}%` : `${100 - yard}%`,
            }}
          >
            <FootballIcon team={possessionTeam} />
            <span className="field__yard">
              {isPost ? '100' : Math.round(Math.min(yard, 100 - yard))}
            </span>
          </span>
        )}
      </div>
    </section>
  )
}
