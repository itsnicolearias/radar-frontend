import { radarMotion } from "./radar-motion"

interface AmbientParticle {
  x: number
  y: number
  dx: number
  dy: number
  size: number
  periodMs: number
  color: string
  opacity: number
  peakOpacity: number
}

const { green, cyan } = radarMotion

// Positions are percentages of the field. Sizes and drift are CSS px or native dp.
export const ambientParticles = [
  { x: 24, y: 26, dx:  9, dy: -8, size: 2,   periodMs: 5600, color: cyan,  opacity: 0.18, peakOpacity: 0.38 },
  { x: 55, y: 12, dx: -8, dy: 10, size: 1.5, periodMs: 6900, color: green, opacity: 0.19, peakOpacity: 0.34 },
  { x: 72, y: 26, dx:  8, dy:  9, size: 3,   periodMs: 8200, color: cyan,  opacity: 0.16, peakOpacity: 0.35 },
  { x: 85, y: 48, dx: -9, dy:  6, size: 2,   periodMs: 6200, color: green, opacity: 0.14, peakOpacity: 0.31 },
  { x: 63, y: 70, dx:  8, dy:  9, size: 3.2, periodMs: 9400, color: cyan,  opacity: 0.19, peakOpacity: 0.39 },
  { x: 39, y: 83, dx: -9, dy: -7, size: 1.5, periodMs: 7500, color: green, opacity: 0.17, peakOpacity: 0.35 },
  { x: 22, y: 65, dx:  7, dy:  8, size: 2.5, periodMs: 8800, color: green, opacity: 0.16, peakOpacity: 0.34 },
  { x: 12, y: 45, dx:  9, dy: -6, size: 1,   periodMs: 9600, color: cyan,  opacity: 0.19, peakOpacity: 0.33 },
] as const satisfies readonly AmbientParticle[]

export const ambientDepth = [
  { x: 42, y: 44, radius: 52, color: green, opacity: 0.105 },
  { x: 64, y: 66, radius: 36, color: cyan, opacity: 0.07 },
] as const

export const ambientMotion = {
  peakScale: 1.24,
  easing: [0.42, 0, 0.58, 1],
} as const
