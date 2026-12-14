import type React from "react"
import { Pressable, Text, StyleSheet, View } from "react-native"
import { SignalPulse } from "../signals/signal-pulse.native"
import Animated from "react-native-reanimated"
import { MarkerGlow, useMarkerMotion } from "./marker-motion.native"
import { signalStyle, radarMotion as r, type MarkerMotionProps } from "./radar-motion"
import type { IRadarUser } from "@radar/types"

interface UserMarkerProps extends MarkerMotionProps {
  user: IRadarUser
  position: { x: number; y: number }
  hasSignal: boolean
  signalLabel: string
  onPress: () => void
  onSelectSignal: () =>  void
}

export const UserMarkerNative: React.FC<UserMarkerProps> = ({
  user, position, hasSignal, signalLabel, onPress, onSelectSignal, ...feedback
}) => {
  const { style, pressStyle, onPressIn, onPressOut } = useMarkerMotion({ id: `user:${user.userId}`, ...feedback })

  return (
    <View pointerEvents="box-none" style={[styles.container, { left: position.x - 46, top: position.y - 46 }]}>
      <Animated.View style={style}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={user.displayName ?? undefined}
          onPress={onPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
        >
          <Animated.View style={[styles.userCircle, hasSignal && styles.active, pressStyle]}>
            <Text style={styles.userInitials}>{user.displayName?.[0]?.toUpperCase()}</Text>
          </Animated.View>
        </Pressable>
        {feedback.selected && feedback.motionEnabled && <MarkerGlow color={hasSignal ? signalStyle.violet : r.green} radius={24} />}
      </Animated.View>
      {hasSignal && <SignalPulse label={signalLabel} onPress={onSelectSignal} animated={feedback.motionEnabled} inset={18} />}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    width: 92,
    height: 92,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 5,
  },
  userCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: r.green,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: r.green,
    shadowOpacity: 0.5,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  active: { borderColor: "transparent", shadowOpacity: 0, elevation: 0 },
  userInitials: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "bold",
  },
})
