import type { ReactNode } from "react"
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native"
import { useRouter } from "expo-router"
import Svg, { Path } from "react-native-svg"
import { useGoogleAuth } from "@radar/features/auth/use-google-auth"

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim()
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim()

async function chooseAccount() {
  const { GoogleSignin } = await import("@react-native-google-signin/google-signin")
  GoogleSignin.configure({ webClientId, iosClientId, offlineAccess: false })
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
  const result = await GoogleSignin.signIn()
  if (result.type === "cancelled") return null
  // Radar owns the session. Release the SDK's cached account for the next interactive sign-in.
  await GoogleSignin.signOut()
  if (!result.data.idToken) throw new Error("Missing Google ID token")
  return result.data.idToken
}

function GoogleIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" accessible={false}>
      <Path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z" />
      <Path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <Path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z" />
      <Path fill="#EA4335" d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.82 6.05l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36Z" />
    </Svg>
  )
}

export function GoogleAuth({ children, disabled, next }: { children: ReactNode; disabled: boolean; next: string }) {
  const router = useRouter()
  const auth = useGoogleAuth(Intl.DateTimeFormat().resolvedOptions().locale, () => router.replace(next as never))
  const { labels, registration, link, busy } = auth
  if (!webClientId || Platform.OS === "web" || (Platform.OS === "ios" && !iosClientId)) return children

  return (
    <>
      <View style={styles.section}>
        {busy ? (
          <View style={styles.row}>
            <ActivityIndicator color="#00FFB3" />
            <Text accessibilityLiveRegion="polite" style={styles.text}>{labels.loading}</Text>
          </View>
        ) : link || registration ? (
          <>
            {link && (
              <>
                <Text style={styles.text}>{labels.link}</Text>
                <Text style={styles.text}>{link.email}</Text>
                <TextInput style={styles.input} value={auth.password} onChangeText={auth.setPassword} maxLength={1024} secureTextEntry
                  autoComplete="current-password" accessibilityLabel={labels.password} placeholder={labels.password} placeholderTextColor="#C5C5C5" />
              </>
            )}
            {registration && (
              <>
                <Text style={styles.text}>{labels.register}</Text>
                {registration.missingFields.map((field) => (
                  <TextInput key={field} maxLength={100} style={styles.input} accessibilityLabel={labels[field]}
                    placeholder={labels[field]} placeholderTextColor="#C5C5C5" value={auth.names[field]}
                    onChangeText={(value) => auth.setNames({ ...auth.names, [field]: value })} />
                ))}
                <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: auth.accepted }}
                  accessibilityLabel={`${labels.accept} ${labels.terms} ${labels.and} ${labels.privacy}`}
                  style={styles.row} onPress={() => auth.setAccepted(!auth.accepted)}>
                  <Text style={styles.box}>{auth.accepted ? "✓" : ""}</Text>
                  <Text style={styles.text}>{labels.accept} {labels.terms} {labels.and} {labels.privacy}</Text>
                </Pressable>
                <Text style={styles.text}>
                  <Text accessibilityRole="link" style={styles.link} onPress={() => router.push("/terms-conditions")}>{labels.terms}</Text>
                  {" · "}
                  <Text accessibilityRole="link" style={styles.link} onPress={() => router.push("/privacy-policy")}>{labels.privacy}</Text>
                </Text>
              </>
            )}
            <Pressable accessibilityRole="button" style={[styles.button, styles.confirm, !auth.ready && styles.disabled]}
              disabled={!auth.ready} onPress={() => void auth.submit()}>
              <Text style={styles.buttonText}>{link ? labels.confirmLink : labels.create}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" style={styles.row} onPress={auth.cancel}>
              <Text style={styles.link}>{labels.cancel}</Text>
            </Pressable>
          </>
        ) : (
          <Pressable accessibilityRole="button" disabled={disabled} onPress={() => void auth.submit(chooseAccount)}
            style={({ pressed }) => [styles.button, (pressed || disabled) && styles.disabled]}>
            <GoogleIcon />
            <Text style={styles.buttonText}>{labels.button}</Text>
          </Pressable>
        )}
        {!!auth.message && <Text accessibilityLiveRegion="polite" accessibilityRole="alert" style={styles.text}>{auth.message}</Text>}
        {!link && !registration && (
          <View style={styles.row}><View style={styles.line} /><Text style={styles.text}>{labels.or}</Text><View style={styles.line} /></View>
        )}
      </View>
      {!link && !registration && !busy && children}
    </>
  )
}

const styles = StyleSheet.create({
  section: { gap: 14 },
  text: { color: "#E3E3E3", fontSize: 15, lineHeight: 22, flexShrink: 1 },
  link: { color: "#00FFB3", textDecorationLine: "underline" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, minHeight: 44 },
  line: { flex: 1, height: 1, backgroundColor: "#444" },
  button: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12,
    minHeight: 48, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: "#FFF", borderColor: "#747775", borderWidth: 1,
  },
  buttonText: { color: "#1F1F1F", fontWeight: "500", fontSize: 14, flexShrink: 1 },
  disabled: { opacity: 0.55 },
  input: { minHeight: 52, paddingHorizontal: 16, backgroundColor: "#1A1A1A", borderRadius: 12, color: "#FFF", fontSize: 16 },
  confirm: { backgroundColor: "#00FFB3", borderColor: "#00FFB3" },
  box: { borderWidth: 1, borderRadius: 4, borderColor: "#00FFB3", textAlign: "center", color: "#00FFB3", width: 22, height: 22 },
})
