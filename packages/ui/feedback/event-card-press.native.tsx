import { useEffect, useRef, type PropsWithChildren } from "react"
import { Animated, Pressable } from "react-native"
import { radarMotion as r } from "../radar/radar-motion"
import { feedbackMotion as m } from "./feedback-motion"
import { useFeedbackMotion } from "./motion-provider.native"

export function EventCardPress({ label, onPress, children }: PropsWithChildren<{ label: string; onPress: () => void }>) {
  const enabled = useFeedbackMotion()
  const press = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (!enabled) press.setValue(0)
    return () => press.stopAnimation()
  }, [enabled, press])

  const animatePress = (toValue: number) => {
    if (!enabled) return
    Animated.timing(press, { toValue, duration: r.pressMs, useNativeDriver: true }).start()
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      onPressIn={() => animatePress(1)} onPressOut={() => animatePress(0)}>
      <Animated.View style={{
        opacity: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] }),
        transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, m.cardScale] }) }],
      }}>
        {children}
      </Animated.View>
    </Pressable>
  )
}
