import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Animated, Modal, Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native"
import { useFeedbackMotion } from "./motion-provider.native"
import { feedbackMotion as m } from "./feedback-motion"

const MotionContext = createContext({ closing: false, enabled: false })

export function DialogPresence({ children }: { children: ReactNode }) {
  const enabled = useFeedbackMotion()
  const previous = useRef<ReactNode>(null)
  const [, setExitComplete] = useState(0)

  useLayoutEffect(() => {
    if (children) {
      previous.current = children
      return
    }
    if (!enabled || !previous.current) {
      previous.current = null
      return
    }
    const timer = setTimeout(() => {
      previous.current = null
      setExitComplete((count) => count + 1)
    }, m.exitMs)
    return () => clearTimeout(timer)
  }, [children, enabled])

  return (
    <MotionContext.Provider value={{ enabled, closing: !children }}>
      {children || (enabled && previous.current)}
    </MotionContext.Provider>
  )
}

export function FeedbackDialog({ children, onClose, overlayStyle, panelStyle, dismissOnBackdrop = false }: {
  children: ReactNode
  onClose: () => void
  overlayStyle: StyleProp<ViewStyle>
  panelStyle: StyleProp<ViewStyle>
  dismissOnBackdrop?: boolean
}) {
  const { closing, enabled } = useContext(MotionContext)
  const progress = useRef(new Animated.Value(enabled ? 0 : 1)).current

  useLayoutEffect(() => {
    if (!enabled) {
      progress.setValue(1)
      return
    }
    const animation = Animated.timing(progress, {
      toValue: closing ? 0 : 1, duration: closing ? m.exitMs : m.entryMs, useNativeDriver: true,
    })
    animation.start()
    return () => animation.stop()
  }, [closing, enabled, progress])

  return (
    <Modal visible transparent onRequestClose={() => { if (!closing) onClose() }}>
      <Animated.View
        style={[overlayStyle, { opacity: progress }]}
        pointerEvents={closing ? "none" : "auto"}
        accessibilityViewIsModal={!closing}
        importantForAccessibility={closing ? "no-hide-descendants" : "auto"}
      >
        {dismissOnBackdrop && <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />}
        <Animated.View style={[panelStyle, {
          transform: [
            { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [m.modalScale, 1] }) },
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [m.offset, 0] }) },
          ],
        }]}>
          {children}
        </Animated.View>
      </Animated.View>
    </Modal>
  )
}
