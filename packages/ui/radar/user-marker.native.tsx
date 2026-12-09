import type React from "react"
import { Pressable, Text, StyleSheet, View } from "react-native"
import { MotiView } from "moti"
import Animated from "react-native-reanimated"
import { MarkerGlow, useMarkerMotion } from "./marker-motion.native"
import { radarMotion as r, type MarkerMotionProps } from "./radar-motion"
import type { IRadarUser } from "@radar/types"

interface UserMarkerProps extends MarkerMotionProps {
  user: IRadarUser
  position: { x: number; y: number }
  hasSignal: boolean
  onPress: () => void
  onSelectSignal: () =>  void
}

export const UserMarkerNative: React.FC<UserMarkerProps> = ({
  user, position, hasSignal, onPress, onSelectSignal, ...feedback
}) => {
  const { style, pressStyle, onPressIn, onPressOut } = useMarkerMotion({ id: `user:${user.userId}`, ...feedback })
  const signalIcon = <Text style={styles.signalEmoji}>📝</Text>

  return (
    <View style={[styles.container, { left: position.x - 24, top: position.y - 24 }]}>
      {hasSignal && (
        <Pressable accessibilityRole="button" style={styles.signalIndicator} onPress={onSelectSignal}>
          {feedback.motionEnabled ? (
            <MotiView
              from={{ translateY: 0 }}
              animate={{ translateY: -4 }}
              transition={{ type: "timing", duration: 2000, loop: true }}
            >
              {signalIcon}
            </MotiView>
          ) : signalIcon}
        </Pressable>
      )}

      <Animated.View style={style}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={user.displayName ?? undefined}
          onPress={onPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
        >
          <Animated.View style={[styles.userCircle, pressStyle]}>
            <Text style={styles.userInitials}>{user.displayName?.[0]?.toUpperCase()}</Text>
          </Animated.View>
        </Pressable>
        {feedback.selected && feedback.motionEnabled && <MarkerGlow color={r.green} radius={24} />}
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    width: 48,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 5,
  },
  signalIndicator: {
    position: "absolute",
    top: -20,
    zIndex: 10,
  },
  signalEmoji: {
    fontSize: 16,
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
  userInitials: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "bold",
  },
})
