"use client"

import { motion } from "framer-motion"
import { CalendarDays } from "lucide-react"
import { EVENT_MARKER_SIZE } from "../../features/radar/event-projection"
import type { IEventResponse } from "@radar/types"
import { MarkerMotion, markerPressTransition } from "./marker-motion"
import { radarMotion as r, type MarkerMotionProps } from "./radar-motion"

interface EventMarkerProps extends MarkerMotionProps {
  event: IEventResponse
  position: { x: number; y: number }
  onClick: () => void
}

export function EventMarker({ event, position, onClick, ...feedback }: EventMarkerProps) {
  return (
    <div
      className="absolute z-25"
      style={{
        left: `${position.x}%`,
        top: `${position.y}%`,
        width: EVENT_MARKER_SIZE,
        height: EVENT_MARKER_SIZE,
        translate: "-50% -50%",
      }}
    >
      <MarkerMotion id={`event:${event.eventId}`} color={r.pink} {...feedback}>
        <motion.button
          type="button"
          aria-label={event.title}
          className={`flex size-full cursor-pointer items-center justify-center rounded-full border-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF9CBD] ${feedback.motionEnabled ? "pointer-fine:hover:scale-110" : ""}`}
          style={{
            backgroundColor: "#2B0C1D",
            borderColor: r.pink,
            color: "#FF78AD",
            boxShadow: `0 0 0 4px ${r.pink}26, 0 0 12px ${r.pink}59`,
          }}
          onClick={onClick}
          whileTap={feedback.motionEnabled ? { scale: r.pressScale } : undefined}
          transition={markerPressTransition}
        >
          <CalendarDays size={22} aria-hidden="true" />
        </motion.button>
      </MarkerMotion>
    </div>
  )
}
