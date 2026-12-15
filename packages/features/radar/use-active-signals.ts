import { useEffect, useMemo, useState } from "react"
import type { IRadarSignal } from "@radar/types"

// Match SignalService's 24-hour window between nearby refreshes.
const lifetime = 24 * 60 * 60 * 1000

export function useActiveSignals(signals: IRadarSignal[], selected: IRadarSignal | null) {
  const [now, setNow] = useState(Date.now)
  const { bySender, nextExpiry } = useMemo(() => {
    const bySender = new Map<string, IRadarSignal>()
    let nextExpiry = Infinity
    const current = Math.max(now, Date.now())
    for (const signal of signals) {
      const created = new Date(signal.createdAt).getTime()
      const expiry = signal.expiresAt?Date.parse(signal.expiresAt):created + lifetime
      if (!Number.isFinite(expiry) || expiry <= current) continue
      nextExpiry = Math.min(nextExpiry, expiry)
      const previous = bySender.get(signal.senderId)
      if (!previous || created >= new Date(previous.createdAt).getTime()) bySender.set(signal.senderId, signal)
    }
    return { bySender, nextExpiry }
  }, [signals, now])

  useEffect(() => {
    if (!Number.isFinite(nextExpiry)) return
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, nextExpiry - Date.now()))
    return () => clearTimeout(timer)
  }, [nextExpiry, now])

  return { bySender, unavailable: !!selected && bySender.get(selected.senderId)?.signalId !== selected.signalId }
}
