import { useLayoutEffect, useRef, type PropsWithChildren } from "react"
import { Animated, Easing, type StyleProp, type ViewStyle } from "react-native"
import { useFeedbackMotion } from "./motion-provider.native"
import { feedbackFrames, feedbackMotion as m, type FeedbackProps } from "./feedback-motion"

export function FeedbackView({ cue, claim, effect, children, style }: PropsWithChildren<FeedbackProps & { style?: StyleProp<ViewStyle> }>) {
  const enabled = useFeedbackMotion()
  const progress = useRef(new Animated.Value(1)).current
  const previous = useRef<typeof cue>(undefined)
  const frame = feedbackFrames[effect]

  useLayoutEffect(() => {
    if (!enabled) {
      progress.stopAnimation()
      progress.setValue(1)
    }
    if (cue === undefined || previous.current === cue) return
    previous.current = cue
    const fresh = !claim || claim(cue)
    if (!fresh || !enabled) return
    progress.setValue(0)
    Animated.timing(progress, {
      toValue: 1, duration: effect === "unread" ? m.pulseMs : m.entryMs,
      easing: Easing.out(Easing.quad), useNativeDriver: true,
    }).start()
  }, [cue, claim, effect, enabled, progress])

  return (
    <Animated.View style={[style, {
      opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [frame.opacity, 1] }),
      transform: [
        { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [frame.scale, 1] }) },
        { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [frame.y, 0] }) },
      ],
    }]}>
      {children}
    </Animated.View>
  )
}
