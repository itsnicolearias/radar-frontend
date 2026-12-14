"use client"

import { SignalPulse } from "../signals/signal-pulse"
import { motion } from "framer-motion"
import { useUIStore } from "@radar/features"
import type { IRadarUser } from "@radar/types"
import { MarkerMotion, markerPressTransition } from "./marker-motion"
import { signalStyle, radarMotion as r, type MarkerMotionProps } from "./radar-motion"

interface UserMarkerProps extends MarkerMotionProps {
  user: IRadarUser
  position: { x: number; y: number }
  hasSignal: boolean
  signalLabel: string
  onClick: () => void
  onSelectSignal: () => void
}

export function UserMarker({ user, position, hasSignal, signalLabel, onClick, onSelectSignal, ...feedback }: UserMarkerProps) {
  const isModalOpen = useUIStore((state) => state.isModalOpen)

  return (
    <div
      className="absolute size-12"
      style={{
        left: `${position.x}%`,
        top: `${position.y}%`,
        translate: "-50% -50%",
        zIndex: isModalOpen ? 0 : 5,
        pointerEvents: isModalOpen ? "none" : "auto",
      }}
    >
      <MarkerMotion id={`user:${user.userId}`} color={hasSignal ? signalStyle.violet : r.green} {...feedback}>
        <motion.button
          type="button"
          aria-label={user.displayName}
          onClick={onClick}
          className={`relative flex size-full cursor-pointer items-center justify-center rounded-full border-2 bg-white text-sm font-semibold text-black ${feedback.motionEnabled ? "pointer-fine:hover:scale-110" : ""}`}
          style={hasSignal ? { borderColor: "transparent" } : { borderColor: r.green, boxShadow: `0 0 15px ${r.green}80` }}
          whileTap={feedback.motionEnabled ? { scale: r.pressScale } : undefined}
          transition={markerPressTransition}
        >
          {user.displayName?.[0]?.toUpperCase()}
        </motion.button>
      </MarkerMotion>
      {hasSignal && !isModalOpen && <SignalPulse label={signalLabel} onPress={onSelectSignal} animated={feedback.motionEnabled} />}
    </div>
  )
}
