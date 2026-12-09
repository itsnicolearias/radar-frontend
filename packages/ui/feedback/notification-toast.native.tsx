import { useEffect } from "react"
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { Bell, Check, CircleAlert, X } from "lucide-react-native"
import { dismissFeedback, useFeedbackStore } from "@radar/features/notifications/use-feedback-store"
import { FeedbackView } from "./feedback-view.native"
import { radarMotion as r } from "../radar/radar-motion"

export function NotificationToast() {
  const current = useFeedbackStore((state) => state.current)
  const insets = useSafeAreaInsets()

  useEffect(() => {
    if (!current) return
    if (Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibilityWithOptions(current.message, { queue: true })
    }
    const timer = setTimeout(() => dismissFeedback(current.id), 6000)
    return () => clearTimeout(timer)
  }, [current])

  if (!current) return null

  const Icon = current.kind === "error" ? CircleAlert : current.kind === "success" ? Check : Bell
  const accent = current.kind === "error" ? r.pink : current.kind === "success" ? r.green : r.cyan
  return (
    <View pointerEvents="box-none" style={[styles.position, { top: insets.top + 12 }]}>
      <FeedbackView effect="toast" cue={current.id} style={[styles.toast, { borderColor: accent }]}>
        <Icon size={20} color={accent} />
        <Text style={styles.text} accessibilityLiveRegion="polite">{current.message}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar notificación" onPress={() => dismissFeedback(current.id)} style={styles.close}>
          <X size={18} color="#fff" />
        </Pressable>
      </FeedbackView>
    </View>
  )
}

const styles = StyleSheet.create({
  position: { position: "absolute", left: 16, right: 16, alignItems: "center", zIndex: 100, elevation: 12 },
  toast: { flexDirection: "row", alignItems: "center", width: "100%", maxWidth: 448, gap: 12, backgroundColor: "#1A1A1A", borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 8 },
  text: { flex: 1, color: "#fff", fontSize: 14 },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
})
