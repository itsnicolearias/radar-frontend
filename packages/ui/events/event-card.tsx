"use client"

import type React from "react"
import { MapPin, Calendar, Users, Heart, DollarSign } from "lucide-react"
import { cn } from "../lib/utils"
import { formatEventDate, formatEventDistance } from "./event-detail-fields"

interface EventCardProps {
  title: string
  description?: string
  location: string
  startDate: string
  endDate?: string | null
  timezone?: string | null
  status?: string
  attendeesCount?: number
  price?: number
  distance?: number
  category?: string
  isInterested?: boolean
  isBoosted?: boolean
  photoUrl?: string
  onInterestClick?: () => void
  onClick?: () => void
  className?: string
  locale?: string
  labels?: {
    start: string
    end: string
    missing: string
    interested: string
    notInterested: string
    boosted: string
  }
}

export const EventCard: React.FC<EventCardProps> = ({
  title,
  description,
  location,
  startDate,
  endDate,
  timezone,
  status,
  attendeesCount = 0,
  price = 0,
  distance,
  category,
  isInterested = false,
  isBoosted = false,
  photoUrl,
  onInterestClick,
  onClick,
  className,
  locale = "es-AR",
  labels,
}) => {
  const text = labels ?? {
    start: "Inicio",
    end: "Finalización",
    missing: "Sin informar",
    interested: "Me interesa",
    notInterested: "No me interesa",
    boosted: "BOOSTED",
  }

  const formatDate = (date?: string | null) => formatEventDate(date ?? null, locale, timezone) ?? text.missing
  const distanceLabel = formatEventDistance(distance, locale)

  const initial = title.charAt(0).toUpperCase()

  return (
    <div
      className={cn(
        "bg-[#0a0e27] rounded-2xl border-2 border-[#1DE3F2]/20 overflow-hidden hover:border-[#00FFB3]/40 transition-all shadow-lg shadow-[#00FFB3]/10",
        isBoosted && "border-[#00FFB3] shadow-lg shadow-[#00FFB3]/40",
        className,
      )}
      onClick={onClick}
    >
      {(isBoosted || category || status) && (
        <div className="px-4 pt-3 flex gap-2">
          {isBoosted && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#00FFB3] text-black shadow-lg shadow-[#00FFB3]/30">
              {text.boosted}
            </span>
          )}
          {status && <span className="rounded-full border border-[#00FFB3]/30 px-3 py-1 text-xs font-semibold text-[#00FFB3]">{status}</span>}
          {category && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#FF005C]/20 text-[#FF005C] border border-[#FF005C]/30">
              {category}
            </span>
          )}
        </div>
      )}

      <div className="p-4">
        <div className="w-full aspect-video bg-linear-to-br from-[#00FFB3]/20 to-[#1DE3F2]/20 rounded-xl flex items-center justify-center overflow-hidden border border-[#1DE3F2]/20">
          {photoUrl ? (
            <img src={photoUrl || "/placeholder.svg"} alt={title} className="w-full h-full object-cover" />
          ) : (
            <span className="text-[#00FFB3] text-6xl font-bold">{initial}</span>
          )}
        </div>
      </div>

      <div className="px-4 pb-4 space-y-3">
        <h3 className="text-white font-bold text-lg">{title}</h3>

        {description && <p className="text-[#C5C5C5] text-sm line-clamp-2">{description}</p>}

        <div className="flex items-center gap-4 text-sm text-[#8B8B8B]">
          <div className="flex items-center gap-1">
            <MapPin className="w-4 h-4 text-[#00FFB3]" />
            <span>{location}</span>
            {distanceLabel && <span className="text-[#00FFB3]">· {distanceLabel}</span>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm text-[#8B8B8B]">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#1DE3F2]" />
            <div>
              <div>{text.start} · <time dateTime={startDate}>{formatDate(startDate)}</time></div>
              <div>{text.end} · <time dateTime={endDate ?? undefined}>{formatDate(endDate)}</time></div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Users className="w-4 h-4 text-[#00FFB3]" />
            <span>{attendeesCount}</span>
          </div>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation()
            onInterestClick?.()
          }}
          className={cn(
            "w-full py-3 rounded-full font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg",
            isInterested
              ? "bg-[#00FFB3] text-black hover:opacity-90 shadow-[#00FFB3]/30"
              : "bg-[#00FFB3]/10 text-[#00FFB3] hover:bg-[#00FFB3]/20 border border-[#00FFB3]/30",
          )}
        >
          <Heart className={cn("w-4 h-4", isInterested && "fill-current")} />
          {isInterested ? text.notInterested : text.interested}
        </button>

        {price > 0 && (
          <div className="flex items-center gap-1 text-white">
            <DollarSign className="w-4 h-4 text-[#00FFB3]" />
            <span className="font-semibold">${price}</span>
          </div>
        )}
      </div>
    </div>
  )
}

