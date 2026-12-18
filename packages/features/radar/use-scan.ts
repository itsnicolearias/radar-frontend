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
  const [expanded, expand] = useState("")
  const limit = pageSize(size)
  const key = [filter, range, origin?.latitude.toFixed(3), origin?.longitude.toFixed(3), self, limit].join(
    "/",
  )
  const data = useMemo(
    () => (origin ? collect(users, signals, events, origin, range, self, filter, now) : []),
    [users, signals, events, origin, range, self, filter, now],
  )
  useEffect(() => {
    setPage(0)
    expand("")
  }, [key])
  const start = Math.min(page, Math.max(0, Math.ceil(data.length / limit) - 1)) * limit
  const groups = place(data.slice(start, start + limit), size, range)
  const next = async () => {
    expand("")
    if (start + limit >= data.length) {
      await refresh()
      setPage(0)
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
    range: data.length
      ? start + 1 + "–" + Math.min(data.length, start + limit) + " / " + data.length
      : en
      ? "No results in range"
      : "Sin resultados en este radio",
  }
}
