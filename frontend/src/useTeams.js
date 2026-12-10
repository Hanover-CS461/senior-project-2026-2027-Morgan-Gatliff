import { useEffect, useState } from 'react'
import { TEAMS } from './teams'

export function useTeams() {
  const [teams, setTeams] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    fetch('/api/teams')
      .then((response) => {
        if (!response.ok) throw new Error(`API responded ${response.status}`)
        return response.json()
      })
      .then((data) => {
        if (cancelled) return
        setTeams(data.length > 0 ? data : TEAMS)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.message)
        setTeams(TEAMS)
      })

    return () => {
      cancelled = true
    }
  }, [])

  return { teams, error }
}
