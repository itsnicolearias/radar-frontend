import { useCallback, useRef } from "react"

export const radarMotion = {
  green: "#00FFB3",
  cyan: "#1DE3F2",
  pink: "#FF005C",
  scanMs: 4000,
  trailOpacity: 0.32,
  scanGlowOpacity: 0.3,
  edge: 0.85,
  waveMs: 3000,
  waveDelays: [0, 1000, 2000],
  waveStart: 0.18,
  waveRise: 0.14,
  waveOpacity: 0.42,
  waveActiveOpacity: 0.66,
  pingMs: 2200,
  pingDelays: [0, 500, 1000],
  pingEnd: 1.48,
  pingOpacity: 0.52,
  glowMs: 2400,
  glowMin: 0.16,
  glowMax: 0.48,
  detectionMs: 420,
  detectionPeak: 1.3,
  detectionPeakAt: 0.6,
  pressScale: 0.95,
  pressMs: 110,
  selectionMs: 600,
  selectionOpacity: 0.85,
} as const

// Normalized artwork shares the same pivot and radius on both platforms.
export const scanTrail = "M50 50 L10.6 19.2 A50 50 0 0 1 50 0 Z"

export interface MarkerMotionProps {
  motionEnabled: boolean | null
  selected: boolean
  claimDetection: (id: string) => boolean
}

export function useRadarDetections() {
  const seen = useRef(new Set<string>())

  return useCallback((id: string) => {
    if (seen.current.has(id)) return false
    seen.current.add(id)
    return true
  }, [])
}

export const signalStyle = {
  violet: "#A875FF",
  halo: radarMotion.pink,
  glow: `${radarMotion.pink}80`,
  haloWave: `${radarMotion.pink}59`,
  wave: "rgba(168, 117, 255, 0.35)",
  ink: "#000000",
  card: "rgba(168, 117, 255, 0.08)",
  pulseMs: 2000,
  pulseMin: 0.35,
  pulseMax: 0.75,
  pulseScale: 1.05,
  waveMs: 2400,
  delays: [0, 1200],
  waveScale: 1.6,
  waveOpacity: 0.45,
} as const

// Keep visual sizing independent of the event projection's collision grid.
export const eventMarker = {
  diameter: Math.round(48 * 1.1),
  iconSize: 28,
  background: radarMotion.pink,
  icon: "#FFFFFF",
  glow: "0 0 8px rgba(255, 0, 92, 0.45), 0 0 16px rgba(255, 0, 92, 0.2)",
  hoverGlow: "0 0 10px rgba(255, 0, 92, 0.55), 0 0 18px rgba(255, 0, 92, 0.25)",
} as const
