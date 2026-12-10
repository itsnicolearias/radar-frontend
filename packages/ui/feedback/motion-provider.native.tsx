import { createContext, useContext, type PropsWithChildren } from "react"
import { useRadarMotionEnabled } from "../radar/radar-effects.native"

const MotionPreference = createContext(false)

export function FeedbackMotionProvider({ children }: PropsWithChildren) {
  const enabled = useRadarMotionEnabled(true) === true
  return <MotionPreference.Provider value={enabled}>{children}</MotionPreference.Provider>
}

export function useFeedbackMotion() {
  return useContext(MotionPreference)
}
