"use client"

import { useLayoutEffect, useRef, type PropsWithChildren } from "react"
import { AnimatePresence, motion, useIsPresent } from "framer-motion"
import { useReducedMotion } from "./use-reduced-motion"
import { feedbackMotion as m } from "./feedback-motion"

export { AnimatePresence as DialogPresence }

const focusable = 'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex="0"]'

export function FeedbackDialog({ children, onClose, label, overlayClass, panelClass, dismissOnBackdrop = false }: PropsWithChildren<{
  onClose: () => void
  label: string
  overlayClass: string
  panelClass: string
  dismissOnBackdrop?: boolean
}>) {
  const present = useIsPresent()
  const reduced = useReducedMotion()
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!present) return
    const previous = document.activeElement
    panel.current?.focus({ preventScroll: true })
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [present])

  const enter = { duration: reduced ? 0 : m.entryMs / 1000 }
  const exit = { duration: reduced ? 0 : m.exitMs / 1000 }
  const hidden = { scale: reduced ? 1 : m.modalScale, y: reduced ? 0 : m.offset }
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1, transition: enter }}
      exit={{ opacity: 0, transition: exit }}
      className={overlayClass}
      inert={!present}
      style={{ pointerEvents: present ? "auto" : "none" }}
      onClick={dismissOnBackdrop ? (event) => { if (event.target === event.currentTarget) onClose() } : undefined}
    >
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={panelClass}
        initial={reduced ? false : hidden}
        animate={{ scale: 1, y: 0, transition: enter }}
        exit={{ ...hidden, transition: exit }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation()
            onClose()
          }
          if (event.key !== "Tab") return
          const items = panel.current?.querySelectorAll<HTMLElement>(focusable)
          const first = items?.[0]
          const last = items?.[items.length - 1]
          if (!first) {
            event.preventDefault()
          } else if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
            event.preventDefault()
            last?.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }}
      >
        {children}
      </motion.div>
    </motion.div>
  )
}
