import { SignalPulse } from "../signals/signal-pulse.native"
import type React from "react"
import { View, Text, StyleSheet } from "react-native"
import { LinearGradient } from "expo-linear-gradient"
import { CentralUserEffectsNative } from "./radar-effects.native"
import { radarMotion as r } from "./radar-motion"

interface CentralUserMarkerProps {
  initial: string
  signal?: { label: string; onPress: () => void }
  motionEnabled: boolean | null
}

export const CentralUserMarkerNative: React.FC<CentralUserMarkerProps> = ({ initial, motionEnabled, signal }) => {
  return (
    <View pointerEvents="box-none" style={styles.container}>
      <View pointerEvents="none">
        {motionEnabled && !signal && <CentralUserEffectsNative />}
        <LinearGradient colors={[r.green, r.cyan]} style={[styles.gradient, signal && styles.active]}>
          <Text style={styles.initial}>{initial}</Text>
        </LinearGradient>
      </View>
      {signal && <SignalPulse {...signal} animated={motionEnabled} inset={13} />}
      <Text pointerEvents="none" style={styles.label}>Tú</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: 98,
    height: 98,
    paddingTop: 17,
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
  active: { borderColor: "transparent", shadowOpacity: 0, elevation: 0 },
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
