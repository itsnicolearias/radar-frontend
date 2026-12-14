"use client"

import { SignalPulse } from "../signals/signal-pulse"
import { useUIStore } from "@radar/features"
import { CentralUserEffects } from "./radar-effects"
import { radarMotion as r } from "./radar-motion"

interface CentralUserMarkerProps {
  initial: string
  signal?: { label: string; onPress: () => void }
  label?: string
  motionEnabled: boolean | null
}

export function CentralUserMarker({ initial, label, motionEnabled, signal }: CentralUserMarkerProps) {
  const isModalOpen = useUIStore((state) => state.isModalOpen)

  return (
    <div
      className="absolute left-1/2 top-1/2 size-16 -translate-x-1/2 -translate-y-1/2"
      style={{ pointerEvents: "none", zIndex: isModalOpen ? 0 : 20 }}
    >
      {motionEnabled && !signal && <CentralUserEffects />}
      <div
        className="relative flex size-full items-center justify-center rounded-full border-2 bg-white text-lg font-bold text-black"
        style={signal ? { borderColor: "transparent" } : { borderColor: r.green, boxShadow: `0 0 16px ${r.green}80` }}
      >
        {initial}
      </div>
      {signal && !isModalOpen && <SignalPulse {...signal} animated={motionEnabled} />}
      <span className="absolute left-1/2 mt-2 -translate-x-1/2 whitespace-nowrap text-sm font-semibold" style={{ color: r.green }}>
        {label}
      </span>
    </div>
  )
}
