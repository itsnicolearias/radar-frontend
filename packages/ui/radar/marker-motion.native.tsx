import { useLayoutEffect } from "react"
import { StyleSheet } from "react-native"
import Animated, {
  Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withSequence, withTiming,
} from "react-native-reanimated"
import { radarMotion as r, type MarkerMotionProps } from "./radar-motion"

export function useMarkerMotion({ id, motionEnabled, claimDetection }: Omit<MarkerMotionProps, "selected"> & { id: string }) {
  const scale = useSharedValue(1)
  const opacity = useSharedValue(1)
  const press = useSharedValue(1)

  useLayoutEffect(() => {
    if (motionEnabled === null) return
    let mounted = true
    queueMicrotask(() => {
      if (!mounted) return
      const isNew = claimDetection(id)
      if (!motionEnabled || !isNew) return
      scale.value = 0
      opacity.value = 0
      scale.value = withSequence(
        withTiming(r.detectionPeak, { duration: r.detectionMs * r.detectionPeakAt, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: r.detectionMs * (1 - r.detectionPeakAt), easing: Easing.out(Easing.quad) }),
      )
      opacity.value = withTiming(1, { duration: r.detectionMs })
    })

    return () => {
      mounted = false
      cancelAnimation(scale)
      cancelAnimation(opacity)
      cancelAnimation(press)
      scale.value = 1
      opacity.value = 1
      press.value = 1
    }
  }, [claimDetection, id, motionEnabled, opacity, press, scale])

  const style = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }))
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: press.value }] }))

  return {
    style,
    pressStyle,
    onPressIn: () => {
      if (motionEnabled) press.value = withTiming(r.pressScale, { duration: r.pressMs })
    },
    onPressOut: () => {
      if (motionEnabled) press.value = withTiming(1, { duration: r.pressMs })
    },
  }
}

export function MarkerGlow({ color, radius }: { color: string; radius: number }) {
  const opacity = useSharedValue<number>(r.selectionOpacity)
  useLayoutEffect(() => {
    opacity.value = withTiming(0, { duration: r.selectionMs, easing: Easing.out(Easing.quad) })
    return () => cancelAnimation(opacity)
  }, [opacity])
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }))

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { borderRadius: radius, borderColor: color, borderWidth: 2, boxShadow: `0 0 20px 5px ${color}` },
        style,
      ]}
    />
  )
}
