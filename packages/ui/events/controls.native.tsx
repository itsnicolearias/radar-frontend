import { useState } from "react"
import {
  Image,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Linking,
  Share,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import DateTimePicker from "@react-native-community/datetimepicker"
import { Users, CalendarDays } from "lucide-react-native"
import { formatEventDate } from "@radar/features/events/event-dates"
import type { ActionProps, FieldProps, StackProps, CopyProps, FrameProps } from "./controls.types"
export function Action({ label, onPress, selected, expanded, primary, danger, disabled }: ActionProps) {
  const filled = primary || selected
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, expanded, disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        opacity: pressed || disabled ? 0.6 : 1,
        minHeight: 42,
        justifyContent: "center",
        maxWidth: "100%",
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: filled ? "#00FFB3" : "#393939",
        backgroundColor: filled ? "#00FFB3" : "#191919",
      })}
    >
      <Text
        style={{
          textAlign: "center",
          fontWeight: "600",
          color: filled ? "black" : danger ? "#ff91ab" : "white",
        }}
      >
        {label}
      </Text>
    </Pressable>
  )
}
export function Field({ label, value, change, type, placeholder }: FieldProps) {
  const [pick, set] = useState(false)
  if (type === "date")
    return (
      <View>
        <Action label={value || label} onPress={() => set(!pick)} />
        {pick && (
          <DateTimePicker
            value={value ? new Date(value + "T12:00") : new Date()}
            mode="date"
            onChange={(e, d) => {
              set(false)
              if (d && e.type === "set") change(formatEventDate(d).slice(0, 10))
            }}
          />
        )}
      </View>
    )
  return (
    <View style={{ flexGrow: 1, minWidth: 130 }}>
      <Text style={{ color: "#ccc" }}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        secureTextEntry={type === "password"}
        autoCapitalize="none"
        keyboardType={type === "email" ? "email-address" : "default"}
        placeholder={placeholder}
        value={value}
        onChangeText={change}
        style={{
          backgroundColor: "#191919",
          borderColor: "#393939",
          borderWidth: 1,
          borderRadius: 12,
          color: "white",
          fontSize: 16,
          padding: 12,
        }}
      />
    </View>
  )
}
export function Stack({ children, row, panel }: StackProps) {
  return (
    <View
      style={[
        { gap: row ? 8 : 12 },
        row && { flexDirection: "row", flexWrap: "wrap", alignItems: "center" },
        panel && {
          backgroundColor: "#101010",
          borderColor: "#292929",
          borderWidth: 1,
          padding: 16,
          borderRadius: 24,
        },
      ]}
    >
      {children}
    </View>
  )
}
export function Copy({ children, kind }: CopyProps) {
  const big = kind === "title" || kind === "heading"
  return (
    <Text
      accessibilityRole={big ? "header" : undefined}
      accessibilityLiveRegion={kind === "notice" ? "polite" : undefined}
      style={{
        flexShrink: 1,
        fontWeight: big ? "700" : "500",
        fontSize: kind === "title" ? 24 : big ? 20 : kind === "muted" ? 14 : 16,
        color:
          kind === "accent"
            ? "#00FFB3"
            : kind === "plan"
            ? "#FF9F43"
            : kind === "event"
            ? "#FF659C"
            : kind === "notice"
            ? "#ffe1a0"
            : kind === "muted"
            ? "#ccc"
            : "white",
      }}
    >
      {children}
    </Text>
  )
}
export function Frame({ children, header, footer, offset, remember }: FrameProps) {
  return (
    <SafeAreaView
      edges={footer ? ["top", "left", "right"] : undefined}
      style={{ flex: 1, backgroundColor: "black" }}
    >
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={{ padding: 14, borderBottomColor: "#222", borderBottomWidth: 1 }}>{header}</View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentOffset={{ x: 0, y: offset ?? 0 }}
          onScroll={(e) => remember?.(e.nativeEvent.contentOffset.y)}
          contentContainerStyle={{ padding: 16, paddingBottom: 42 }}
        >
          {children}
        </ScrollView>
        {footer}
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
export function Cover({ plan, category }: { plan: boolean; category: string }) {
  const Icon = plan ? Users : CalendarDays,
    color = plan ? "#FF9F43" : "#ff568e"
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        backgroundColor: plan ? "#331A09" : "#360a1a",
        padding: 20,
        borderRadius: 16,
      }}
    >
      <Icon size={28} color={color} />
      <Text style={{ color, flexShrink: 1 }}>{category}</Text>
    </View>
  )
}
export const openUrl = (url: string) => Linking.openURL(url)
export async function shareActivity(data: { title: string; text: string; url: string }) {
  await Share.share({ title: data.title, message: [data.title, data.text, data.url].join("\n") })
  return false
}

export function ParticipantPhoto({ url }: { url: string }) {
  return <Image source={{ uri: url }} style={{ width: 36, height: 36, borderRadius: 18 }} />
}
