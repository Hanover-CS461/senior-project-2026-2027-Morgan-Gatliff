function luminance(hex) {
  const value = hex.replace('#', '')
  if (value.length !== 6) return 0
  const r = parseInt(value.slice(0, 2), 16)
  const g = parseInt(value.slice(2, 4), 16)
  const b = parseInt(value.slice(4, 6), 16)
  return 0.299 * r + 0.587 * g + 0.114 * b
}

export function readableColor(team) {
  const primary = team?.color ? `#${team.color}` : ''
  const alternate = team?.alternateColor ? `#${team.alternateColor}` : ''

  if (primary && luminance(primary) > 60) return primary
  if (alternate && luminance(alternate) > 60) return alternate
  return primary || alternate || '#35d07f'
}
