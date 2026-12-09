import { useEffect, useState } from "react"
import { AccessibilityInfo, AppState, StyleSheet, View } from "react-native"
import Animated, {
  Easing, cancelAnimation, useAnimatedStyle, useSharedValue,
  withDelay, withRepeat, withSequence, withTiming,
} from "react-native-reanimated"
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg"
import { radarMotion as r, scanTrail } from "./radar-motion"

export function useRadarMotionEnabled(focused: boolean) {
  const [appActive, setAppActive] = useState(AppState.currentState === "active")
  const [reduced, setReduced] = useState<boolean | null>(null)

  useEffect(() => {
    const app = AppState.addEventListener("change", (state) => setAppActive(state === "active"))
    setAppActive(AppState.currentState === "active")
    let current = true
    const preference = AccessibilityInfo.addEventListener("reduceMotionChanged", (enabled) => {
      current = false
      setReduced(enabled)
    })
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (current) setReduced(enabled)
    })
    return () => {
      current = false
      app.remove()
      preference.remove()
    }
  }, [])

  return reduced === null ? null : focused && appActive && !reduced
}

function ExpandingRing({ delay, local = false, color, emphasized = false }: { delay: number; local?: boolean; color: string; emphasized?: boolean }) {
  const progress = useSharedValue(0)
  const duration = local ? r.pingMs : r.waveMs

  useEffect(() => {
    progress.value = withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1))
    return () => cancelAnimation(progress)
  }, [delay, duration, progress])

  const style = useAnimatedStyle(() => {
    const phase = progress.value
    const expansion = 1 - (1 - phase) ** 2
    const scale = local ? 1 + (r.pingEnd - 1) * expansion : r.waveStart + (1 - r.waveStart) * expansion
    const opacity = local
      ? (phase === 0 ? 0 : r.pingOpacity * (1 - phase))
      : (emphasized ? r.waveActiveOpacity : r.waveOpacity) * Math.min(phase / r.waveRise, (1 - phase) / (1 - r.waveRise))
    return { opacity, transform: [{ scale }] }
  })

  return <Animated.View style={[styles.fill, { borderColor: color, borderWidth: local ? 1 : emphasized ? 3 : 2 }, style]} />
}

export function RadarEffectsNative({ size, emphasized }: { size: number; emphasized: boolean }) {
  const rotation = useSharedValue(0)
  const diameter = size * r.edge
  const inset = (size - diameter) / 2

  useEffect(() => {
    rotation.value = withRepeat(withTiming(360, { duration: r.scanMs, easing: Easing.linear }), -1)
    return () => cancelAnimation(rotation)
  }, [rotation])

  const sweepStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }))

  return (
    <View pointerEvents="none" style={{ position: "absolute", left: inset, top: inset, width: diameter, height: diameter }}>
      <Animated.View style={[StyleSheet.absoluteFill, sweepStyle]}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="scanTrail" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor={r.cyan} stopOpacity={0} />
              <Stop offset="100%" stopColor={r.green} stopOpacity={r.trailOpacity} />
            </LinearGradient>
          </Defs>
          <Path d={scanTrail} fill="url(#scanTrail)" />
          <Path d="M50 50V0" stroke={r.cyan} strokeWidth={2} opacity={r.scanGlowOpacity} />
          <Path d="M50 50V0" stroke={r.green} strokeWidth={0.5} />
        </Svg>
      </Animated.View>
      {r.waveDelays.map((delay) => <ExpandingRing key={delay} delay={delay} color={r.green} emphasized={emphasized} />)}
    </View>
  )
}

export function CentralUserEffectsNative() {
  const glow = useSharedValue<number>(r.glowMin)

  useEffect(() => {
    const config = { duration: r.glowMs / 2, easing: Easing.inOut(Easing.ease) }
    glow.value = withRepeat(withSequence(withTiming(r.glowMax, config), withTiming(r.glowMin, config)), -1)
    return () => cancelAnimation(glow)
  }, [glow])

  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }))

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.fill, styles.glow, glowStyle]} />
      {r.pingDelays.map((delay, i) => (
        <ExpandingRing key={delay} delay={delay} local color={i % 2 ? r.cyan : r.green} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFillObject, borderRadius: 999 },
  glow: {
    borderWidth: 6,
    borderColor: r.green,
    transform: [{ scale: 1.16 }],
    boxShadow: `0 0 24px 6px ${r.green}`,
  },
})
