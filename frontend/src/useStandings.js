import { useEffect, useState } from 'react'

export function useStandings(season) {
  const [conferences, setConferences] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!season) {
      return undefined
    }

    let cancelled = false

    fetch(`/api/standings?season=${season}`)
      .then((response) => {
        if (!response.ok) throw new Error(`API responded ${response.status}`)
        return response.json()
      })
      .then((data) => {
        if (cancelled) return
        setConferences(Array.isArray(data) ? data : [])
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.message)
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [season])

  return {
    conferences: season ? conferences : [],
    loading: season ? loading : false,
    error: season ? error : null,
  }
}
