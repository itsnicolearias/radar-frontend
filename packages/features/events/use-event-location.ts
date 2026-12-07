import { useEffect, useRef, useState } from "react"
import { eventCoordinates, manualLocationSchema, placeErrorStatus, placeRetryTime, placeSearchSchema, placeService } from "@radar/api"
import type { EventLocationWrite, EventPlace, GeocodedPlace, IEventResponse } from "@radar/types"
import type { Coordinates } from "./event-location"

type LookupError = "noMatches" | "ambiguousPlaces" | "searchFailed" | "currentFailed" | "invalidSearch"
  | "invalidCoordinates" | "manualFieldsRequired" | "invalidTimezone" | "reverseFailed" | "pinChanged"
  | "placeUnavailable" | "placeRateLimited"

export function useEventLocation(event?: IEventResponse) {
  const [address, setAddress] = useState(event?.location ?? "")
  const [city, setCity] = useState(event?.city ?? "")
  const [province, setProvince] = useState(event?.province ?? "")
  const [countryCode, setCountryCode] = useState(event?.countryCode ?? "AR")
  const [timezone, setTimezone] = useState(event?.timezone ?? "")
  const [venueName, setVenueName] = useState(event?.venueName ?? "")
  const [changed, setChanged] = useState(false)
  const [candidate, setCandidate] = useState<EventPlace | null>(null)
  const [confirmed, setConfirmed] = useState<EventPlace | null>(() => {
    const pin = eventCoordinates.safeParse(event)
    return event?.location && pin.success ? { ...event, ...pin.data, location: event.location } : null
  })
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

  function change(field: "address" | "city" | "province" | "countryCode" | "timezone" | "venueName", value: string) {
    const values = { address, city, province, countryCode, timezone, venueName }
    if (value === values[field]) return
    const setters = { address: setAddress, city: setCity, province: setProvince, countryCode: setCountryCode, timezone: setTimezone, venueName: setVenueName }
    setters[field](value)
    if (field === "venueName") return

    cancelLookup()
    setError(undefined)
    if (field === "timezone") {
      if (confirmed && confirmed.locationSource !== "geocoded") {
        setCandidate({ ...confirmed, locationSource: "manual" })
        setConfirmed(null)
        setChanged(true)
      }
      return
    }

    setMatches([])
    setConfirmed(null)
    setChanged(true)
    if (candidate?.locationSource === "manual") return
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
    setCountryCode(place.countryCode)
    setTimezone(place.timezone)
    if (message !== "pinChanged") setVenueName(place.venueName ?? "")
    setChanged(true)
    setConfirmed(null)
    setCandidate({ ...place, locationSource: "geocoded" })
    setError(message)
  }

  function showManualPin(pin: Coordinates) {
    cancelLookup()
    setSuggest(false)
    setMatches([])
    setChanged(true)
    setConfirmed(null)
    setCandidate({ ...pin, location: address.trim(), locationSource: "manual" })
    setError(undefined)
  }

  function confirm() {
    if (!candidate || busy) return
    if (candidate.locationSource === "manual") {
      const result = manualLocationSchema.safeParse({
        ...candidate, location: address, city, province, countryCode: countryCode.trim().toUpperCase(), timezone, locationConfirmed: true,
      })
      if (!result.success) {
        setError(result.error.issues.some(({ path }) => path[0] === "timezone") ? "invalidTimezone" : "manualFieldsRequired")
        return
      }
      setConfirmed(result.data)
    } else {
      setConfirmed(candidate)
    }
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
    const params = placeSearchSchema.safeParse({ address, city, province, countryCode: countryCode.trim().toUpperCase() || undefined })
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
  }, [suggest, address, city, province, countryCode])

  function search() {
    setSuggest(false)
    const params = placeSearchSchema.safeParse({ address, city, province, countryCode: countryCode.trim().toUpperCase() || undefined })
    if (!params.success) {
      setError("invalidSearch")
      return
    }
    setMatches([])
    void lookup((signal) => placeService.search(params.data, signal), showMatches, "searchFailed")
  }

  function previewManual(latitude: string, longitude: string) {
    const parse = (value: string) => /^-?\d*(?:[.,]\d+)?$/.test(value.trim()) && value.trim()
      ? Number(value.replace(",", ".")) : NaN
    const pin = eventCoordinates.safeParse({ latitude: parse(latitude), longitude: parse(longitude) })
    if (!pin.success) {
      setError("invalidCoordinates")
      return
    }
    showManualPin(pin.data)
  }

  function useCurrentLocation(readCoordinates: () => Promise<Coordinates>) {
    setSuggest(false)
    void lookup(async () => eventCoordinates.parse(await readCoordinates()), showManualPin, "currentFailed", false)
  }

  function reverse() {
    if (!candidate || candidate.locationSource !== "manual") return
    void lookup((signal) => placeService.reverse(candidate, signal), ({ latitude, longitude, suggestion }) => {
      if (!suggestion) {
        setError("reverseFailed")
        return
      }
      setAddress(suggestion.location)
      setCity(suggestion.city)
      setProvince(suggestion.province)
      setCountryCode(suggestion.countryCode)
      setTimezone(suggestion.timezone)
      if (!venueName.trim() && suggestion.venueName) setVenueName(suggestion.venueName)
      setCandidate({ ...candidate, latitude, longitude })
    }, "reverseFailed")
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
    const { latitude, longitude, placeId, location: locationText } = confirmed
    if (confirmed.locationSource === "geocoded" && placeId) {
      return { locationSource: "geocoded", locationConfirmed: true, placeId, confirmedCoordinates: { latitude, longitude } }
    }
    const result = manualLocationSchema.safeParse({
      latitude, longitude, location: locationText, city, province, countryCode: countryCode.trim().toUpperCase(), timezone,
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
    registerRateLimit, canWriteLocation, address, city, province, countryCode, timezone, venueName, changed, change, candidate, confirmed,
    matches, busy, error, search, select, confirm, previewManual, useCurrentLocation, reverse, recoverPlace, locationPayload,
  }
}

export type EventLocation = ReturnType<typeof useEventLocation>
