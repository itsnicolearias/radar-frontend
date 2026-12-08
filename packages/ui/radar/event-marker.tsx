"use client"

import type React from "react"

import { motion } from "framer-motion"
import { CalendarDays } from "lucide-react"
import { EVENT_MARKER_SIZE } from "../../features/radar/event-projection"
import type { IEventResponse } from "@radar/types"

interface EventMarkerProps {
  event: IEventResponse
  position: { x: number; y: number }
  onClick: () => void
  index: number
}

export const EventMarker: React.FC<EventMarkerProps> = ({ event, position, onClick, index }) => {
  return (
    <motion.button
      type="button"
      aria-label={event.title}
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.05 }}
      className="absolute flex cursor-pointer items-center justify-center rounded-full border-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF9CBD]"
      style={{
        left: `${position.x}%`,
        top: `${position.y}%`,
        width: EVENT_MARKER_SIZE,
        height: EVENT_MARKER_SIZE,
        translate: "-50% -50%",
        backgroundColor: "#2B0C1D",
        borderColor: "#FF005C",
        color: "#FF78AD",
        boxShadow: "0 0 0 4px rgba(255, 0, 92, 0.15), 0 0 12px rgba(255, 0, 92, 0.35)",
        zIndex: 25,
      }}
      onClick={onClick}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
    >
      <CalendarDays size={22} aria-hidden="true" />
    </motion.button>
  )
}
