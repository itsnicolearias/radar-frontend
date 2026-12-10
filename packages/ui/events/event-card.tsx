"use client"

import type React from "react"
import { MapPin, Calendar, Heart } from "lucide-react"
import type { IEventResponse } from "@radar/types"
import { EventMedia, EventMetadata, EventSourceBadge } from "./event-metadata"
import { eventPresentation } from "./event-presentation"
import { FeedbackView } from "../feedback/feedback-view"
import { feedbackMotion as m, type FeedbackCue } from "../feedback/feedback-motion"
import { radarMotion as r } from "../radar/radar-motion"
import { cn } from "../lib/utils"
import { formatEventDate, formatEventDistance } from "./event-detail-fields"

interface EventCardProps {
  event: IEventResponse
  status?: string
  isInterested?: boolean
  interestPending?: boolean
  interestCue?: FeedbackCue
  claimInterest?: (cue: FeedbackCue) => boolean
  onInterestClick?: () => void
  onClick?: () => void
  actions?: React.ReactNode
  className?: string
  locale?: string
  labels?: {
    start: string
    end: string
    missing: string
    interested: string
    notInterested: string
  }
}

export const EventCard: React.FC<EventCardProps> = ({
  event,
  status,
  isInterested = false,
  interestPending,
  interestCue,
  claimInterest,
  onInterestClick,
  onClick,
  actions,
  className,
  locale = "es-AR",
  labels,
}) => {
  const { title, description, location, startDate, endDate, timezone, distance, category } = event
  const { badge, fields, imageUrl } = eventPresentation(event, locale)
  const text = labels ?? {
    start: "Inicio",
    end: "Finalización",
    missing: "Sin informar",
    interested: "Me interesa",
    notInterested: "No me interesa",
  }

  const formatDate = (date?: string | null) => formatEventDate(date ?? null, locale, timezone) ?? text.missing
  const distanceLabel = formatEventDistance(distance, locale)

  return (
    <div
      className={cn(
        "bg-[#0a0e27] rounded-2xl border-2 border-[#1DE3F2]/20 overflow-hidden hover:border-[#00FFB3]/40 transition-colors shadow-lg shadow-[#00FFB3]/10",
        className,
      )}
      style={{ "--card-press-scale": m.cardScale, "--card-press-duration": `${r.pressMs}ms` } as React.CSSProperties}
      onClick={onClick}
    >
      {(badge || category || status) && (
        <div className="px-4 pt-3 flex flex-wrap gap-2">
          <EventSourceBadge label={badge} />
          {status && <span className="rounded-full border border-[#00FFB3]/30 px-3 py-1 text-xs font-semibold text-[#00FFB3]">{status}</span>}
          {category && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#FF005C]/20 text-[#FF005C] border border-[#FF005C]/30">
              {category}
            </span>
          )}
        </div>
      )}

      <div className="p-4 motion-safe:transition-[opacity,scale] motion-safe:duration-[var(--card-press-duration)] motion-safe:active:scale-[var(--card-press-scale)] motion-safe:active:opacity-90">
        <EventMedia title={title} url={imageUrl} />
      </div>

      <div className="px-4 pb-4 space-y-3">
        <h3 className="text-white font-bold text-lg">
          {onClick ? <button type="button" className="text-left text-lg font-bold hover:underline" onClick={(event) => {
            event.stopPropagation()
            onClick()
          }}>{title}</button> : title}
        </h3>

        {description && <p className="text-[#C5C5C5] text-sm line-clamp-2">{description}</p>}

        {(location || distanceLabel) && (
          <div className="flex items-center gap-1 text-sm text-[#8B8B8B]">
            <MapPin className="w-4 h-4 shrink-0 text-[#00FFB3]" />
            {location && <span>{location}</span>}
            {distanceLabel && <span className="text-[#00FFB3]">{location && "· "}{distanceLabel}</span>}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 text-sm text-[#8B8B8B]">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#1DE3F2]" />
            <div>
              <div>{text.start} · <time dateTime={startDate}>{formatDate(startDate)}</time></div>
              <div>{text.end} · <time dateTime={endDate ?? undefined}>{formatDate(endDate)}</time></div>
            </div>
          </div>
        </div>

        <EventMetadata fields={fields} />

        <FeedbackView effect="confirm" cue={interestCue} claim={claimInterest}>
          <button
            type="button"
            aria-pressed={isInterested}
            aria-busy={interestPending}
            disabled={interestPending}
            onClick={(e) => {
              e.stopPropagation()
              onInterestClick?.()
            }}
            className={cn(
              "w-full py-3 rounded-full font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-70",
              isInterested
                ? "bg-[#00FFB3] text-black hover:opacity-90 shadow-[#00FFB3]/30"
                : "bg-[#00FFB3]/10 text-[#00FFB3] hover:bg-[#00FFB3]/20 border border-[#00FFB3]/30",
            )}
          >
            <Heart className={cn("w-4 h-4", isInterested && "fill-current")} />
            {isInterested ? text.notInterested : text.interested}
          </button>
        </FeedbackView>
        {actions}
      </div>
    </div>
  )
}

