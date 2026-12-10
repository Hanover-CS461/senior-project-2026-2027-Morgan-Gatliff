export function formatKickoffParts(iso) {
  if (!iso) return { date: '', time: '' }

  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return { date: '', time: '' }

  return {
    date: new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
    }).format(date),
    time: new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(date),
  }
}
