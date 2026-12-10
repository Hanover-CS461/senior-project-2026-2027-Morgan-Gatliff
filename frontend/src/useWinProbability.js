import { useEffect, useState } from 'react'

export function useWinProbability(
  eventId,
  live = false,
  enabled = true,
  intervalMs = 60000,
) {
  const [series, setSeries] = useState([])
  const [lastPlay, setLastPlay] = useState(null)
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [loadedEventId, setLoadedEventId] = useState(null)

  useEffect(() => {
    if (!enabled || !eventId) {
      return undefined
    }

    let cancelled = false
    let timer

    const load = () => {
      fetch(`/api/winprobability/${eventId}?live=${live ? 1 : 0}`)
        .then((response) => {
          if (!response.ok) throw new Error(`API responded ${response.status}`)
          return response.json()
        })
        .then((data) => {
          if (cancelled) return
          if (Array.isArray(data)) {
            setSeries(data)
            setLastPlay(null)
            setVideos([])
          } else {
            setSeries(Array.isArray(data.series) ? data.series : [])
            setLastPlay(data.lastPlay ?? null)
            setVideos(Array.isArray(data.videos) ? data.videos : [])
          }
          setLoadedEventId(eventId)
          setError(null)
          setLoading(false)
        })
        .catch((err) => {
          if (cancelled) return
          setLoadedEventId(eventId)
          setError(err.message)
          setLoading(false)
        })
    }

    load()

    if (live) {
      timer = setInterval(load, intervalMs)
    }

    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [eventId, live, enabled, intervalMs])

  if (!enabled) {
    return {
      series: [],
      lastPlay: null,
      videos: [],
      loading: false,
      error: null,
    }
  }

  const matches = loadedEventId === eventId

  return {
    series: matches ? series : [],
    lastPlay: matches ? lastPlay : null,
    videos: matches ? videos : [],
    loading: eventId ? loading || !matches : false,
    error: matches ? error : null,
  }
}
