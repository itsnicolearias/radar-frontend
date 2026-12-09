import { create } from "zustand"

type FeedbackKind = "info" | "success" | "error"
type Feedback = { id: number; message: string; kind: FeedbackKind }
let nextId = 0

export const useFeedbackStore = create<{ current: Feedback | null }>(() => ({ current: null }))

export function showFeedback(message: string, kind: FeedbackKind = "info") {
  useFeedbackStore.setState({ current: { id: ++nextId, message, kind } })
}

export function dismissFeedback(id: number) {
  if (useFeedbackStore.getState().current?.id === id) {
    useFeedbackStore.setState({ current: null })
  }
}
