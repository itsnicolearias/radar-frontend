import { Radio } from "lucide-react-native"
import { StyleSheet, Text, TouchableOpacity, View } from "react-native"
import type { IRadarSignal } from "@radar/types"
import { signalStyle as s } from "../radar/radar-motion"
import type { SignalViewFeedback } from "./signal-view-feedback"

export function SignalCard({ signal, feedback }: { signal: IRadarSignal; feedback?: SignalViewFeedback }) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(signal.createdAt).getTime()) / 60000))
  const active = !feedback?.unavailable
  return (
    <View style={[styles.card, !active && styles.inactive]}>
      <View style={styles.title}>
        {active && <Radio size={18} color={s.violet} />}
        <Text style={[styles.note, !active && styles.muted]}>{signal.note}</Text>
      </View>
      <Text style={styles.time}>{minutes < 60 ? `Hace ${minutes} min` : `Hace ${Math.floor(minutes / 60)}h`}</Text>
      {feedback?.text && <Text accessibilityLiveRegion="polite" style={styles.time}>{feedback.text}</Text>}
      {feedback?.retry && (
        <TouchableOpacity accessibilityRole="button" onPress={feedback.retry}>
          <Text style={styles.retry}>{feedback.retryLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { alignSelf: "stretch", alignItems: "center", padding: 16, gap: 4, borderRadius: 16, borderWidth: 1, backgroundColor: s.card, borderColor: s.wave },
  inactive: { backgroundColor: "#1A1A1A", borderColor: "#444" },
  title: { flexDirection: "row", alignItems: "center", gap: 8 },
  note: { flexShrink: 1, color: "#fff", fontWeight: "600", textAlign: "center" },
  muted: { color: "#aaa" },
  time: { color: "#bbb", fontSize: 12 },
  retry: { color: "#fff", textDecorationLine: "underline" },
})
