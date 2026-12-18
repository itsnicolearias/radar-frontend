import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { Link } from "expo-router"
import { LinearGradient } from "expo-linear-gradient"
import { ArrowRight, ArrowUpRight, MessageSquare, Radio } from "lucide-react-native"
import Svg, { Circle, Defs, Path, Pattern, RadialGradient, Rect, Stop } from "react-native-svg"
import { landingMessages, steps } from "@radar/features/landing/demo"
import { radarMotion } from "@radar/ui/radar/radar-motion"
import { LandingRadar } from "../components/LandingRadar"

const copy = landingMessages("es")
const mint = radarMotion.green
const aqua = "#2debd8"
const white = "#f5fffc"

function BrandIcon({ color }: { color: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx={12} cy={12} r={9} />
      <Circle cx={12} cy={12} r={4} />
      <Path d="M12 12 22 2" strokeWidth={1.7} strokeLinecap="round" />
    </Svg>
  )
}

const stepIcons = { explore: BrandIcon, signal: Radio, chat: MessageSquare }

function Grid() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="grid" width={36} height={36} patternUnits="userSpaceOnUse">
            <Path d="M0 36V0H36" stroke="#b8ffeb" strokeOpacity={0.08} />
          </Pattern>
          <RadialGradient id="glow" cx="50%" cy="70%" rx="60%" ry="55%">
            <Stop offset="0" stopColor="#002f24" />
            <Stop offset="1" stopColor="#020806" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#glow)" />
        <Rect width="100%" height="100%" fill="url(#grid)" />
      </Svg>
    </View>
  )
}

export default function WelcomeScreen() {
  const { width } = useWindowDimensions()
  const fontSize = Math.min(46, width * 0.102)

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView>
        <View style={styles.header}>
          <View style={styles.row}>
            <View style={styles.brand}>
              <BrandIcon color="#001b14" />
            </View>
            <Text style={styles.name}>Radar</Text>
          </View>
          <Link href="/login" asChild>
            <Pressable style={styles.row}>
              <Text style={styles.login}>{copy.login}</Text>
              <ArrowUpRight color={white} size={16} />
            </Pressable>
          </Link>
        </View>
        <View style={styles.hero}>
          <Grid />
          <View style={styles.row}>
            <Radio size={27} strokeWidth={1.5} color={aqua} />
            <Text style={styles.eyebrow}>{copy.eyebrow}</Text>
          </View>
          <Text accessibilityRole="header" style={[styles.title, { fontSize, lineHeight: fontSize * 1.08 }]}>
            {copy.title}
            {"\n"}
            {copy.plans}
            {"\n"}
            <Text style={{ color: aqua }}>{copy.nearby}</Text>
          </Text>
          <Text style={styles.subtitle}>{copy.subtitle}</Text>
          <Link href="/register" asChild>
            <Pressable style={styles.cta}>
              <LinearGradient
                colors={[mint, "#31e7db"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.row, styles.gradient]}
              >
                <Text style={styles.action}>{copy.cta}</Text>
                <ArrowRight size={18} color="#001610" />
              </LinearGradient>
            </Pressable>
          </Link>
          <LandingRadar size={Math.min(340, width * 0.79)} />
          <Text style={styles.hint}>{copy.hint}</Text>
        </View>
        <View style={styles.how}>
          <Text accessibilityRole="header" style={styles.heading}>
            {copy.how}
          </Text>
          {steps.map((step, index) => {
            const Icon = stepIcons[step]
            return (
              <View key={step} style={[styles.step, index > 0 && styles.separator]}>
                <View style={styles.icon}>
                  <Icon color={mint} size={26} strokeWidth={1.5} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepTitle}>{copy[step].title}</Text>
                  <Text style={styles.description}>{copy[step].text}</Text>
                </View>
              </View>
            )
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#020806" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    paddingHorizontal: 23,
    minHeight: 65,
    borderBottomWidth: 1,
    borderColor: "#1b2a26",
  },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, minHeight: 44 },
  brand: {
    width: 32,
    height: 32,
    backgroundColor: mint,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { marginLeft: 4, color: white, fontSize: 22, fontWeight: "700", letterSpacing: -1 },
  login: { fontWeight: "600", color: white, fontSize: 14 },
  hero: { alignItems: "center", paddingTop: 20, paddingBottom: 28, paddingHorizontal: 22 },
  eyebrow: {
    color: aqua,
    marginLeft: 10,
    letterSpacing: 1.7,
    fontSize: 11,
    textTransform: "uppercase",
    fontWeight: "700",
  },
  title: { color: white, fontWeight: "700", letterSpacing: -1.5, textAlign: "center" },
  subtitle: { textAlign: "center", marginTop: 18, maxWidth: 315, color: "#bdcfc9", fontSize: 16, lineHeight: 23 },
  cta: { marginTop: 26, width: "100%", maxWidth: 385, borderRadius: 99, overflow: "hidden" },
  gradient: { minHeight: 52, padding: 10 },
  action: { flexShrink: 1, fontSize: 16, fontWeight: "700", color: "#001610" },
  hint: { marginTop: 20, fontSize: 13, color: "#bdcfc9", textAlign: "center" },
  how: { padding: 23, backgroundColor: "#08110f" },
  heading: {
    textAlign: "center",
    fontSize: 28,
    letterSpacing: -1,
    color: white,
    fontWeight: "700",
    marginBottom: 12,
  },
  step: {
    flexDirection: "row",
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
    gap: 16,
    minHeight: 85,
    paddingVertical: 11,
  },
  separator: { borderTopWidth: 1, borderColor: "#233530" },
  icon: {
    width: 43,
    height: 43,
    marginTop: 5,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#00251c",
    borderWidth: 1,
    borderColor: "#085b47",
  },
  stepTitle: { color: white, fontWeight: "700", fontSize: 17, lineHeight: 22 },
  description: { marginTop: 3, fontSize: 14, lineHeight: 19, color: "#bdcfc9" },
})
