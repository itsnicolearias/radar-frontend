import { FeedbackDialog } from "../feedback/dialog.native"
import React from "react"
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from "react-native"
import { X } from "lucide-react-native"
import type { IEventResponse } from "@radar/types"
import { useAuthStore } from "../../features/auth/use-auth-store"
import { canEditOwnEvent } from "../../features/events/event-source"
import { useEventDetails } from "../../features/events/use-event-details"
import { EventMedia, EventMetadata, EventSourceBadge } from "./event-metadata.native"
import { eventPresentation } from "./event-presentation"
import { eventDetailFields, eventDetailLabels } from "./event-detail-fields"

interface EventDetailModalProps {
  event: IEventResponse
  onClose: () => void
  onEdit?: (eventId: string) => void
  editLabel?: string
  inProgress?: boolean
  loadDetails?: boolean
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({ event: summary, onClose, onEdit, editLabel = "Editar", inProgress, loadDetails = false }) => {
  const userId = useAuthStore((state) => state.user?.userId)
  const event = useEventDetails(summary, loadDetails)
  const { badge, imageUrl, fields } = eventPresentation(event)

  return (
    <FeedbackDialog onClose={onClose} overlayStyle={styles.container} panelStyle={styles.modal}>
          <View style={styles.header}>
            <Text style={styles.title}>{event.title}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={eventDetailLabels.close} onPress={onClose}>
              <X color="#C5C5C5" />
            </TouchableOpacity>
          </View>
          <ScrollView bounces={false}>
            {inProgress && <Text style={styles.inProgress}>{eventDetailLabels.inProgress}</Text>}
            <View style={styles.summary}>
              <EventSourceBadge label={badge} />
              <EventMedia title={event.title} url={imageUrl} />
              {event.description && <Text style={styles.description}>{event.description}</Text>}
              <EventMetadata fields={fields} />
            </View>
            {eventDetailFields(event, eventDetailLabels).map(({ key, label, value }) => (
              <Text key={key} style={styles.detailText}>
                <Text style={styles.bold}>{label}</Text> {value}
              </Text>
            ))}
          </ScrollView>
          {onEdit && canEditOwnEvent(event, userId) && (
            <TouchableOpacity accessibilityRole="button" style={styles.edit} onPress={() => onEdit(event.eventId)}>
              <Text style={styles.editText}>{editLabel}</Text>
            </TouchableOpacity>
          )}
    </FeedbackDialog>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.9)",
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    backgroundColor: "#1A1A1A",
    padding: 24,
    borderRadius: 24,
    width: "90%",
    maxHeight: "90%",
    borderWidth: 1,
    borderColor: "rgba(0, 255, 179, 0.3)",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    flex: 1,
    marginRight: 8,
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  edit: { marginTop: 16, padding: 12, alignItems: "center", borderRadius: 20, backgroundColor: "#00FFB3" },
  editText: { color: "#000000", fontWeight: "700" },
  summary: { gap: 10, marginBottom: 16 },
  description: {
    color: "#C5C5C5",
    fontSize: 16,
    lineHeight: 24,
  },
  inProgress: {
    color: "#FF9CBD",
    fontWeight: "600",
    marginBottom: 12,
  },
  detailText: {
    color: "#FFFFFF",
    fontSize: 14,
    marginBottom: 8,
  },
  bold: {
    fontWeight: "bold",
  },
})
