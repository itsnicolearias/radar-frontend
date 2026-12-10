import { Radio } from "lucide-react-native"
import { MotiView } from "moti"
import { Pressable, StyleSheet, View } from "react-native"

export function SignalPulse({ label, onPress, animated, markerInset, left = false, bottom = false }: {
  label: string
  onPress: () => void
  animated: boolean | null
  markerInset: number
  left?: boolean
  bottom?: boolean
}) {
  const ringInset = markerInset - 6
  const ring = [styles.ring, { top: ringInset, right: ringInset, bottom: ringInset, left: ringInset }]
  return (
    <>
      {animated ? (
        <MotiView
          pointerEvents="none"
          from={{ scale: 0.88 }}
          animate={{ scale: 1 }}
          transition={{ type: "timing", duration: 300 }}
          style={ring}
        />
      ) : <View pointerEvents="none" style={ring} />}
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[styles.button, left ? { left: 0 } : { right: 0 }, bottom ? { bottom: 0 } : { top: 0 }]}>
        <View style={styles.icon}><Radio size={17} color="#1DE3F2" /></View>
      </Pressable>
    </>
  )
}

const styles = StyleSheet.create({
  ring: { position: "absolute", borderRadius: 42, borderWidth: 2, borderColor: "#1DE3F2" },
  button: { position: "absolute", zIndex: 10, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  icon: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: "#1DE3F2", backgroundColor: "#0D0D0D", alignItems: "center", justifyContent: "center" },
})
