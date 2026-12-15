"use client"

import { useId, useState, type FC } from "react"
import { X } from "lucide-react"
import type { IEventResponse } from "@radar/types"
import { useAuthStore } from "../../features/auth/use-auth-store"
import { canEditOwnEvent } from "../../features/events/event-source"
import { useEventDetails } from "../../features/events/use-event-details"
import { EventMedia, EventMetadata, EventSourceBadge } from "./event-metadata"
import { eventPresentation } from "./event-presentation"
import { eventDescriptionPreview, eventDetailFields, eventDetailLabels } from "./event-detail-fields"
import { FeedbackDialog } from "../feedback/dialog"

interface EventDetailModalProps {
  event: IEventResponse
  onClose: () => void
  onEdit?: (eventId: string) => void
  editLabel?: string
  inProgress?: boolean
  loadDetails?: boolean
  labels?: Partial<typeof eventDetailLabels>
}

function EventDescription({ text, labels }: { text: string; labels: typeof eventDetailLabels }) {
  const id = useId()
  const [expanded, setExpanded] = useState(false)
  const preview = eventDescriptionPreview(text)

  return (
    <div>
      <p id={id} className="whitespace-pre-line break-words text-[#C5C5C5] text-base leading-relaxed">
        {expanded ? text : preview ?? text}
      </p>
      {preview && (
        <button type="button" aria-expanded={expanded} aria-controls={id}
          className="py-2 text-sm font-semibold text-[#00FFB3] hover:underline"
          onClick={() => setExpanded(!expanded)}>
          {expanded ? labels.readLess : labels.readMore}
        </button>
      )}
    </div>
  )
}

export const EventDetailModal: FC<EventDetailModalProps> = ({ event: summary, onClose, onEdit, editLabel = "Editar", inProgress, loadDetails = false, labels }) => {
  const copy = { ...eventDetailLabels, ...labels }

  const userId = useAuthStore((state) => state.user?.userId)
  const event = useEventDetails(summary, loadDetails)
  const { badge, imageUrl, fields } = eventPresentation(event, copy.dateLocale)

  return (
    <FeedbackDialog onClose={onClose} label={event.title}
      overlayClass="fixed inset-0 bg-black/90 backdrop-blur-sm z-[9999] flex items-center justify-center p-8"
      panelClass="bg-[#1A1A1A] rounded-3xl p-6 w-full max-w-sm max-h-full overflow-y-auto border border-[#00FFB3]/30 shadow-2xl"
    >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white">{event.title}</h2>
          <button
            type="button"
            aria-label={copy.close}
            onClick={onClose}
            className="w-10 h-10 shrink-0 bg-[#0D0D0D] rounded-full flex items-center justify-center transition-transform hover:scale-110 border border-transparent hover:border-[#00FFB3]/30"
          >
            <X className="w-5 h-5 text-[#C5C5C5]" />
          </button>
        </div>
        {inProgress && (
          <p className="mb-3 text-sm font-semibold text-[#FF9CBD]">{copy.inProgress}</p>
        )}
        <div className="space-y-3">
          <EventSourceBadge label={badge} />
          <EventMedia title={event.title} url={imageUrl} />
          {event.description?.trim() && <EventDescription key={event.eventId} text={event.description.trim()} labels={copy} />}
          <EventMetadata fields={fields} />
        </div>
        <div className="mt-6 space-y-2">
          {eventDetailFields(event, copy).map(({ key, label, value }) => (
            <p key={key} className="text-sm text-white"><strong>{label}</strong> {value}</p>
          ))}
        </div>
        {onEdit && canEditOwnEvent(event, userId) && (
          <button type="button" onClick={() => onEdit(event.eventId)}
            className="mt-4 w-full rounded-full bg-[#00FFB3] px-4 py-2 font-semibold text-black">
            {editLabel}
          </button>
        )}
    </FeedbackDialog>
  )
}
