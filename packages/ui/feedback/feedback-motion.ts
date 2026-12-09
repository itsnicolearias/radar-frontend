import { radarMotion as radar } from "../radar/radar-motion"

export const feedbackMotion = {
  entryMs: radar.pressMs * 2,
  exitMs: radar.pressMs,
  pulseMs: radar.selectionMs,
  offset: 8,
  modalScale: radar.pressScale,
  cardScale: 1 - (1 - radar.pressScale) / 2,
  pulseScale: 1 / radar.pressScale,
} as const

export const feedbackFrames = {
  message: { opacity: 0.4, scale: 1, y: feedbackMotion.offset },
  toast: { opacity: 0.4, scale: 1, y: -feedbackMotion.offset },
  confirm: { opacity: 0.72, scale: feedbackMotion.pulseScale, y: 0 },
  unread: { opacity: 0.78, scale: feedbackMotion.pulseScale, y: 0 },
} as const

export type FeedbackCue = string | number

export interface FeedbackProps {
  cue?: FeedbackCue
  claim?: (cue: FeedbackCue) => boolean
  effect: keyof typeof feedbackFrames
}
