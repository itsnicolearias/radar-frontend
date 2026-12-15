"use client"

import { motion } from "framer-motion"
import { Radio } from "lucide-react"
import { signalStyle as s } from "../radar/radar-motion"

export function SignalBadge({ color = s.violet }: { color?: string }) {
  return (
    <span aria-hidden="true" className="grid size-6 place-content-center rounded-full border"
      style={{ backgroundColor: color, borderColor: s.ink, color: s.ink }}>
      <Radio size={15} />
    </span>
  )
}

export function SignalWaves({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
      style={{ left: `${x}%`, top: `${y}%`, width: size, height: size }}>
      {s.delays.map(delay => (
        <motion.span key={delay} className="absolute inset-0 rounded-full border"
          style={{ borderColor: s.haloWave }}
          initial={{ scale: 1, opacity: 0 }}
          animate={{ scale: [1, s.waveScale], opacity: [s.waveOpacity, 0] }}
          transition={{ duration: s.waveMs / 1000, delay: delay / 1000, repeat: Infinity, ease: "linear" }}
        />
      ))}
    </div>
  )
}

export function SignalPulse({ label, onPress, animated }: {
  label: string
  onPress: () => void
  animated: boolean | null
}) {
  const ring = "pointer-events-none absolute -inset-1 rounded-full"
  return (
    <>
      <span aria-hidden="true" className={ring} style={{ border: `2px solid ${s.halo}`, boxShadow: `0 0 10px ${s.glow}` }} />
      {animated && (
        <motion.span aria-hidden="true" className={ring} style={{ boxShadow: `0 0 12px 3px ${s.glow}` }}
          animate={{ scale: [1, s.pulseScale, 1], opacity: [s.pulseMin, s.pulseMax, s.pulseMin] }}
          transition={{ duration: s.pulseMs / 1000, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <button type="button" aria-label={label} onClick={onPress} style={{ outlineColor: s.halo, clipPath: "circle(50%)" }}
        className="pointer-events-auto absolute -right-5 -top-5 z-10 grid size-11 place-content-center rounded-full">
        <SignalBadge color={s.halo} />
      </button>
    </>
  )
}
