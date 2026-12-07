import { useState } from "react"
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native"
import * as DeviceLocation from "expo-location"
import { eventMapTiles, EVENT_MAP_COPYRIGHT, EVENT_MAP_TILE_SIZE, type Coordinates, type EventEditorMessages, type EventLocation } from "@radar/features"

async function readDeviceCoordinates(): Promise<Coordinates> {
  const permission = await DeviceLocation.requestForegroundPermissionsAsync()
  if (!permission.granted) throw new Error("Location permission denied")
  const { coords } = await DeviceLocation.getCurrentPositionAsync({ accuracy: DeviceLocation.Accuracy.High })
  return { latitude: coords.latitude, longitude: coords.longitude }
}

function LocationMap({ point, labels, disabled, onConfirm }: {
  point: Coordinates
  labels: EventEditorMessages
  disabled: boolean
  onConfirm?: () => void
}) {
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading")
  const [attempt, setAttempt] = useState(0)
  return (
    <View style={styles.group}>
      <View style={styles.map} accessibilityLabel={labels.map} accessibilityRole="image">
        <View style={styles.mapCenter} pointerEvents="none">
          {eventMapTiles(point).map(({ url, left, top, center }) => (
            <Image
              key={`${url}:${attempt}`}
              source={{ uri: url, headers: { "User-Agent": "RadarEvents/1.0 (+https://use-radar.vercel.app)" } }}
              onLoad={center ? () => setStatus("ready") : undefined}
              onError={center ? () => setStatus("failed") : undefined}
              style={[styles.tile, { left, top }]}
            />
          ))}
          <View style={styles.pin}><View style={styles.pinDot} /></View>
        </View>
      </View>
      <View style={styles.actions}>
        <Text style={styles.caption}>{point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}</Text>
      </View>
      {status === "loading" && <ActivityIndicator color="#00FFB3" />}
      {status === "failed" && (
        <View style={styles.actions}>
          <Text accessibilityRole="alert" style={styles.error}>{labels.mapUnavailable}</Text>
          <Pressable accessibilityRole="button" disabled={disabled} onPress={() => { setStatus("loading"); setAttempt(attempt + 1) }}>
            <Text style={styles.link}>{labels.retryMap}</Text>
          </Pressable>
        </View>
      )}
      {onConfirm && (
        <>
          <Text style={styles.caption}>{labels.checkPin}</Text>
          <Action disabled={disabled || status !== "ready"} text={labels.confirm} onPress={onConfirm} />
        </>
      )}
    </View>
  )
}

function Action({ text, disabled, onPress }: { text: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, disabled && styles.disabled]}>
      <Text style={styles.link}>{text}</Text>
    </Pressable>
  )
}

export function PlaceAttribution() {
  return (
    <View style={styles.actions}>
      <Pressable accessibilityRole="link" onPress={() => { void Linking.openURL("https://www.geoapify.com/") }}>
        <Text style={styles.link}>Powered by Geoapify</Text>
      </Pressable>
      <Pressable accessibilityRole="link" onPress={() => { void Linking.openURL(EVENT_MAP_COPYRIGHT) }}>
        <Text style={styles.link}>© OpenStreetMap contributors</Text>
      </Pressable>
    </View>
  )
}

export function LocationPicker({ location, labels, disabled, error }: {
  location: EventLocation
  labels: EventEditorMessages
  disabled: boolean
  error?: string
}) {
  const [manual, setManual] = useState(false)
  const [latitude, setLatitude] = useState("")
  const [longitude, setLongitude] = useState("")
  const point = location.candidate ?? location.confirmed

  return (
    <View style={styles.group}>
      {(["address", "city", "province", "countryCode", "venueName"] as const).map((field) => (
        <View key={field} style={styles.group}>
          <Text style={styles.label}>{labels[field]}</Text>
          <TextInput
            accessibilityLabel={labels[field]}
            editable={!disabled}
            value={location[field]}
            onChangeText={(text) => location.change(field, text)}
            placeholder={field === "address" ? labels.addressPlaceholder : undefined}
            placeholderTextColor="#99A9B6"
            returnKeyType="search"
            onSubmitEditing={location.busy ? undefined : location.search}
            style={styles.input}
          />
        </View>
      ))}
      <View style={styles.actions}>
        <Action text={labels.search} disabled={disabled || location.busy} onPress={location.search} />
        <Action text={labels.currentLocation} disabled={disabled || location.busy} onPress={() => location.useCurrentLocation(readDeviceCoordinates)} />
      </View>
      {location.busy && <Text accessibilityLiveRegion="polite" style={styles.label}>{labels.lookingUp}</Text>}
      {location.error && <Text accessibilityRole="alert" style={styles.error}>{labels[location.error]}</Text>}
      {location.matches.map((match) => (
        <Pressable
          key={JSON.stringify([match.geocodingProvider, match.placeId, match.latitude, match.longitude])}
          accessibilityRole="button"
          disabled={disabled}
          onPress={() => location.select(match)}
          style={styles.input}
        >
          <Text style={styles.label}>{[match.venueName, match.location, match.city, match.province].filter(Boolean).join(" · ")}</Text>
        </Pressable>
      ))}
      <PlaceAttribution />
      {point?.precision === "approximate" && <Text style={styles.caption}>{labels.approximate}</Text>}
      {(location.candidate?.locationSource === "manual" || location.confirmed?.locationSource === "manual") && (
        <View style={styles.group}>
          <Text style={styles.label}>{labels.timezone}</Text>
          <TextInput accessibilityLabel={labels.timezone} value={location.timezone} editable={!disabled}
            onChangeText={(value) => location.change("timezone", value)} placeholder="America/Argentina/Buenos_Aires"
            placeholderTextColor="#99A9B6" style={styles.input} />
        </View>
      )}
      {location.candidate?.locationSource === "manual" &&
        <Action text={labels.reverse} disabled={disabled || location.busy} onPress={location.reverse} />}
      <Action text={labels.manual} disabled={disabled} onPress={() => setManual(!manual)} />
      {manual && (
        <View style={styles.group}>
          <TextInput accessibilityLabel={labels.latitude} placeholder={labels.latitude} placeholderTextColor="#99A9B6"
            keyboardType="default" style={styles.input} editable={!disabled} value={latitude} onChangeText={setLatitude} />
          <TextInput accessibilityLabel={labels.longitude} placeholder={labels.longitude} placeholderTextColor="#99A9B6"
            keyboardType="default" style={styles.input} editable={!disabled} value={longitude} onChangeText={setLongitude} />
          <Action text={labels.preview} disabled={disabled} onPress={() => location.previewManual(latitude, longitude)} />
        </View>
      )}
      {point && <LocationMap key={`${point.latitude}:${point.longitude}`} point={point} labels={labels}
        disabled={disabled || location.busy} onConfirm={location.candidate ? location.confirm : undefined} />}
      {location.confirmed && <Text accessibilityLiveRegion="polite" style={styles.link}>{labels.confirmed}</Text>}
      {error && (error !== labels.unconfirmedLocation || !location.confirmed) && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  label: { color: "#FFFFFF", fontSize: 15 },
  input: { backgroundColor: "#1A3A4F", borderWidth: 1, borderColor: "#30616C", borderRadius: 12, padding: 12, color: "#FFFFFF", fontSize: 16 },
  action: { alignSelf: "flex-start", borderWidth: 1, borderColor: "#30616C", borderRadius: 12, padding: 10 },
  link: { color: "#00FFB3" },
  caption: { color: "#CDD6DD", fontSize: 12 },
  error: { color: "#FF90BB" },
  disabled: { opacity: 0.5 },
  map: { width: "100%", maxWidth: 320, height: 180, overflow: "hidden", borderRadius: 12, backgroundColor: "#1A3A4F" },
  mapCenter: { position: "absolute", left: "50%", top: "50%", width: 0, height: 0 },
  tile: { position: "absolute", width: EVENT_MAP_TILE_SIZE, height: EVENT_MAP_TILE_SIZE },
  pin: { position: "absolute", left: -10, top: -23, width: 20, height: 20, borderRadius: 10,
    borderBottomRightRadius: 0, backgroundColor: "#00FFB3", alignItems: "center", justifyContent: "center",
    transform: [{ rotate: "45deg" }] },
  pinDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#0E2A3E" },
})
