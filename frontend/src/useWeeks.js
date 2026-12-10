import { useEffect, useState } from 'react'

export function useWeeks() {
  const [weeks, setWeeks] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    fetch('/api/weeks')
      .then((response) => {
        if (!response.ok) throw new Error(`API responded ${response.status}`)
        return response.json()
      })
      .then((data) => {
        if (!cancelled) setWeeks(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })

    return () => {
      cancelled = true
    }
  }, [])

  return { weeks, error }
}
