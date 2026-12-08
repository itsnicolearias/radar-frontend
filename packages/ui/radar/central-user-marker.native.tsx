import type React from "react"
import { View, Text, StyleSheet } from "react-native"
import { LinearGradient } from "expo-linear-gradient"
import { CentralUserEffectsNative } from "./radar-effects.native"
import { radarMotion as r } from "./radar-motion"

interface CentralUserMarkerProps {
  initial: string
  motionEnabled: boolean | null
}

export const CentralUserMarkerNative: React.FC<CentralUserMarkerProps> = ({ initial, motionEnabled }) => {
  return (
    <View style={styles.container}>
      <View>
        {motionEnabled && <CentralUserEffectsNative />}
        <LinearGradient colors={[r.green, r.cyan]} style={styles.gradient}>
          <Text style={styles.initial}>{initial}</Text>
        </LinearGradient>
      </View>
      <Text style={styles.label}>Tú</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    alignItems: "center",
    zIndex: 20,
  },
  gradient: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: r.green,
    shadowColor: r.green,
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  initial: {
    color: "#000000",
    fontSize: 18,
    fontWeight: "bold",
  },
  label: {
    marginTop: 8,
    color: r.green,
    fontSize: 14,
    fontWeight: "600",
  },
})
