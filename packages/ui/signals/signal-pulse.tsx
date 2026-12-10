"use client"

import { motion } from "framer-motion"
import { Radio } from "lucide-react"

export function SignalPulse({ label, onPress, animated, left = false, bottom = false }: {
  label: string
  onPress: () => void
  animated: boolean | null
  left?: boolean
  bottom?: boolean
}) {
  return (
    <>
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#1DE3F2]"
        initial={animated ? { scale: 0.88 } : false}
        animate={{ scale: 1 }}
        transition={{ duration: animated ? 0.3 : 0 }}
      />
      <button
        type="button"
        aria-label={label}
        onClick={onPress}
        className={`pointer-events-auto absolute z-10 grid size-11 place-content-center rounded-full text-[#1DE3F2] focus-visible:outline-[#1DE3F2] ${left ? "-left-5" : "-right-5"} ${bottom ? "-bottom-5" : "-top-5"}`}
      >
        <span className="grid size-7 place-content-center rounded-full border border-[#1DE3F2] bg-[#0D0D0D]">
          <Radio aria-hidden="true" size={17} />
        </span>
      </button>
    </>
  )
}
