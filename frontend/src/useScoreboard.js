import { useCallback, useEffect, useState } from "react";

export function useScoreboard({
    week = null,
    seasontype = 2,
    poll = true,
    intervalMs = 1000
} = {}) {
    const [state, setState] = useState(null)
    const [error, setError] = useState(null)
    const [loading, setLoading] = useState(true)

    const hasWeek = week != null

    const load = useCallback(async () => {
        if (!hasWeek) return

        try {
            const url = `/api/week?week=${week}&seasontype=${seasontype}${poll ? '&live=1' : ''}&_=${Date.now()}`
            const response = await fetch(url)
            if (!response.ok) throw new Error(`API responded ${response.status}`)

            setState(await response.json())
            setError(null)
            setLoading(false)
        } catch (err) {
            setError(err.message)
            setLoading(false)
        }
    }, [hasWeek, week, seasontype, poll])

    useEffect(() => {
        if (!hasWeek) return undefined

        const run = async () => {
            setLoading(true)
            await load()
        }
        run()

        if (!poll) return undefined

        const id = setInterval(load, intervalMs)
        return () => clearInterval(id)
    }, [hasWeek, load, poll, intervalMs])

    return {
        state: hasWeek ? state : null,
        error: hasWeek ? error : null,
        loading: hasWeek ? loading : false,
        refresh: load,
    }
}
