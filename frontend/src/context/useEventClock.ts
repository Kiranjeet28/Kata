import { useEffect, useState } from 'react'

export function useEventClock(dates: string[]) {
  const [now, setNow] = useState(Date.now)
  const next = dates.reduce((earliest, date) => {
    const time = Date.parse(date)
    return time > now && time < earliest ? time : earliest
  }, Infinity)

  useEffect(() => {
    if (!Number.isFinite(next)) return
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(Math.max(next - Date.now(), 0), 2_147_483_647))
    return () => window.clearTimeout(timer)
  }, [next, now])

  return now
}
