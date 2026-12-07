import { useState } from "react"
import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native"
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker"
import { formatEventDate, parseEventDate, type EventEditorMessages } from "@radar/features"

type PickerMode = "date" | "time"

export function EventDateField({ label, labels, value, onChange, disabled }: {
  label: string
  labels: EventEditorMessages
  value: string
  onChange: (value: string) => void
  disabled: boolean
}) {
  const [datePart, timePart = ""] = value.split("T")
  const [picker, setPicker] = useState<{ mode: PickerMode; draft: Date }>()
  const [hour = 0, minute = 0] = timePart ? timePart.split(":").map(Number) : []
  const calendarDate = datePart ? parseEventDate(`${datePart}T12:00`) : undefined
  const timeDate = new Date(2000, 0, 1, hour, minute)

  function commit(mode: PickerMode, date: Date) {
    const [chosenDate, chosenTime] = formatEventDate(date).split("T")
    onChange(mode === "date" ? `${chosenDate}T${timePart}` : `${datePart}T${chosenTime}`)
  }

  function open(mode: PickerMode) {
    const draft = mode === "date" ? calendarDate ?? new Date() : timePart ? timeDate : new Date()
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: draft,
        mode,
        onChange: (event, selected) => {
          if (event.type === "set" && selected) commit(mode, selected)
        },
      })
    } else {
      setPicker({ mode, draft })
    }
  }

  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${labels.chooseDate}`}
          style={styles.control} disabled={disabled} onPress={() => open("date")}>
          <Text style={styles.label}>{calendarDate?.toLocaleDateString() ?? labels.chooseDate}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${labels.chooseTime}`}
          style={styles.control} disabled={disabled} onPress={() => open("time")}>
          <Text style={styles.label}>
            {timePart ? timeDate.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : labels.chooseTime}
          </Text>
        </Pressable>
      </View>
      {picker && (
        <Modal transparent animationType="fade" onRequestClose={() => setPicker(undefined)}>
          <View style={styles.overlay}>
            <View style={styles.dialog} accessibilityViewIsModal>
              <Text style={styles.label}>{label}</Text>
              <DateTimePicker value={picker.draft} mode={picker.mode} display="spinner" themeVariant="dark"
                onChange={(_, selected) => { if (selected) setPicker({ ...picker, draft: selected }) }} />
              <View style={styles.row}>
                <Pressable accessibilityRole="button" style={styles.control} onPress={() => setPicker(undefined)}>
                  <Text style={styles.label}>{labels.cancel}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" style={styles.control} onPress={() => {
                  commit(picker.mode, picker.draft)
                  setPicker(undefined)
                }}>
                  <Text style={styles.label}>{labels.done}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  label: { color: "#FFFFFF", fontSize: 15 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  control: { flexGrow: 1, borderRadius: 12, padding: 12, backgroundColor: "#1A3A4F" },
  overlay: { flex: 1, padding: 16, backgroundColor: "#000B", justifyContent: "center" },
  dialog: { alignSelf: "center", width: "100%", maxWidth: 420, padding: 16, gap: 10, borderRadius: 16, backgroundColor: "#163247" },
})
