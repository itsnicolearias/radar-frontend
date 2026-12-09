"use client"

import { useEffect, useId, useState, type RefObject } from "react"
import { motion } from "framer-motion"
import { radarMotion as r, scanTrail } from "./radar-motion"

export function useRadarMotionEnabled(ref: RefObject<HTMLDivElement | null>) {
  const [enabled, setEnabled] = useState<boolean | null>(null)

  useEffect(() => {
    const radar = ref.current
    if (!radar) return
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)")
    let inView = "IntersectionObserver" in window ? null : true
    const sync = () => setEnabled(document.hidden || preference.matches ? false : inView)
    const observer = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      sync()
    }) : undefined
    observer?.observe(radar)
    preference.addEventListener("change", sync)
    document.addEventListener("visibilitychange", sync)
    sync()
    return () => {
      observer?.disconnect()
      preference.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
    }
  }, [ref])

  return enabled
}

export function RadarEffects() {
  const gradientId = useId()
  const inset = `${(1 - r.edge) * 50}%`

  return (
    <div aria-hidden className="pointer-events-none absolute" style={{ inset }}>
      <motion.div
        className="absolute inset-0"
        animate={{ rotate: [0, 360] }}
        transition={{ duration: r.scanMs / 1000, repeat: Infinity, ease: "linear" }}
      >
        <svg className="block size-full" viewBox="0 0 100 100">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={r.cyan} stopOpacity="0" />
              <stop offset="1" stopColor={r.green} stopOpacity={r.trailOpacity} />
            </linearGradient>
          </defs>
          <path d={scanTrail} fill={`url(#${gradientId})`} />
          <path d="M50 50V0" stroke={r.cyan} strokeWidth="2" opacity={r.scanGlowOpacity} />
          <path d="M50 50V0" stroke={r.green} strokeWidth="0.5" />
        </svg>
      </motion.div>
      {r.waveDelays.map((delay) => (
        <motion.div
          key={delay}
          className="absolute inset-0 rounded-full border-2"
          style={{ borderColor: r.green }}
          initial={{ scale: r.waveStart, opacity: 0 }}
          animate={{ scale: [r.waveStart, 1], opacity: [0, r.waveOpacity, 0] }}
          transition={{
            duration: r.waveMs / 1000, delay: delay / 1000, repeat: Infinity, ease: "easeOut",
            opacity: { duration: r.waveMs / 1000, delay: delay / 1000, repeat: Infinity, times: [0, r.waveRise, 1] },
          }}
        />
      ))}
    </div>
  )
}

export function CentralUserEffects() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{ boxShadow: `0 0 24px 6px ${r.green}` }}
        animate={{ opacity: [r.glowMin, r.glowMax, r.glowMin] }}
        transition={{ duration: r.glowMs / 1000, repeat: Infinity, ease: "easeInOut" }}
      />
      {r.pingDelays.map((delay, i) => (
        <motion.div
          key={delay}
          className="absolute inset-0 rounded-full border"
          style={{ borderColor: i % 2 ? r.cyan : r.green }}
          initial={{ opacity: 0 }}
          animate={{ scale: [1, r.pingEnd], opacity: [r.pingOpacity, 0] }}
          transition={{ duration: r.pingMs / 1000, delay: delay / 1000, repeat: Infinity, ease: "easeOut" }}
        />
      ))}
    </div>
  )
}
