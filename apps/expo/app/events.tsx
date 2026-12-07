"use client"

import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from "react-native"
import { useCallback, useState } from "react"
import { useFocusEffect, useRouter } from "expo-router"
import { eventListCategories, useEventsList, useEventsStore, useAuthStore } from "@radar/features"
import { eventService } from "@radar/api"
import { PlaceAttribution } from "../components/events/location-picker"
import { BottomNavNative } from "../../../packages/ui/navigation/bottom-nav.native"
import { Edit, Trash2 } from "lucide-react-native"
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
  const { toggleInterest, removeEvent } = useEventsStore()
  const { user } = useAuthStore()

  const handleInterestClick = async (eventId: string, isInterested: boolean) => {
    if (!user?.userId) return
    try {
      if (isInterested) {
        await eventService.unmarkInterest(eventId)
      } else {
        await eventService.markInterest(eventId)
      }
      toggleInterest(eventId, user.userId)
    } catch (error) {
      console.error("[v0] Error toggling interest:", error)
    }
  }

  const handleDeleteEvent = (eventId: string) => {
    Alert.alert(
      "Eliminar evento",
      "¿Estás seguro que deseas eliminar el evento?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              await eventService.deleteEvent(eventId)
              removeEvent(eventId)
              Alert.alert("Éxito", "Evento eliminado correctamente")
            } catch (error) {
              console.error("[v0] Error deleting event:", error)
              Alert.alert("Error", "Error al eliminar el evento")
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
          const isOwner = event.userId === user?.userId
          const distance = formatEventDistance(event.distance, "es-AR")
          const start = formatEventDate(event.startDate, "es-AR", event.timezone)
          const end = formatEventDate(event.endDate, "es-AR", event.timezone)

          return (
            <View key={event.eventId} style={styles.eventCardWrapper}>
              <TouchableOpacity
                style={styles.eventCard}
                onPress={() => router.push(`/events/${event.eventId}`)}
              >
                <View style={styles.eventImage}>
                  <Text style={styles.eventImageText}>{event.title[0]}</Text>
                </View>

                <View style={styles.eventInfo}>
                  <Text style={styles.eventTitle} numberOfLines={1}>
                    {event.title}
                  </Text>
                  <Text style={styles.eventLocation} numberOfLines={1}>
                    📍 {event.location}{distance ? ` · ${distance}` : ""}
                  </Text>
                  <View style={styles.eventMeta}>
                    <Text style={styles.eventStatus}>{isRadarEventInProgress(event, now) ? "En curso" : "Próximamente"}</Text>
                    <Text style={styles.eventDate}>Inicio · {start ?? "Sin informar"}</Text>
                    <Text style={styles.eventDate}>Finalización · {end ?? "Sin informar"}</Text>
                    <Text style={styles.eventAttendees}>👥 {event.attendeesCount ?? event.InterestedUsers?.length ?? 0}</Text>
                  </View>
                  <View style={styles.eventFooter}>
                    <View style={styles.categoryBadge}>
                      <Text style={styles.categoryBadgeText}>{event.category}</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.interestButton, isInterested && styles.interestButtonActive]}
                      onPress={() => handleInterestClick(event.eventId, isInterested || false)}
                    >
                      <Text style={[styles.interestButtonText, isInterested && styles.interestButtonTextActive]}>
                        {isInterested ? "No me interesa" : "Me interesa ❤️"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>

              {isOwner && (
                <View style={styles.eventActions}>
                  <TouchableOpacity
                    style={styles.editButton}
                    accessibilityLabel="Editar evento"
                    onPress={() => router.push({ pathname: "/events/create", params: { eventId: event.eventId } })}
                  >
                    <Edit color="#000" size={16} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    accessibilityLabel="Eliminar evento"
                    onPress={() => handleDeleteEvent(event.eventId)}
                  >
                    <Trash2 color="#FFF" size={16} />
                  </TouchableOpacity>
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
  eventImage: {
    width: "100%",
    height: 120,
    backgroundColor: "#00FFB3",
    justifyContent: "center",
    alignItems: "center",
  },
  eventImageText: {
    fontSize: 48,
    fontWeight: "bold",
    color: "#000000",
  },
  eventInfo: {
    padding: 16,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 8,
  },
  eventLocation: {
    fontSize: 14,
    color: "#8B8B8B",
    marginBottom: 8,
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
  eventAttendees: {
    fontSize: 14,
    color: "#8B8B8B",
  },
  eventFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
