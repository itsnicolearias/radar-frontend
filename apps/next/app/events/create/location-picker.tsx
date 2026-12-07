"use client"

import { useState } from "react"
import { MapPin } from "lucide-react"
import { eventMapTiles, EVENT_MAP_TILE_SIZE, EVENT_MAP_COPYRIGHT, type Coordinates, type EventEditorMessages, type EventLocation } from "@radar/features"

const secondary = "rounded-xl border border-[#00FFB3]/40 px-3 py-2 text-[#00FFB3] disabled:opacity-50"

function readBrowserCoordinates(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation unavailable"))
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      reject,
      { timeout: 12_000, maximumAge: 0 },
    )
  })
}

function LocationMap({ point, labels, onConfirm }: {
  point: Coordinates
  labels: EventEditorMessages
  onConfirm?: () => void
}) {
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading")
  const [attempt, setAttempt] = useState(0)

  return (
    <div className="space-y-2">
      <div className="relative h-[180px] w-full max-w-[320px] overflow-hidden rounded-xl bg-[#1A3A4F]" role="img" aria-label={labels.map}>
        {eventMapTiles(point).map(({ url, left, top, center }) => (
          <img
            key={`${url}:${attempt}`}
            src={url}
            alt=""
            onLoad={center ? () => setStatus("ready") : undefined}
            onError={center ? () => setStatus("failed") : undefined}
            className="absolute max-w-none"
            style={{ left: `calc(50% + ${left}px)`, top: 90 + top, width: EVENT_MAP_TILE_SIZE, height: EVENT_MAP_TILE_SIZE }}
          />
        ))}
        <MapPin className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-full fill-[#00FFB3] text-[#0E2A3E]" />
      </div>
      <div className="flex w-full max-w-[320px] flex-wrap justify-between gap-x-3 text-xs text-white/70">
        <span>{point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}</span>
      </div>
      {status === "loading" && <p role="status" className="text-sm">{labels.loadingMap}</p>}
      {status === "failed" && (
        <div role="alert" className="text-sm text-red-300">
          {labels.mapUnavailable}{" "}
          <button type="button" className="underline" onClick={() => { setStatus("loading"); setAttempt(attempt + 1) }}>
            {labels.retryMap}
          </button>
        </div>
      )}
      {onConfirm && (
        <>
          <p className="text-sm text-white/70">{labels.checkPin}</p>
          <button type="button" className={secondary} disabled={status !== "ready"} onClick={onConfirm}>{labels.confirm}</button>
        </>
      )}
    </div>
  )
}

export function PlaceAttribution() {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-white/70">
      <a href="https://www.geoapify.com/" target="_blank" rel="noopener" className="underline">Powered by Geoapify</a>
      <a href={EVENT_MAP_COPYRIGHT} target="_blank" rel="noopener" className="underline">© OpenStreetMap contributors</a>
    </div>
  )
}

export function LocationPicker({ location, labels, error }: {
  location: EventLocation
  labels: EventEditorMessages
  error?: string
}) {
  const point = location.candidate ?? location.confirmed
  const [latitude, setLatitude] = useState("")
  const [longitude, setLongitude] = useState("")
  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        {(["address", "city", "province", "countryCode", "venueName"] as const).map((field) => (
          <label key={field} className={`space-y-1 text-sm ${field === "address" ? "sm:col-span-2" : ""}`}>
            <span>{labels[field]}</span>
            <input
              value={location[field]}
              onChange={(event) => location.change(field, event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") { event.preventDefault(); if (!location.busy) location.search() }
              }}
              autoComplete="off"
              placeholder={field === "address" ? labels.addressPlaceholder : undefined}
              className="w-full rounded-xl border border-[#00FFB3]/20 bg-[#1A3A4F] px-3 py-2 text-white"
            />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={secondary} disabled={location.busy} onClick={location.search}>{labels.search}</button>
        <button type="button" className={secondary} disabled={location.busy} onClick={() => location.useCurrentLocation(readBrowserCoordinates)}>
          {labels.currentLocation}
        </button>
      </div>
      {location.busy && <p role="status" className="text-sm">{labels.lookingUp}</p>}
      {location.error && <p role="alert" className="text-sm text-red-300">{labels[location.error]}</p>}
      {!!location.matches.length && (
        <ul className="divide-y divide-white/10 overflow-hidden rounded-xl bg-[#1A3A4F]">
          {location.matches.map((match) => (
            <li key={`${match.location}:${match.latitude}:${match.longitude}`}>
              <button type="button" className="w-full px-4 py-3 text-left text-sm hover:bg-white/10" onClick={() => location.select(match)}>
                {[match.venueName, match.location, match.city, match.province].filter(Boolean).join(" · ")}
              </button>
            </li>
          ))}
        </ul>
      )}
      <PlaceAttribution />
      {point?.precision === "approximate" && <p role="status" className="text-sm">{labels.approximate}</p>}
      {(location.candidate?.locationSource === "manual" || location.confirmed?.locationSource === "manual") && (
        <label className="block space-y-1 text-sm">
          <span>{labels.timezone}</span>
          <input value={location.timezone} onChange={(event) => location.change("timezone", event.target.value)}
            placeholder="America/Argentina/Buenos_Aires"
            className="w-full rounded-xl border border-[#00FFB3]/20 bg-[#1A3A4F] px-3 py-2 text-white" />
        </label>
      )}
      {location.candidate?.locationSource === "manual" &&
        <button type="button" className={secondary} disabled={location.busy} onClick={location.reverse}>{labels.reverse}</button>}
      <details>
        <summary className="cursor-pointer text-sm text-[#00FFB3]">{labels.manual}</summary>
        <div className="my-2 flex flex-wrap items-end gap-2">
          <label className="text-sm">
            {labels.latitude}
            <input inputMode="decimal" value={latitude} onChange={(event) => setLatitude(event.target.value)}
              className="mt-1 block w-32 rounded-lg bg-[#1A3A4F] px-2 py-2" />
          </label>
          <label className="text-sm">
            {labels.longitude}
            <input inputMode="decimal" value={longitude} onChange={(event) => setLongitude(event.target.value)}
              className="mt-1 block w-32 rounded-lg bg-[#1A3A4F] px-2 py-2" />
          </label>
          <button type="button" className={secondary} onClick={() => location.previewManual(latitude, longitude)}>{labels.preview}</button>
        </div>
      </details>
      {point && <LocationMap key={`${point.latitude}:${point.longitude}`} point={point} labels={labels} onConfirm={location.candidate && !location.busy ? location.confirm : undefined} />}
      {location.confirmed && <p role="status" className="text-sm text-[#00FFB3]">{labels.confirmed}</p>}
      {error && (error !== labels.unconfirmedLocation || !location.confirmed) && <p role="alert" className="text-sm text-red-300">{error}</p>}
    </div>
  )
}
