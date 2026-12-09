import type React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import Animated from "react-native-reanimated"
import { MarkerGlow, useMarkerMotion } from "./marker-motion.native"
import { radarMotion as r, type MarkerMotionProps } from "./radar-motion"
import { CalendarDays } from "lucide-react-native"
import { EVENT_MARKER_SIZE } from "../../features/radar/event-projection"
import type { IEventResponse } from "@radar/types"

interface EventMarkerProps extends MarkerMotionProps {
  event: IEventResponse
  position: { x: number; y: number }
  onPress: () => void
}

export const EventMarkerNative: React.FC<EventMarkerProps> = ({ event, position, onPress, ...feedback }) => {
  const { style, pressStyle, onPressIn, onPressOut } = useMarkerMotion({ id: `event:${event.eventId}`, ...feedback })

  return (
    <View style={[styles.container, { left: position.x - EVENT_MARKER_SIZE / 2, top: position.y - EVENT_MARKER_SIZE / 2 }]}>
      <Animated.View style={style}>
        <View pointerEvents="none" style={styles.halo} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={event.title}
          onPress={onPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
        >
          <Animated.View style={[styles.eventCircle, pressStyle]}>
            <CalendarDays color="#FF78AD" size={22} />
          </Animated.View>
        </Pressable>
        {feedback.selected && feedback.motionEnabled && <MarkerGlow color={r.pink} radius={EVENT_MARKER_SIZE / 2} />}
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    width: EVENT_MARKER_SIZE,
    height: EVENT_MARKER_SIZE,
    zIndex: 25,
  },
  halo: {
    position: "absolute",
    top: -4,
    left: -4,
    width: EVENT_MARKER_SIZE + 8,
    height: EVENT_MARKER_SIZE + 8,
    borderRadius: EVENT_MARKER_SIZE / 2 + 4,
    backgroundColor: `${r.pink}26`,
  },
  eventCircle: {
    width: EVENT_MARKER_SIZE,
    height: EVENT_MARKER_SIZE,
    borderRadius: EVENT_MARKER_SIZE / 2,
    backgroundColor: "#2B0C1D",
    borderWidth: 2,
    borderColor: r.pink,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: r.pink,
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
})
