"use client"

import { useLayoutEffect, type ReactNode } from "react"
import { motion, useAnimationControls } from "framer-motion"
import { radarMotion as r, type MarkerMotionProps } from "./radar-motion"

export function MarkerMotion({
  id, color, motionEnabled, selected, claimDetection, children,
}: MarkerMotionProps & { id: string; color: string; children: ReactNode }) {
  const controls = useAnimationControls()

  useLayoutEffect(() => {
    if (motionEnabled === null) return
    let mounted = true
    // Wait for the committed mount, including the development Strict Mode probe.
    queueMicrotask(() => {
      if (!mounted) return
      const isNew = claimDetection(id)
      if (!motionEnabled || !isNew) {
        controls.set({ scale: 1, opacity: 1 })
        return
      }
      controls.set({ scale: 0, opacity: 0 })
      void controls.start({
        scale: [0, r.detectionPeak, 1],
        opacity: [0, 1],
        transition: {
          duration: r.detectionMs / 1000,
          scale: { duration: r.detectionMs / 1000, times: [0, r.detectionPeakAt, 1], ease: "easeOut" },
        },
      })
    })

    return () => {
      mounted = false
      controls.stop()
    }
  }, [claimDetection, controls, id, motionEnabled])

  return (
    <motion.div animate={controls} className="relative size-full">
      {children}
      {selected && motionEnabled && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{ boxShadow: `0 0 20px 5px ${color}` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [r.selectionOpacity, 0] }}
          transition={{ duration: r.selectionMs / 1000, ease: "easeOut" }}
        />
      )}
    </motion.div>
  )
}

export const markerPressTransition = { duration: r.pressMs / 1000 }
