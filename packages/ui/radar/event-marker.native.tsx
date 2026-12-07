import type React from "react"
import { TouchableOpacity, StyleSheet } from "react-native"
import { MotiView } from "moti"
import { CalendarDays } from "lucide-react-native"
import { EVENT_MARKER_SIZE } from "../../features/radar/event-projection"
import type { IEventResponse } from "@radar/types"

interface EventMarkerProps {
  event: IEventResponse
  position: { x: number; y: number }
  onPress: () => void
  index: number
}

export const EventMarkerNative: React.FC<EventMarkerProps> = ({ event, position, onPress, index }) => {
  return (
    <MotiView
      from={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "timing", duration: 300, delay: index * 50 }}
      style={[styles.container, { left: position.x - EVENT_MARKER_SIZE / 2, top: position.y - EVENT_MARKER_SIZE / 2 }]}
    >
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={event.title} style={styles.eventCircle} onPress={onPress}>
        <CalendarDays color="#FF005C" size={18} />
      </TouchableOpacity>
    </MotiView>
  )
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    width: EVENT_MARKER_SIZE,
    height: EVENT_MARKER_SIZE,
    zIndex: 25,
  },
  eventCircle: {
    width: EVENT_MARKER_SIZE,
    height: EVENT_MARKER_SIZE,
    borderRadius: EVENT_MARKER_SIZE / 2,
    backgroundColor: "rgba(26, 11, 20, 0.9)",
    borderWidth: 2,
    borderColor: "#FF005C",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#FF005C",
    shadowOpacity: 0.45,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
})
