import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import Svg, { Circle, Path } from "react-native-svg"
import { CalendarMinus2, Radio } from "lucide-react-native"
import { useIsFocused } from "@react-navigation/native"
import { RadarEffectsNative } from "@radar/ui/radar/radar-effects.native"
import { useFeedbackMotion } from "@radar/ui/feedback/motion-provider.native"
import { radarMotion } from "@radar/ui/radar/radar-motion"
import {
  initialMarker,
  landingMessages,
  markers,
  ringRadii,
  scaleDash,
  type MarkerId,
} from "@radar/features/landing/demo"

const copy = landingMessages("es")

export function LandingRadar({ size }: { size: number }) {
  const [selected, setSelected] = useState<MarkerId>(initialMarker)
  const focused = useIsFocused()
  const animate = useFeedbackMotion() && focused
  const Icon = selected === "event" ? CalendarMinus2 : Radio

  return (
    <View style={[styles.dial, { width: size, minHeight: size }]}>
      <View style={{ width: size, height: size, position: "absolute" }}>
        <Svg width={size} height={size} viewBox="0 0 400 400" fill="none" stroke="#00735d" strokeWidth={1.1}>
          <Circle
            cx={200}
            cy={200}
            r={197}
            stroke="#29ccb0"
            strokeWidth={5}
            strokeDasharray={[0.85, scaleDash - 0.85]}
          />
          {ringRadii.map((r) => (
            <Circle key={r} cx={200} cy={200} r={r} />
          ))}
          <Path d="M20 200H380M200 20V380" />
          {!animate && <Path d="M200 200L334 80" stroke={radarMotion.green} strokeWidth={2} />}
        </Svg>
        {animate && <RadarEffectsNative size={size} emphasized={false} />}
        <View style={styles.center}>
          <View style={styles.dot} />
        </View>
        {markers.map(({ id, x, y }) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={id === "event" ? copy.event : `${copy.example} ${id}`}
            accessibilityState={{ selected: selected === id }}
            onPress={() => setSelected(id)}
            style={[
              styles.marker,
              { left: (size * x) / 100 - 22, top: (size * y) / 100 - 22 },
              id === "event" && styles.event,
              selected === id && styles.active,
            ]}
          >
            {id === "event" ? (
              <CalendarMinus2 size={23} color="white" />
            ) : (
              <Text style={styles.initial}>{id}</Text>
            )}
          </Pressable>
        ))}
      </View>
      <View accessible accessibilityLiveRegion="polite" style={[styles.card, { marginTop: size / 2 + 35 }]}>
        <View style={styles.icon}>
          <Icon size={26} color="white" strokeWidth={1.5} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>{selected === "event" ? copy.event : copy.example}</Text>
          <Text style={styles.message}>{copy.examples[selected]}</Text>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  dial: { marginTop: 24, alignItems: "center" },
  center: {
    position: "absolute",
    left: "50%",
    top: "50%",
    marginTop: -15,
    marginLeft: -15,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#ff005c38",
    justifyContent: "center",
    alignItems: "center",
  },
  dot: {
    backgroundColor: radarMotion.pink,
    borderWidth: 1,
    borderColor: "#ff9ac2",
    width: 15,
    height: 15,
    borderRadius: 8,
  },
  marker: {
    position: "absolute",
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: radarMotion.green,
    backgroundColor: "#f5fffc",
    justifyContent: "center",
    alignItems: "center",
  },
  event: { backgroundColor: radarMotion.pink, borderColor: radarMotion.pink },
  active: { borderColor: radarMotion.pink, boxShadow: "0 0 0 5px #ff005c38, 0 0 0 11px #ff005c30" },
  initial: { color: "#09271f", fontSize: 17, fontWeight: "700" },
  card: {
    width: "100%",
    maxWidth: 291,
    minHeight: 78,
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#a63360",
    backgroundColor: "#1b101a",
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: radarMotion.pink,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    color: "#ff8bb8",
    fontWeight: "700",
    textTransform: "uppercase",
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 4,
  },
  message: { color: "#f5fffc", fontWeight: "700", fontSize: 14, lineHeight: 19 },
})
