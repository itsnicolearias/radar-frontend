import { useState } from "react"
import { Alert, Image, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import { ExternalLink } from "lucide-react-native"
import type { eventPresentation } from "./event-presentation"

export function EventSourceBadge({ label }: { label?: string }) {
  if (!label) return null
  return <Text style={styles.badge}>{label}</Text>
}

export function EventMedia({ title, url }: { title: string; url?: string }) {
  const [failedUrl, setFailedUrl] = useState<string>()

  return (
    <View style={styles.media}>
      {url && url !== failedUrl ? (
        <Image source={{ uri: url }} onError={() => setFailedUrl(url)} style={styles.image} resizeMode="cover" />
      ) : (
        <Text accessible={false} importantForAccessibility="no" style={styles.initial}>{title.charAt(0).toUpperCase()}</Text>
      )}
    </View>
  )
}

export function EventMetadata({ fields }: Pick<ReturnType<typeof eventPresentation>, "fields">) {
  return (
    <View style={styles.fields}>
      {fields.map(({ key, label, value, href }) => {
        const text = key === "tickets" ? value : `${label} · ${value}`
        return href ? (
          <TouchableOpacity key={key} accessibilityRole="link" style={styles.linkRow} onPress={() => {
            void Linking.openURL(href).catch(() => Alert.alert("No se pudo abrir el enlace"))
          }}>
            <Text style={[styles.field, styles.link]}>{text}</Text>
            <ExternalLink color="#00FFB3" size={13} />
          </TouchableOpacity>
        ) : <Text key={key} style={styles.field}>{text}</Text>
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 3,
    color: "#C5C5C5",
    fontSize: 12,
  },
  media: {
    width: "100%",
    height: 120,
    borderRadius: 12,
    backgroundColor: "#10343D",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  image: { width: "100%", height: "100%" },
  initial: { color: "#00FFB3", fontSize: 48, fontWeight: "bold" },
  fields: { gap: 4 },
  field: { color: "#C5C5C5", fontSize: 14 },
  link: { color: "#00FFB3", textDecorationLine: "underline", flexShrink: 1 },
  linkRow: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 5, minHeight: 28 },
})
