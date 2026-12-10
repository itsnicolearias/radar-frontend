export interface SignalViewFeedback {
  text: string | null
  unavailable: boolean
  retryLabel: string
  retry?: () => void
}

export function signalViewFeedback(
  count: number | undefined,
  loading: boolean,
  error: "unavailable" | "retry" | null,
  retry: () => void,
  labels: {
    count: (count: number) => string
    loading: string
    unavailable: string
    error: string
    retry: string
  },
): SignalViewFeedback {
  const text = error === "unavailable" ? labels.unavailable
    : error === "retry" ? labels.error
    : typeof count === "number" ? labels.count(count)
    : loading ? labels.loading : null

  return { text, unavailable: error === "unavailable", retryLabel: labels.retry, retry: error === "retry" ? retry : undefined }
}
