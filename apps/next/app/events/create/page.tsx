"use client"

import { Suspense, useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useLocale } from "next-intl"
import { ArrowLeft } from "lucide-react"
import { PlanFields, Preview } from "@radar/ui/events/plan-fields"
import {
  eventCategoryOptions,
  eventEditorMessages,
  useEventEditor,
  useEventForEdit,
  type EventEditorMessages,
} from "@radar/features"
import type { IEventResponse } from "@radar/types"
import { EventMedia } from "@radar/ui/events/event-metadata"
import { LocationPicker } from "./location-picker"

const inputClass =
  "w-full min-w-0 rounded-xl border border-[#00FFB3]/20 bg-[#1A3A4F] px-4 py-3 text-white outline-none focus:border-[#00FFB3]"

function EventForm({
  plan,
  event,
  labels,
  onSaved,
}: {
  plan: boolean
  event?: IEventResponse
  labels: EventEditorMessages
  onSaved: () => void
}) {
  const locale = useLocale()
  const editor = useEventEditor(event, onSaved, plan)
  const { fields, change, location, timezone, errors, saving, save, cover, selectCover } = editor
  const fileInput = useRef<HTMLInputElement>(null)
  const [coverPreview, setCoverPreview] = useState<string>()
  useEffect(() => {
    if (!(cover instanceof File)) {
      setCoverPreview(undefined)
      return
    }
    const url = URL.createObjectURL(cover)
    setCoverPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [cover])
  const message = (field: string) => labels[errors[field] as keyof EventEditorMessages]
  const fieldError = (field: string) =>
    message(field) && (
      <span role="alert" className="text-sm text-red-300">
        {message(field)}
      </span>
    )

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
      className="mx-auto max-w-3xl px-4 py-6 sm:px-6"
    >
      <fieldset disabled={saving} className="space-y-4 disabled:opacity-70">
        <label className="block space-y-2 text-sm">
          <span>{labels.title}</span>
          <input
            aria-label={labels.title}
            className={inputClass}
            value={fields.title}
            onChange={(event) => change("title", event.target.value)}
          />
          {fieldError("title")}
        </label>
        <div className="space-y-2 rounded-xl border border-[#00FFB3]/20 p-4 text-sm">
          <p className="font-semibold">{labels.cover}</p>
          {(coverPreview || event?.imageUrl) && (
            <EventMedia title={fields.title} url={coverPreview ?? event?.imageUrl ?? undefined} />
          )}
          <input ref={fileInput} type="file" hidden aria-label={labels.cover} accept="image/jpeg,image/png,image/webp"
            onChange={({ currentTarget }) => {
              if (currentTarget.files?.[0]) selectCover(currentTarget.files[0])
              currentTarget.value = ""
            }} />
          <button type="button" disabled={saving} onClick={() => fileInput.current?.click()}
            className="rounded-full border border-[#00FFB3]/50 px-4 py-2 font-semibold text-[#00FFB3]">
            {labels.selectCover}
          </button>
          {cover && <p>{cover.name}</p>}
          {(cover || errors.cover) && <button type="button" disabled={saving} className="text-[#00FFB3]" onClick={() => selectCover()}>{labels.discardCover}</button>}
          {fieldError("cover")}
        </div>
        <label className="block space-y-2 text-sm">
          <span>{labels.description}</span>
          <textarea
            aria-label={labels.description}
            className={inputClass}
            rows={4}
            value={fields.description}
            onChange={(event) => change("description", event.target.value)}
          />
          {fieldError("description")}
        </label>
        <PlanFields editor={editor} plan={plan} labels={labels} group={event?.hasWhatsAppGroup} />
        <LocationPicker
          location={location}
          labels={labels}
          error={message("location") || message("venueName")}
        />
        <label className="block space-y-2 text-sm">
          <span>{labels.category}</span>
          <input
            aria-label={labels.category}
            list="event-categories"
            className={inputClass}
            value={fields.category}
            onChange={(event) => change("category", event.target.value)}
          />
          <datalist id="event-categories">
            {eventCategoryOptions(locale).map(({ value, label }) => (
              <option key={value} value={value} label={label} />
            ))}
          </datalist>
          {fieldError("category")}
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          {(["startDate", "endDate"] as const).map((field) => (
            <label key={field} className="min-w-0 space-y-2 text-sm">
              <span>{labels[field]}</span>
              <input
                aria-label={labels[field]}
                type="datetime-local"
                className={inputClass}
                value={fields[field]}
                onChange={(event) => change(field, event.target.value)}
              />
              {fieldError(field)}
            </label>
          ))}
        </div>
        <p className="text-sm text-white/70">
          {timezone ? `${labels.venueTime} (${timezone})` : labels.localTime}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {(["maxAttendees", "price"] as const).map((field) => (
            <label key={field} className="min-w-0 space-y-2 text-sm">
              <span>{labels[field]}</span>
              <input
                aria-label={labels[field]}
                type="text"
                inputMode={field === "price" ? "decimal" : "numeric"}
                className={inputClass}
                value={fields[field]}
                onChange={(event) => change(field, event.target.value)}
              />
              {fieldError(field)}
            </label>
          ))}
        </div>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={fields.isPublic}
            onChange={(event) => change("isPublic", event.target.checked)}
          />
          {labels.isPublic}
        </label>
        <Preview editor={editor} plan={plan} labels={labels} />
        {fieldError("save")}
        <button
          type="submit"
          disabled={location.busy || saving}
          className="w-full rounded-full bg-[#00FFB3] py-4 font-semibold text-[#0E2A3E] disabled:opacity-50"
        >
          {saving ? labels.saving : event ? labels.save : plan ? labels.plan : labels.create}
        </button>
      </fieldset>
    </form>
  )
}

function EventEditorScreen({ labels, eventsPath }: { labels: EventEditorMessages; eventsPath: string }) {
  const router = useRouter()
  const params = useSearchParams()
  const eventId = params.get("eventId") ?? undefined
  const returnPath =
    eventId && params.get("fromDetail") === "1"
      ? `${eventsPath}?detail=${encodeURIComponent(eventId)}`
      : eventsPath
  const { event, loading } = useEventForEdit(eventId)
  const plan = eventId ? event?.eventType === "plan" : params.get("type") === "plan"

  return (
    <main className="min-h-screen bg-[#0E2A3E] pb-8 text-white">
      <header className="border-b border-[#00FFB3]/20 px-4 pb-4 pt-10 sm:px-6">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <button
            type="button"
            aria-label={labels.back}
            onClick={() => router.replace(returnPath)}
            className="rounded-full p-2 hover:bg-white/10"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          <h1 className="text-2xl font-bold">
            {plan ? (eventId ? labels.editPlan : labels.plan) : eventId ? labels.edit : labels.create}
          </h1>
        </div>
      </header>
      {loading ? (
        <p role="status" className="mx-auto max-w-3xl p-6">
          {labels.loading}
        </p>
      ) : eventId && !event ? (
        <p role="alert" className="mx-auto max-w-3xl p-6">
          {labels.unavailable}
        </p>
      ) : (
        <EventForm
          plan={plan}
          key={eventId ?? "create"}
          event={event}
          labels={labels}
          onSaved={() => router.replace(returnPath)}
        />
      )}
    </main>
  )
}

export default function CreateEventPage() {
  const locale = useLocale()
  const labels = eventEditorMessages(locale)
  return (
    <Suspense fallback={<p role="status">{labels.loading}</p>}>
      <EventEditorScreen labels={labels} eventsPath={`/${locale}/events`} />
    </Suspense>
  )
}
