import type React from "react"
import { Pressable, StyleSheet, View } from "react-native"
import Animated from "react-native-reanimated"
import { MarkerGlow, useMarkerMotion } from "./marker-motion.native"
import { eventMarker, radarMotion as r, type MarkerMotionProps } from "./radar-motion"
import { CalendarDays,Users } from "lucide-react-native"
import type { IEventResponse } from "@radar/types"

interface EventMarkerProps extends MarkerMotionProps {
  event: IEventResponse
  position: { x: number; y: number }
  onPress: () => void
}

export const EventMarkerNative: React.FC<EventMarkerProps> = ({ event, position, onPress, ...feedback }) => {
  const { style, pressStyle, onPressIn, onPressOut } = useMarkerMotion({ id: `event:${event.eventId}`, ...feedback })

  const plan=event.eventType==="plan"
  const Icon=plan?Users:CalendarDays
  return (
    <View style={[styles.container, { left: position.x - eventMarker.diameter / 2, top: position.y - eventMarker.diameter / 2 }]}>
      <Animated.View style={style}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={(plan?"Plan · ":"")+event.title}
          onPress={onPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
        >
          <Animated.View style={[styles.eventCircle,plan&&{backgroundColor:'#FF9F43',boxShadow:'0 0 12px #FF9F4366'}, pressStyle]}>
            <Icon color={eventMarker.icon} size={eventMarker.iconSize} strokeWidth={2} absoluteStrokeWidth />
          </Animated.View>
        </Pressable>
        {feedback.selected && feedback.motionEnabled && <MarkerGlow color={r.pink} radius={eventMarker.diameter / 2} />}
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    width: eventMarker.diameter,
    height: eventMarker.diameter,
    zIndex: 25,
  },
  eventCircle: {
    width: eventMarker.diameter,
    height: eventMarker.diameter,
    borderRadius: eventMarker.diameter / 2,
    backgroundColor: eventMarker.background,
    justifyContent: "center",
    alignItems: "center",
    boxShadow: eventMarker.glow,
  },
})
