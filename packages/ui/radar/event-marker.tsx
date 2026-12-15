"use client"

import { motion } from "framer-motion"
import { CalendarDays } from "lucide-react"
import type { IEventResponse } from "@radar/types"
import { MarkerMotion } from "./marker-motion"
import { eventMarker, radarMotion as r, type MarkerMotionProps } from "./radar-motion"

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
        width: eventMarker.diameter,
        height: eventMarker.diameter,
        translate: "-50% -50%",
      }}
    >
      <MarkerMotion id={`event:${event.eventId}`} color={r.pink} {...feedback}>
        <motion.button
          type="button"
          aria-label={event.eventType === "plan" ? `Plan · ${event.title}` : event.title}
          className="flex size-full cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF9CBD]"
          style={{ backgroundColor: eventMarker.background, color: eventMarker.icon }}
          animate={{ scale: 1, boxShadow: eventMarker.glow }}
          whileHover={feedback.motionEnabled ? { scale: 1.1, boxShadow: eventMarker.hoverGlow } : undefined}
          whileTap={feedback.motionEnabled ? { scale: r.pressScale, transition: { duration: 0.12 } } : undefined}
          transition={{ duration: feedback.motionEnabled ? 0.2 : 0, ease: "easeOut" }}
          onClick={onClick}
        >
          <CalendarDays size={eventMarker.iconSize} absoluteStrokeWidth strokeWidth={2} aria-hidden="true" />
        </motion.button>
      </MarkerMotion>
    </div>
  )
}
