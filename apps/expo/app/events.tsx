"use client"

import { FeedbackView } from "@radar/ui/feedback/feedback-view.native"
import { EventCardPress } from "@radar/ui/feedback/event-card-press.native"
import { useEventInterest } from "@radar/features/events/use-event-interest"
import { showFeedback } from "@radar/features/notifications/use-feedback-store"
import { DialogPresence } from "@radar/ui/feedback/dialog.native"
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from "react-native"
import { useCallback, useState } from "react"
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router"
import { eventListCategories, useEventsList, useEventsStore, useAuthStore } from "@radar/features"
import { eventService } from "@radar/api"
import { PlaceAttribution } from "../components/events/location-picker"
import { BottomNavNative } from "../../../packages/ui/navigation/bottom-nav.native"
import { Edit, Trash2 } from "lucide-react-native"
import type { IEventResponse } from "@radar/types"
import { canEditOwnEvent, canManageEvent } from "../../../packages/features/events/event-source"
import { EventDetailModal } from "../../../packages/ui/events/event-detail-modal.native"
import { EventMedia, EventMetadata, EventSourceBadge } from "../../../packages/ui/events/event-metadata.native"
import { eventPresentation } from "../../../packages/ui/events/event-presentation"
import { isRadarEventInProgress } from "../../../packages/features/events/radar-event-status"
import { formatEventDate, formatEventDistance } from "../../../packages/ui/events/event-detail-fields"

const CATEGORY_LABELS = { music: "Música", food: "Gastronomía", art: "Arte", sports: "Deportes", social: "Social" }

export default function EventsScreen() {
  const router = useRouter()
  const [isFocused, setIsFocused] = useState(false)
  useFocusEffect(useCallback(() => {
    setIsFocused(true)
    return () => setIsFocused(false)
  }, []))
  const {
    events, now, showMyEvents, setShowMyEvents, selectedCategory, setSelectedCategory,
    radius, radiusOptions, setRadius, missingLocation, radiusUnavailable, isLoading, hasError, hasMore, loadMore,
  } = useEventsList(isFocused)
  const { removeEvent } = useEventsStore()
  const { user } = useAuthStore()
  const detailId = useLocalSearchParams<{ detail?: string }>().detail
  const [selection, setSelection] = useState<string | null | undefined>(undefined)
  const selectedEventId = detailId ?? selection
  const ownedEvent = useEventsStore((state) => state.myEvents.find((event) => event.eventId === selectedEventId))
  const selectedEvent = events.find((event) => event.eventId === selectedEventId) ?? ownedEvent
  const closeDetails = () => {
    setSelection(null)
    if (detailId) router.setParams({ detail: undefined })
  }

  const { changeInterest, pending, claimInterest, interestCue } = useEventInterest(() => {
    showFeedback("No se pudo actualizar tu interés", "error")
  })

  const handleDeleteEvent = (event: IEventResponse) => {
    const { eventId } = event
    const canDelete = () => canManageEvent(event, useAuthStore.getState().user?.userId, "canDelete")
    const token = useAuthStore.getState().token
    if (!canDelete()) return
    Alert.alert(
      "Eliminar evento",
      "¿Estás seguro que deseas eliminar el evento?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            if (token !== useAuthStore.getState().token || !canDelete()) return
            try {
              await eventService.deleteEvent(eventId)
              removeEvent(eventId)
              showFeedback("Evento eliminado correctamente", "success")
            } catch (error) {
              console.error("[v0] Error deleting event:", error)
              showFeedback("Error al eliminar el evento", "error")
            }
          },
        },
      ]
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Eventos Cercanos</Text>
          <TouchableOpacity style={styles.createButton} accessibilityLabel="Crear evento" onPress={() => router.push("/events/create")}>
            <Text style={styles.createButtonText}>+</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesScroll}>
          {[null, ...eventListCategories].map((category) => (
            <TouchableOpacity
              key={category ?? "all"}
              style={[styles.categoryChip, selectedCategory === category && styles.categoryChipActive]}
              onPress={() => setSelectedCategory(selectedCategory === category ? null : category)}
              accessibilityState={{ selected: selectedCategory === category }}
            >
              <Text style={[styles.categoryText, selectedCategory === category && styles.categoryTextActive]}>
                {category ? CATEGORY_LABELS[category] : "Todos"}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {!showMyEvents && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesScroll} accessibilityLabel="Radio de búsqueda">
            {radiusOptions.map((meters) => (
              <TouchableOpacity key={meters} accessibilityRole="button" accessibilityState={{ selected: radius === meters }}
                style={[styles.categoryChip, radius === meters && styles.categoryChipActive]} onPress={() => setRadius(meters)}>
                <Text style={[styles.categoryText, radius === meters && styles.categoryTextActive]}>
                  {(meters / 1000).toLocaleString("es-AR")} km
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        <TouchableOpacity
          style={[styles.myEventsButton, showMyEvents && styles.myEventsButtonActive]}
          onPress={() => setShowMyEvents(!showMyEvents)}
          accessibilityState={{ selected: showMyEvents }}
        >
          <Text style={[styles.myEventsText, showMyEvents && styles.myEventsTextActive]}>
            {showMyEvents ? "Mostrando mis eventos" : "Mis eventos"}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {events.some((event) => event.locationSource || event.geocodingProvider) && (
          <View style={styles.attribution}><PlaceAttribution /></View>
        )}
        {missingLocation && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Ubicación no disponible</Text>
            <Text style={styles.emptySubtext}>Activa los permisos de ubicación para ver eventos cercanos.</Text>
          </View>
        )}
        {radiusUnavailable && <Text style={[styles.emptyState, styles.emptyText]}>Tu plan no incluye búsquedas cercanas.</Text>}
        {events.length === 0 && !isLoading && !hasError && !missingLocation && !radiusUnavailable && !hasMore && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {showMyEvents ? "No hay eventos propios activos con estos filtros" : "No hay eventos cercanos con estos filtros"}
            </Text>
          </View>
        )}
        {events.map((event) => {
          const isInterested = event.InterestedUsers?.some((u) => u.userId === user?.userId)
          const canEdit = canEditOwnEvent(event, user?.userId)
          const canDelete = canManageEvent(event, user?.userId, "canDelete")
          const { badge, fields, imageUrl } = eventPresentation(event)
          const distance = formatEventDistance(event.distance, "es-AR")
          const start = formatEventDate(event.startDate, "es-AR", event.timezone)
          const end = formatEventDate(event.endDate, "es-AR", event.timezone)

          return (
            <View key={event.eventId} style={styles.eventCardWrapper}>
              <View style={styles.eventCard}>
                <EventCardPress label={event.title} onPress={() => setSelection(event.eventId)}>
                  <EventMedia title={event.title} url={imageUrl} />
                  <View style={styles.eventHeading}>
                    <EventSourceBadge label={badge} />
                    <Text style={styles.eventTitle}>{event.title}</Text>
                    {(event.location || distance) && (
                      <Text style={styles.eventLocation} numberOfLines={1}>
                        {[event.location, distance].filter(Boolean).join(" · ")}
                      </Text>
                    )}
                  </View>
                </EventCardPress>

                <View style={styles.eventInfo}>
                  <View style={styles.eventMeta}>
                    {start && (
                      <Text style={styles.eventStatus}>{isRadarEventInProgress(event, now) ? "En curso" : "Próximamente"}</Text>
                    )}
                    <Text style={styles.eventDate}>Inicio · {start ?? "Sin informar"}</Text>
                    <Text style={styles.eventDate}>Finalización · {end ?? "Sin informar"}</Text>
                    <EventMetadata fields={fields} />
                  </View>
                  <View style={styles.eventFooter}>
                    {event.category && (
                      <View style={styles.categoryBadge}>
                        <Text style={styles.categoryBadgeText}>{event.category}</Text>
                      </View>
                    )}
                    <FeedbackView effect="confirm" cue={interestCue(event.eventId)} claim={claimInterest}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        disabled={pending.has(event.eventId)}
                        accessibilityState={{ selected: !!isInterested, busy: pending.has(event.eventId), disabled: pending.has(event.eventId) }}
                        style={[styles.interestButton, isInterested && styles.interestButtonActive]}
                        onPress={() => changeInterest(event.eventId, !!isInterested)}
                      >
                        <Text style={[styles.interestButtonText, isInterested && styles.interestButtonTextActive]}>
                          {isInterested ? "No me interesa" : "Me interesa ❤️"}
                        </Text>
                      </TouchableOpacity>
                    </FeedbackView>
                  </View>
                </View>
              </View>

              {(canEdit || canDelete) && (
                <View style={styles.eventActions}>
                  {canEdit && <TouchableOpacity
                    style={styles.editButton}
                    accessibilityRole="button"
                    accessibilityLabel="Editar evento"
                    onPress={() => router.push({ pathname: "/events/create", params: { eventId: event.eventId } })}
                  >
                    <Edit color="#000" size={16} />
                  </TouchableOpacity>}
                  {canDelete && <TouchableOpacity
                    style={styles.deleteButton}
                    accessibilityRole="button"
                    accessibilityLabel="Eliminar evento"
                    onPress={() => handleDeleteEvent(event)}
                  >
                    <Trash2 color="#FFF" size={16} />
                  </TouchableOpacity>}
                </View>
              )}
            </View>
          )
        })}
        {(isLoading || hasError || hasMore) && (
          <View style={styles.pagination} accessibilityLiveRegion="polite">
            {isLoading && <ActivityIndicator color="#00FFB3" accessibilityLabel="Cargando eventos" />}
            {hasError && <Text style={styles.emptySubtext}>No se pudieron cargar los eventos.</Text>}
            {(hasError || hasMore) && (
              <TouchableOpacity accessibilityRole="button" style={styles.categoryChip} onPress={loadMore}>
                <Text style={styles.eventStatus}>{hasError ? "Reintentar" : "Cargar más"}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      <DialogPresence>
        {selectedEvent && (
          <EventDetailModal
            event={selectedEvent}
            onEdit={(eventId) => {
              closeDetails()
              router.push({ pathname: "/events/create", params: { eventId, fromDetail: "1" } })
            }}
            onClose={closeDetails}
            inProgress={isRadarEventInProgress(selectedEvent, now)}
          />
        )}
      </DialogPresence>

      <BottomNavNative
        activeTab="events"
        onTabChange={(tab) => {
          if (tab === "chats") router.push("/chats")
          else if (tab === "radar") router.push("/radar")
          else if (tab === "profile") router.push("/profile")
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  header: {
    backgroundColor: "#000000",
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 255, 179, 0.2)",
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  createButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#00FFB3",
    justifyContent: "center",
    alignItems: "center",
  },
  createButtonText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#000000",
  },
  categoriesScroll: {
    marginBottom: 12,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#1A1A1A",
    marginRight: 8,
    borderWidth: 1,
    borderColor: "rgba(0, 255, 179, 0.2)",
  },
  categoryChipActive: {
    backgroundColor: "#00FFB3",
    borderColor: "#00FFB3",
  },
  categoryText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#8B8B8B",
  },
  categoryTextActive: {
    color: "#000000",
  },
  myEventsButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#1A1A1A",
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "rgba(0, 255, 179, 0.2)",
  },
  myEventsButtonActive: {
    backgroundColor: "#FF005C",
    borderColor: "#FF005C",
  },
  myEventsText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#8B8B8B",
  },
  myEventsTextActive: {
    color: "#FFFFFF",
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: "#000000",
  },
  attribution: { marginBottom: 12 },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 18,
    color: "#8B8B8B",
    marginBottom: 8,
  },
  emptySubtext: {
    textAlign: "center",
    fontSize: 14,
    color: "#5A6E7A",
  },
  eventCard: {
    backgroundColor: "#0a0e27",
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(0, 255, 179, 0.2)",
    overflow: "hidden",
  },
  eventHeading: { paddingHorizontal: 16, paddingTop: 12, gap: 6 },
  eventInfo: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 16 },
  eventTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  eventLocation: {
    fontSize: 14,
    color: "#8B8B8B",
  },
  eventMeta: {
    gap: 4,
    marginBottom: 12,
  },
  eventStatus: {
    color: "#00FFB3",
    fontWeight: "600",
  },
  pagination: {
    alignItems: "center",
    gap: 12,
    paddingBottom: 24,
  },
  eventDate: {
    fontSize: 14,
    color: "#8B8B8B",
  },
  eventFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: "rgba(0, 255, 179, 0.2)",
  },
  categoryBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#00FFB3",
  },
  interestButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#00FFB3",
  },
  interestButtonActive: {
    backgroundColor: "#FF005C",
  },
  interestButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000000",
  },
  interestButtonTextActive: {
    color: "#FFFFFF",
  },
  eventCardWrapper: {
    position: "relative",
    marginBottom: 16,
  },
  eventActions: {
    position: "absolute",
    top: 8,
    right: 8,
    flexDirection: "row",
    gap: 8,
  },
  editButton: {
    width: 32,
    height: 32,
    backgroundColor: "#00FFB3",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  deleteButton: {
    width: 32,
    height: 32,
    backgroundColor: "#FF005C",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
})
