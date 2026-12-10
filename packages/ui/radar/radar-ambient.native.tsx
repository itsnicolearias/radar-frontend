import { memo, useEffect, useId } from "react"
import { StyleSheet, View } from "react-native"
import Animated, {
  Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from "react-native-reanimated"
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg"
import { ambientDepth, ambientMotion, ambientParticles } from "./ambient-field"
import { radarMotion } from "./radar-motion"

const easing = Easing.bezier(...ambientMotion.easing)

function Particle({ particle, animated, diameter }: {
  particle: (typeof ambientParticles)[number]
  animated: boolean
  diameter: number
}) {
  const { x, y, dx, dy, size, periodMs, color, opacity, peakOpacity } = particle
  const phase = useSharedValue(0)

  useEffect(() => {
    if (!animated) {
      phase.value = 0
      return
    }
    phase.value = withRepeat(withTiming(1, { duration: periodMs / 2, easing }), -1, true)
    return () => cancelAnimation(phase)
  }, [animated, periodMs, phase])

  const drift = useAnimatedStyle(() => ({
    opacity: opacity + (peakOpacity - opacity) * phase.value,
    transform: [
      { translateX: dx * phase.value },
      { translateY: dy * phase.value },
      { scale: 1 + (ambientMotion.peakScale - 1) * phase.value },
    ],
  }))

  return (
    <Animated.View style={[styles.particle, {
      left: diameter * x / 100 - size / 2,
      top: diameter * y / 100 - size / 2,
      width: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor: color,
    }, drift]} />
  )
}

export const RadarAmbient = memo(function RadarAmbient({ animated, size }: { animated: boolean; size: number }) {
  const id = useId()
  const diameter = size * radarMotion.edge
  const inset = (size - diameter) / 2

  return (
    <View
      testID="radar-ambient"
      pointerEvents="none"
      aria-hidden={true}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.field, {
        left: inset, top: inset, width: diameter, height: diameter, borderRadius: diameter / 2,
      }]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Defs>
          {ambientDepth.map(({ x, y, radius, color, opacity }, index) => (
            <RadialGradient key={color} id={`${id}-${index}`} cx={x} cy={y} rx={radius} ry={radius} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={color} stopOpacity={opacity} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {ambientDepth.map(({ color }, index) => <Rect key={color} width="100" height="100" fill={`url(#${id}-${index})`} />)}
      </Svg>
      {ambientParticles.map((particle) => <Particle key={particle.periodMs} particle={particle} animated={animated} diameter={diameter} />)}
    </View>
  )
})

const styles = StyleSheet.create({
  field: { position: "absolute", overflow: "hidden" },
  particle: { position: "absolute" },
})
