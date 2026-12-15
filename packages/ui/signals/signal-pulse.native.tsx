import { useEffect } from "react"
import { Radio } from "lucide-react-native"
import { Pressable, StyleSheet, View } from "react-native"
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated"
import { signalStyle as s } from "../radar/radar-motion"

export function SignalBadge({ color = s.violet }: { color?: string }) {
  return <View style={[styles.icon, { backgroundColor: color }]}><Radio size={15} color={s.ink} /></View>
}

function Wave({ delay }: { delay: number }) {
  const progress = useSharedValue(0)
  useEffect(() => {
    progress.value = withDelay(delay, withRepeat(withTiming(1, { duration: s.waveMs, easing: Easing.linear }), -1))
    return () => cancelAnimation(progress)
  }, [delay, progress])
  const style = useAnimatedStyle(() => ({
    opacity: progress.value === 0 ? 0 : s.waveOpacity * (1 - progress.value),
    transform: [{ scale: 1 + (s.waveScale - 1) * progress.value }],
  }))
  return <Animated.View style={[styles.wave, style]} />
}

export function SignalWaves({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size }}>
      {s.delays.map(delay => <Wave key={delay} delay={delay} />)}
    </View>
  )
}

function Glow({ inset }: { inset: number }) {
  const progress = useSharedValue(0)
  useEffect(() => {
    progress.value = withRepeat(withTiming(1, { duration: s.pulseMs / 2, easing: Easing.inOut(Easing.ease) }), -1, true)
    return () => cancelAnimation(progress)
  }, [progress])
  const style = useAnimatedStyle(() => ({
    opacity: s.pulseMin + (s.pulseMax - s.pulseMin) * progress.value,
    transform: [{ scale: 1 + (s.pulseScale - 1) * progress.value }],
  }))
  return <Animated.View pointerEvents="none" style={[styles.ring, { inset }, styles.glow, style]} />
}

export function SignalPulse({ label, onPress, animated, inset }: {
  inset: number
  label: string
  onPress: () => void
  animated: boolean | null
}) {
  return (
    <>
      <View pointerEvents="none" style={[styles.ring, { inset }]} />
      {animated && <Glow inset={inset} />}
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.button}>
        <SignalBadge color={s.halo} />
      </Pressable>
    </>
  )
}

const styles = StyleSheet.create({
  wave: { ...StyleSheet.absoluteFillObject, borderRadius: 40, borderWidth: 1, borderColor: s.haloWave },
  ring: {
    position: "absolute",
    borderRadius: 40, borderWidth: 2, borderColor: s.halo, boxShadow: `0 0 10px ${s.glow}`,
  },
  glow: { borderColor: "transparent", boxShadow: `0 0 12px 3px ${s.glow}` },
  button: { position: "absolute", top: 0, right: 0, zIndex: 10, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  icon: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: s.ink, alignItems: "center", justifyContent: "center" },
})
