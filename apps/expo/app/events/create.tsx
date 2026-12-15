import * as ImagePicker from "expo-image-picker"
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native"
import { useLocalSearchParams, useRouter } from "expo-router"
import { PlanFields, Preview } from "@radar/ui/events/plan-fields"
import {
  useAuthStore,
  eventCategoryOptions,
  eventEditorMessages,
  useEventEditor,
  useEventForEdit,
  type EventEditorMessages,
} from "@radar/features"
import type { IEventResponse } from "@radar/types"
import { EventDateField } from "../../components/events/event-date-field"
import { LocationPicker } from "../../components/events/location-picker"

function EventForm({
  plan,
  event,
  labels,
  locale,
  onSaved,
}: {
  plan: boolean
  event?: IEventResponse
  labels: EventEditorMessages
  locale: string
  onSaved: () => void
}) {
  const editor = useEventEditor(event, onSaved, plan)
  const { fields, change, location, timezone, errors, saving, save, cover, selectCover } = editor
  const message = (field: string) => labels[errors[field] as keyof EventEditorMessages]
  const fieldError = (field: string) =>
    message(field) && (
      <Text accessibilityRole="alert" style={styles.error}>
        {message(field)}
      </Text>
    )

  const coverUri = cover && "uri" in cover ? cover.uri : event?.imageUrl
  async function pickCover() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85 })
      if (result.canceled) return
      const asset = result.assets[0]
      if (!asset) return
      selectCover(asset.file ?? {
        uri: asset.uri, name: asset.fileName ?? "cover.jpg", type: asset.mimeType ?? "image/jpeg", size: asset.fileSize,
      })
    } catch {
      Alert.alert(labels.coverPickerFailed)
    }
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <View style={styles.field}>
        <Text style={styles.label}>{labels.cover}</Text>
        {coverUri && <Image source={{ uri: coverUri }} style={styles.cover} />}
        <Pressable accessibilityRole="button" disabled={saving} style={styles.selectCover} onPress={() => void pickCover()}>
          <Text style={styles.label}>{labels.selectCover}</Text>
        </Pressable>
        {(cover || errors.cover) && <Pressable accessibilityRole="button" disabled={saving} onPress={() => selectCover()}>
          <Text style={styles.label}>{labels.discardCover}</Text>
        </Pressable>}
        {fieldError("cover")}
      </View>
      {(["title", "description", "category"] as const).map((field) => (
        <View key={field} style={styles.field}>
          <Text style={styles.label}>{labels[field]}</Text>
          <TextInput
            accessibilityLabel={labels[field]}
            editable={!saving}
            multiline={field === "description"}
            style={[styles.input, field === "description" && styles.textArea]}
            value={fields[field]}
            onChangeText={(value) => change(field, value)}
          />
          {field === "category" && (
            <View style={styles.categories}>
              {eventCategoryOptions(locale).map(({ value, label }) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: fields.category === value }}
                  disabled={saving}
                  onPress={() => change("category", value)}
                  style={[styles.category, fields.category === value && styles.selectedCategory]}
                >
                  <Text style={styles.label}>{label}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {fieldError(field)}
        </View>
      ))}
      <PlanFields editor={editor} plan={plan} labels={labels} group={event?.hasWhatsAppGroup} />
      <LocationPicker
        location={location}
        disabled={saving}
        labels={labels}
        error={message("location") || message("venueName")}
      />
      {(["startDate", "endDate"] as const).map((field) => (
        <View key={field} style={styles.field}>
          <EventDateField
            label={labels[field]}
            labels={labels}
            value={fields[field]}
            disabled={saving}
            onChange={(value) => change(field, value)}
          />
          {fieldError(field)}
        </View>
      ))}
      <Text style={styles.caption}>{timezone ? `${labels.venueTime} (${timezone})` : labels.localTime}</Text>
      {(["maxAttendees", "price"] as const).map((field) => (
        <View key={field} style={styles.field}>
          <Text style={styles.label}>{labels[field]}</Text>
          <TextInput
            accessibilityLabel={labels[field]}
            editable={!saving}
            keyboardType={field === "price" ? "decimal-pad" : "number-pad"}
            style={styles.input}
            value={fields[field]}
            onChangeText={(value) => change(field, value)}
          />
          {fieldError(field)}
        </View>
      ))}
      <View style={styles.switch}>
        <Text style={styles.label}>{labels.isPublic}</Text>
        <Switch
          accessibilityLabel={labels.isPublic}
          disabled={saving}
          value={fields.isPublic}
          onValueChange={(value) => change("isPublic", value)}
        />
      </View>
      <Preview editor={editor} plan={plan} labels={labels} />
      {fieldError("save")}
      <Pressable
        accessibilityRole="button"
        disabled={saving || location.busy}
        onPress={() => {
          void save()
        }}
        style={[styles.save, (saving || location.busy) && styles.disabled]}
      >
        <Text style={styles.saveLabel}>
          {saving ? labels.saving : event ? labels.save : plan ? labels.plan : labels.create}
        </Text>
      </Pressable>
    </ScrollView>
  )
}

import { guarded } from "../../components/guard"
export default guarded(CreateEventScreen)
function CreateEventScreen() {
  const router = useRouter()
  const { eventId, fromDetail, type } = useLocalSearchParams<{
    type?: string
    eventId?: string
    fromDetail?: string
  }>()
  const { event, loading } = useEventForEdit(eventId)
  const plan = eventId ? event?.eventType === "plan" : type === "plan"
  const locale = useAuthStore((s) => s.profile?.language) ?? Intl.DateTimeFormat().resolvedOptions().locale
  const labels = eventEditorMessages(locale)
  const goToEvents = () =>
    router.dismissTo({
      pathname: "/events",
      params: eventId && fromDetail === "1" ? { detail: eventId } : {},
    })

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={labels.back}
          onPress={goToEvents}
          style={styles.back}
        >
          <Text style={styles.title}>←</Text>
        </Pressable>
        <Text style={styles.title}>
          {plan ? (eventId ? labels.editPlan : labels.plan) : eventId ? labels.edit : labels.create}
        </Text>
      </View>
      {loading ? (
        <ActivityIndicator accessibilityLabel={labels.loading} color="#00FFB3" style={styles.status} />
      ) : eventId && !event ? (
        <Text accessibilityRole="alert" style={[styles.error, styles.status]}>
          {labels.unavailable}
        </Text>
      ) : (
        <EventForm
          plan={plan}
          key={eventId ?? "create"}
          event={event}
          labels={labels}
          locale={locale}
          onSaved={goToEvents}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0E2A3E" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderColor: "#30616C",
  },
  back: { padding: 8 },
  title: { color: "#FFFFFF", fontSize: 24, fontWeight: "700" },
  content: { alignSelf: "center", width: "100%", maxWidth: 680, padding: 20, paddingBottom: 40, gap: 16 },
  field: { gap: 8 },
  label: { color: "#FFFFFF", fontSize: 15 },
  input: {
    backgroundColor: "#1A3A4F",
    borderWidth: 1,
    borderColor: "#30616C",
    padding: 12,
    color: "#FFFFFF",
    borderRadius: 12,
    fontSize: 16,
  },
  categories: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  category: {
    borderWidth: 1,
    borderColor: "#30616C",
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  selectedCategory: { borderColor: "#00FFB3", backgroundColor: "#215268" },
  selectCover: { alignSelf: "flex-start", paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16, borderWidth: 1, borderColor: "#00FFB3" },
  cover: { width: "100%", aspectRatio: 16 / 9, borderRadius: 12 },
  textArea: { minHeight: 100, textAlignVertical: "top" },
  caption: { color: "#CDD6DD", fontSize: 13 },
  error: { color: "#FF90BB", fontSize: 14 },
  status: { padding: 20 },
  switch: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" },
  save: { padding: 16, borderRadius: 24, backgroundColor: "#00FFB3", alignItems: "center" },
  saveLabel: { color: "#0E2A3E", fontWeight: "700" },
  disabled: { opacity: 0.5 },
})
