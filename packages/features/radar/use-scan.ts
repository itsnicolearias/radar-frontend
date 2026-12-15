import { useEffect, useMemo, useState } from "react"
import type { IRadarUser, IRadarSignal, IEventResponse, PlaceCoordinates } from "@radar/types"
import { collect, filters, pageSize, place, type Filter } from "./scan"
export function useScan(
  users: IRadarUser[],
  signals: Map<string, IRadarSignal>,
  events: IEventResponse[],
  origin: PlaceCoordinates | null,
  range: number,
  self: string | undefined,
  size: number,
  now: number,
  refresh: () => Promise<void>,
  en: boolean,
) {
  const [filter, select] = useState<Filter>("all")
  const [page, setPage] = useState(0)
  const [order, save] = useState<string[]>([])
  const [expanded, expand] = useState("")
  const limit = pageSize(size)
  const key = [filter, range, origin?.latitude.toFixed(3), origin?.longitude.toFixed(3), self, limit].join(
    "/",
  )
  const [time, tick] = useState(Date.now)
  useEffect(() => {
    const at = Date.now()
    const expiry = users.reduce((next, u) => {
      const end = Date.parse(u.expiresAt ?? "")
      return end > at ? Math.min(end, next) : next
    }, Infinity)
    if (!Number.isFinite(expiry)) return
    const timer = setTimeout(() => tick(Date.now()), expiry - at + 1)
    return () => clearTimeout(timer)
  }, [users, time])
  const data = useMemo(
    () => (origin ? collect(users, signals, events, origin, range, self, filter, Math.max(now, time)) : []),
    [users, signals, events, origin, range, self, filter, now, time],
  )
  const byId = new Map(data.map((m) => [m.id, m]))
  const stable = order.filter((id) => byId.has(id))
  const seen = new Set(stable)
  const ids = [...stable, ...data.filter((m) => !seen.has(m.id)).map((m) => m.id)]
  useEffect(() => {
    setPage(0)
    save([])
    expand("")
  }, [key])
  useEffect(() => {
    if (order.length !== ids.length || order.some((id, i) => id !== ids[i])) save(ids)
  }, [data, order])
  const start = Math.min(page, Math.max(0, Math.ceil(ids.length / limit) - 1)) * limit
  const groups = place(
    ids.slice(start, start + limit).map((id) => byId.get(id)!),
    size,
    range,
  )
  const next = async () => {
    expand("")
    if (start + limit >= ids.length) {
      await refresh()
      setPage(0)
      save([])
    } else setPage(start / limit + 1)
  }
  const names = en
    ? ["All", "People", "Signals", "Events", "Plans"]
    : ["Todos", "Personas", "Señales", "Eventos", "Planes"]
  return {
    groups,
    items: groups.find((g) => g.items[0].id === expanded)?.items,
    expand,
    filter,
    options: filters.map((key, i) => ({ key, label: names[i] })),
    select,
    next,
    label: en ? "Explore more" : "Explorar más",
    range: ids.length
      ? start + 1 + "–" + Math.min(ids.length, start + limit) + " / " + ids.length
      : en
      ? "No results in range"
      : "Sin resultados en este radio",
  }
}
