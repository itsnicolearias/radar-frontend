"use client"

import { useEffect } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { useReducedMotion } from "./use-reduced-motion"
import { Bell, Check, CircleAlert, X } from "lucide-react"
import { dismissFeedback, useFeedbackStore } from "@radar/features/notifications/use-feedback-store"
import { feedbackMotion as m } from "./feedback-motion"
import { radarMotion as r } from "../radar/radar-motion"

export function NotificationToast({ closeLabel }: { closeLabel: string }) {
  const current = useFeedbackStore((state) => state.current)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (!current) return
    const timer = setTimeout(() => dismissFeedback(current.id), 6000)
    return () => clearTimeout(timer)
  }, [current])

  const Icon = current?.kind === "error" ? CircleAlert : current?.kind === "success" ? Check : Bell
  const accent = current?.kind === "error" ? r.pink : current?.kind === "success" ? r.green : r.cyan

  return (
    <div className="pointer-events-none fixed inset-x-4 top-[max(1rem,env(safe-area-inset-top))] z-[10000] flex justify-center">
      <span role="status" className="sr-only">{current?.message}</span>
      <AnimatePresence initial={false}>
        {current && (
          <motion.div
            key={current.id}
            initial={reduced ? false : { opacity: 0, y: -m.offset }}
            animate={{ opacity: 1, y: 0, transition: { duration: reduced ? 0 : m.entryMs / 1000 } }}
            exit={{ opacity: 0, y: reduced ? 0 : -m.offset, transition: { duration: reduced ? 0 : m.exitMs / 1000 } }}
            className="pointer-events-auto absolute flex w-full max-w-md items-center gap-3 rounded-2xl border bg-[#1A1A1A] px-4 py-2 text-sm text-white shadow-xl"
            style={{ borderColor: accent }}
          >
            <Icon aria-hidden size={20} color={accent} className="shrink-0" />
            <span aria-hidden className="min-w-0 flex-1 break-words">{current.message}</span>
            <button type="button" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10" aria-label={closeLabel} onClick={() => dismissFeedback(current.id)}>
              <X aria-hidden size={18} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
