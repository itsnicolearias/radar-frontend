import { useEffect, useRef, useState } from "react"
import { eventCoordinates, manualLocationSchema, placeErrorStatus, placeRetryTime, placeSearchSchema, placeService } from "@radar/api"
import type { EventLocationWrite, EventPlace, GeocodedPlace, IEventResponse } from "@radar/types"
import type { Coordinates } from "./event-location"

type LookupError = "noMatches" | "ambiguousPlaces" | "searchFailed" | "currentFailed" | "invalidSearch"
  | "reverseFailed" | "pinChanged"
  | "placeUnavailable" | "placeRateLimited"

export function useEventLocation(event?: IEventResponse) {
  const [address, setAddress] = useState(event?.location ?? "")
  const [city, setCity] = useState(event?.city ?? "")
  const [province, setProvince] = useState(event?.province ?? "")
  const [venue, setVenue] = useState<{ entered: string; suggested?: string }>({ entered: event?.venueName ?? "" })
  const venueName = venue.suggested ?? venue.entered
  const [changed, setChanged] = useState(false)
  const [candidate, setCandidate] = useState<EventPlace | null>(null)
  const [originalPlace] = useState<EventPlace | null>(() => {
    const pin = eventCoordinates.safeParse(event)
    return event?.location && pin.success ? { ...event, ...pin.data, location: event.location } : null
  })
  const [confirmed, setConfirmed] = useState(originalPlace)
  const [matches, setMatches] = useState<GeocodedPlace[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<LookupError>()
  const [suggest, setSuggest] = useState(false)
  const request = useRef<AbortController | null>(null)
  const latestSuggestions = useRef<{ key: string; result: Awaited<ReturnType<typeof placeService.autocomplete>> } | null>(null)
  const retryAt = useRef(0)
  useEffect(() => () => request.current?.abort(), [])

  function cancelLookup() {
    request.current?.abort()
    request.current = null
    setBusy(false)
  }

  function change(field: "address" | "city" | "province" | "venueName", value: string) {
    const values = { address, city, province, venueName }
    if (value === values[field]) return
    if (field === "venueName") {
      setVenue({ entered: value })
      return
    }
    const setters = { address: setAddress, city: setCity, province: setProvince }
    setters[field](value)

    cancelLookup()
    setError(undefined)
    setMatches([])
    setConfirmed(null)
    setChanged(true)
    setCandidate(null)
    setSuggest(true)
  }

  function select(place: GeocodedPlace, message?: LookupError) {
    cancelLookup()
    setSuggest(false)
    setMatches([])
    setAddress(place.location)
    setCity(place.city)
    setProvince(place.province)
    if (message !== "pinChanged") {
      setVenue((current) => ({ ...current, suggested: place.venueName ?? "" }))
    }
    setChanged(true)
    setConfirmed(null)
    setCandidate({ ...place, locationSource: "geocoded" })
    setError(message)
  }

  function confirm() {
    if (!candidate || busy) return
    setConfirmed(candidate)
    setCandidate(null)
    setError(undefined)
  }

  async function lookup<T>(operation: (signal: AbortSignal) => Promise<T>, success: (result: T) => void, failure: LookupError, useProvider = true) {
    cancelLookup()
    if (useProvider && Date.now() < retryAt.current) {
      setError("placeRateLimited")
      return
    }
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError(undefined)
    const timer = setTimeout(() => {
      if (request.current !== controller) return
      cancelLookup()
      setError(failure)
    }, 20_000)
    try {
      const result = await operation(controller.signal)
      if (!controller.signal.aborted) success(result)
    } catch (error) {
      if (controller.signal.aborted) return
      if (placeErrorStatus(error) === 429) {
        retryAt.current = placeRetryTime(error)
        setError("placeRateLimited")
      } else {
        setError(failure)
      }
    } finally {
      clearTimeout(timer)
      if (request.current === controller) {
        request.current = null
        setBusy(false)
      }
    }
  }

  function showMatches(result: Awaited<ReturnType<typeof placeService.search>>) {
    setMatches(result.results)
    if (result.status === "manual_required") setError("noMatches")
    if (result.status === "ambiguous") setError("ambiguousPlaces")
  }

  useEffect(() => {
    if (!suggest || address.trim().length < 3) return
    const params = placeSearchSchema.safeParse({ address, city, province })
    if (!params.success) return
    const key = JSON.stringify(params.data)
    const timer = setTimeout(() => {
      if (latestSuggestions.current?.key === key) {
        setError(undefined)
        showMatches(latestSuggestions.current.result)
        return
      }
      void lookup((signal) => placeService.autocomplete(params.data, signal), (result) => {
        latestSuggestions.current = { key, result }
        showMatches(result)
      }, "searchFailed")
    }, 450)
    return () => clearTimeout(timer)
  }, [suggest, address, city, province])

  function search() {
    setSuggest(false)
    const params = placeSearchSchema.safeParse({ address, city, province })
    if (!params.success) {
      setError("invalidSearch")
      return
    }
    setMatches([])
    void lookup((signal) => placeService.search(params.data, signal), showMatches, "searchFailed")
  }

  function keepOriginalLocation() {
    if (!event) return
    cancelLookup()
    setSuggest(false)
    setMatches([])
    setAddress(event.location ?? "")
    setCity(event.city ?? "")
    setProvince(event.province ?? "")
    setVenue(({ entered }) => ({ entered }))
    setConfirmed(originalPlace)
    setCandidate(null)
    setChanged(false)
    setError(undefined)
  }

  function useCurrentLocation(readCoordinates: () => Promise<Coordinates>) {
    setSuggest(false)
    void lookup(async (signal) => {
      const pin = eventCoordinates.parse(await readCoordinates())
      if (signal.aborted) return
      try {
        return await placeService.reverse(pin, signal)
      } catch (error) {
        if (placeErrorStatus(error) === 429) throw error
        return { ...pin, suggestion: null }
      }
    }, (result) => {
      if (!result?.suggestion) {
        setError("reverseFailed")
        return
      }
      const { suggestion, latitude, longitude } = result
      setAddress(suggestion.location)
      setCity(suggestion.city)
      setProvince(suggestion.province)
      setVenue((current) => {
        if ((current.suggested ?? current.entered).trim() || !suggestion.venueName) return current
        return { ...current, suggested: suggestion.venueName }
      })
      setMatches([])
      setChanged(true)
      setConfirmed(null)
      setCandidate({
        locationSource: "manual",
        location: suggestion.location,
        city: suggestion.city,
        province: suggestion.province,
        countryCode: suggestion.countryCode,
        timezone: suggestion.timezone,
        latitude,
        longitude,
      })
    }, "currentFailed")
  }

  function recoverPlace(status: number) {
    const placeId = confirmed?.placeId
    if (!placeId || confirmed?.locationSource !== "geocoded") return false
    setConfirmed(null)
    setCandidate(null)
    if (status === 409) {
      setError("pinChanged")
      void lookup((signal) => placeService.resolve(placeId, signal), (place) => select(place, "pinChanged"), "placeUnavailable")
    } else {
      setError("placeUnavailable")
    }
    return true
  }

  function locationPayload(): EventLocationWrite | undefined {
    if (!confirmed) return
    const { latitude, longitude, placeId } = confirmed
    if (confirmed.locationSource === "geocoded" && placeId) {
      return { locationSource: "geocoded", locationConfirmed: true, placeId, confirmedCoordinates: { latitude, longitude } }
    }
    const result = manualLocationSchema.safeParse({
      ...confirmed,
      locationSource: "manual", locationConfirmed: true,
    })
    return result.success ? result.data : undefined
  }

  function registerRateLimit(error: unknown) {
    retryAt.current = placeRetryTime(error)
    setError("placeRateLimited")
  }

  function canWriteLocation() {
    return confirmed?.locationSource !== "geocoded" || Date.now() >= retryAt.current
  }

  return {
    registerRateLimit, canWriteLocation, address, city, province, venueName, changed, change, candidate, confirmed,
    matches, busy, error, search, select, confirm, useCurrentLocation, recoverPlace, locationPayload,
    keepOriginalLocation: event && changed ? keepOriginalLocation : undefined,
  }
}

export type EventLocation = ReturnType<typeof useEventLocation>
