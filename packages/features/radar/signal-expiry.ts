import type { IRadarSignal } from "@radar/types"

export function signalExpiry(signal: IRadarSignal) {
  const limit = new Date(signal.createdAt).getTime() + 86_400_000
  return signal.expiresAt ? Math.min(limit, Date.parse(signal.expiresAt)) : limit
}
