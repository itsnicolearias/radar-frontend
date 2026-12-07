"use client"

import type React from "react"
import { motion } from "framer-motion"
import { X } from "lucide-react"
import type { IEventResponse } from "@radar/types"
import { eventDetailFields, eventDetailLabels } from "./event-detail-fields"

interface EventDetailModalProps {
  event: IEventResponse
  onClose: () => void
  inProgress?: boolean
  labels?: Partial<typeof eventDetailLabels>
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({ event, onClose, inProgress, labels }) => {
  const copy = { ...eventDetailLabels, ...labels }

  return (
    <motion.div
      className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[9999] flex items-center justify-center p-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="bg-[#1A1A1A] rounded-3xl p-6 w-full max-w-sm max-h-full overflow-y-auto border border-[#00FFB3]/30 shadow-2xl">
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
        <p className="text-[#C5C5C5] text-base leading-relaxed">{event.description}</p>
        <div className="mt-6 space-y-2">
          {eventDetailFields(event, copy).map(({ key, label, value }) => (
            <p key={key} className="text-sm text-white"><strong>{label}</strong> {value}</p>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
