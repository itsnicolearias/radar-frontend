"use client"

import { SignalWaves } from "@radar/ui/signals/signal-pulse.native"
import { useActiveSignals } from "@radar/features/radar/use-active-signals"
import { useRadarVisibility } from "@radar/features/radar/use-radar-visibility"
import { useSignalOpening } from "@radar/features/radar/use-signal-opening"
import { signalViewFeedback } from "@radar/ui/signals/signal-view-feedback"
import { RadarInvite } from "@radar/ui/radar/radar-invite.native"
import { signalCopy } from "@radar/ui/signals/signal-copy"
import { showFeedback } from "@radar/features/notifications/use-feedback-store"
import { useEmailVerification } from "@radar/features/auth/use-email-verification"
import { DialogPresence } from "@radar/ui/feedback/dialog.native"
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
  AppState,
} from "react-native"
import { LinearGradient } from "expo-linear-gradient"
import { useFocusEffect, useRouter } from "expo-router"
import { MotiView } from "moti"
import { Radio, MapPin, RefreshCcw } from "lucide-react-native"
import {
  useRadarStore,
  useSearchRadius,
  useSearchRadiusStore,
  useEventsStore,
  useAuthStore,
  useConnectionStore,
} from "@radar/features"
import { connectionService, profileViewService, radarService, signalService } from "@radar/api"
import type { IRadarUser, IRadarSignal } from "@radar/types"
import { BottomNavNative } from "../../../packages/ui/navigation/bottom-nav.native"
import { SendSignalModalNative } from "../../../packages/ui/signals/send-signal-modal.native"
import { SignalDetailModalNative } from "../../../packages/ui/signals/signal-detail-modal.native"
import { UserProfileModalNative } from "../../../packages/ui/profile/user-profile-modal.native"
import { UserMarkerNative } from "../../../packages/ui/radar/user-marker.native"
import { EventMarkerNative } from "../../../packages/ui/radar/event-marker.native"
import { useRadarEventClock } from "../../../packages/features/radar/use-radar-event-clock"
import { isCurrentSearchLocation } from "../../../packages/features/radar/use-search-location"
import { CentralUserMarkerNative } from "../../../packages/ui/radar/central-user-marker.native"
import { RadarAmbient } from "@radar/ui/radar/radar-ambient.native"
import { RadarEffectsNative, useRadarMotionEnabled } from "../../../packages/ui/radar/radar-effects.native"
import { useRadarDetections } from "../../../packages/ui/radar/radar-motion"
import GhostButton from "../../../packages/ui/components/ghost-button.native"
import InvisibleBadge from "../../../packages/ui/components/invisible-badge.native"
import { RadarCompassNative } from "../../../packages/ui/radar/radar-compass.native"
import { useScan } from "@radar/features/radar/use-scan"
import { peopleWithSenders, type Marker } from "@radar/features/radar/scan"
import { useGeolocation } from "@radar/features/geolocation/presence"
import { LocationPrompt } from "@radar/ui/profile/account"
import { Action, Stack, Copy } from "@radar/ui/events/controls"
import { guarded } from "../components/guard"
export default guarded(RadarScreen)
function RadarScreen() {
  const router = useRouter()
  const [focused, setFocused] = useState(false)
  useFocusEffect(
    useCallback(() => {
      setFocused(true)
      return () => setFocused(false)
    }, []),
  )
  const motionEnabled = useRadarMotionEnabled(focused)
  const claimDetection = useRadarDetections()
  const { user, token, isVisible, visibilityUpdating, toggleVisibility } = useAuthStore()
  useGeolocation(focused)
  const { refresh: refreshEmail } = useEmailVerification()
  const {
    nearbyUsers,
    nearbyEvents,
    nearbySignals,
    setNearbyUsers,
    setNearbySignals,
    addNearbySignal,
    setNearbyEvents,
    pruneExpiredEvents,
  } = useRadarStore()
  const { connections, setConnections } = useConnectionStore()

  const {
    location: currentLocation,
    radius,
    radiusOptions,
    setRadius,
    radiusReady,
  } = useSearchRadius(isVisible)
  const eventsRevision = useEventsStore((state) => state.revision)
  const [isSendSignalModalOpen, setIsSendSignalModalOpen] = useState(false)
  const {
    selected: selectedSignal,
    error: signalError,
    loading: signalLoading,
    retry: retrySignal,
    open: openSignal,
    close: closeSignal,
    closeFrom: closeSignalFrom,
  } = useSignalOpening()
  const { bySender, unavailable } = useActiveSignals(nearbySignals, selectedSignal)
  const ownSignal = isVisible && user?.userId ? bySender.get(user.userId) : undefined
  const openRadarSignal = (signal: IRadarSignal | undefined) =>
    openSignal(signal, currentLocation ? { ...currentLocation, radius } : undefined)
  const ownSignalControl = ownSignal && {
    label: signalCopy.open,
    onPress: () => openRadarSignal(ownSignal),
  }
  const [selectedUser, setSelectedUser] = useState<IRadarUser | null>(null)
  const requestId = useRef(0)
  const visibilityRevision = useRef(0)
  const pendingId = useRef<number | null>(null)
  const [partial, setPartial] = useState(false)
  const [failed, setFailed] = useState(false)
  const eventNow = useRadarEventClock()
  const { myPendingRequests: pendingsConnections, setMyPendingRequests: setPendingsConnections } =
    useConnectionStore()
  const [isSearching, setIsSearching] = useState(false)
  const [searchMessage, setSearchMessage] = useState("")

  const en = (
    useAuthStore((s) => s.profile?.language) ?? Intl.DateTimeFormat().resolvedOptions().locale
  ).startsWith("en")
  const searchMessages = en
    ? ["Looking for signals", "Checking the last recorded areas", "Exploring the area"]
    : [
        "Buscando nuevas señales",
        "Detectando señales en el Radar",
        "Escuchando nuevas señales",
        "Consultando las últimas zonas registradas",
        "Explorando el área",
        "Señales en detección",
      ]

  const fetchNearbyData = useCallback(async () => {
    if (
      !token ||
      !currentLocation ||
      !isVisible ||
      !radiusReady ||
      radius <= 0 ||
      pendingId.current === requestId.current
    )
      return

    const id = ++requestId.current
    pendingId.current = id
    const isCurrent = () =>
      requestId.current === id &&
      useAuthStore.getState().isVisible &&
      useAuthStore.getState().token === token &&
      isCurrentSearchLocation(currentLocation) &&
      useSearchRadiusStore.getState().radius === radius &&
      useEventsStore.getState().revision === eventsRevision
    pruneExpiredEvents(Date.now())
    setIsSearching(true)
    try {
      const { users, events, signals, hasMore } = await radarService.getNearby(
        currentLocation.latitude,
        currentLocation.longitude,
        radius,
        token,
        eventsRevision,
        visibilityRevision.current,
      )

      if (!isCurrent()) return

      setPartial(!!hasMore)
      setFailed(false)
      setNearbyUsers([...peopleWithSenders(users, signals).values()])
      setNearbySignals(signals)
      setNearbyEvents(events)

      const friends = await connectionService.getAcceptedConnections()
      if (!isCurrent()) return
      setConnections(friends)
      const pendings = await connectionService.getMyPendingConnections()
      if (isCurrent()) setPendingsConnections(pendings)
    } catch (error) {
      if (isCurrent()) {
        useSearchRadiusStore.getState().applyLimitError(error, token)
        setFailed(true)
      }
    } finally {
      if (pendingId.current === id) pendingId.current = null
      if (isCurrent())
        setTimeout(() => {
          if (isCurrent()) setIsSearching(false)
        }, 2000)
    }
  }, [
    currentLocation,
    isVisible,
    radius,
    radiusReady,
    token,
    eventsRevision,
    pruneExpiredEvents,
    setNearbyUsers,
    setNearbyEvents,
    setNearbySignals,
    setConnections,
  ])

  const refreshVisibility = useCallback(() => {
    requestId.current++
    visibilityRevision.current++
    return fetchNearbyData()
  }, [fetchNearbyData])

  useRadarVisibility(
    focused && isVisible && !visibilityUpdating && radiusReady,
    currentLocation,
    radius,
    refreshVisibility,
    closeSignalFrom,
  )

  useEffect(() => {
    closeSignal()
  }, [closeSignal, isVisible, token, focused])

  useEffect(() => {
    if (!isVisible) {
      setNearbyUsers([])
      setNearbyEvents([])
      setNearbySignals([])
      setIsSearching(false)
    }
  }, [isVisible, setNearbyUsers, setNearbyEvents, setNearbySignals])

  useFocusEffect(
    useCallback(() => {
      if (!isVisible) return

      void fetchNearbyData()
      let previousState = AppState.currentState
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active" && previousState !== "active") void fetchNearbyData()
        previousState = state
      })
      return () => {
        requestId.current++
        subscription.remove()
      }
    }, [fetchNearbyData, isVisible]),
  )

  useEffect(() => {
    if (!isSearching) return

    let index = 0
    const messageTimer = setInterval(() => {
      setSearchMessage(searchMessages[index])
      index = (index + 1) % searchMessages.length
    }, 2000)

    return () => clearInterval(messageTimer)
  }, [isSearching])

  const handleSendSignal = async (note?: string) => {
    const token = useAuthStore.getState().token
    try {
      const newSignal = await signalService.sendSignal(note)
      if (token !== useAuthStore.getState().token) return
      addNearbySignal({
        ...newSignal,
        Sender: newSignal.Sender ?? {
          userId: newSignal.senderId,
          displayName: user?.displayName,
          Profile: { photoUrl: useAuthStore.getState().profile?.photoUrl },
        },
      })
      showFeedback("Señal enviada", "success")
    } catch (error) {
      console.error("[radar] Error sending signal:")
      if (token === useAuthStore.getState().token) {
        showFeedback("No se pudo enviar la señal", "error")
      }
    }
  }

  useFocusEffect(
    useCallback(() => {
      void refreshEmail()
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") void refreshEmail()
      })
      return () => subscription.remove()
    }, [refreshEmail]),
  )

  const handleRespond = (signal: IRadarSignal) => {
    router.push(`/chats/${signal.senderId}`)
    closeSignal()
  }

  const handleViewProfile = async (userId: string) => {
    closeSignal()
    const foundUser = nearbyUsers.find((u) => u.userId === userId)
    if (foundUser) {
      setSelectedUser(foundUser)
    }
    try {
      await profileViewService.registerProfileView(userId)
    } catch (error) {
      console.error("Error registering profile view:")
    }
  }

  const handleSelectUser = async (user: IRadarUser) => {
    setSelectedUser(user)
    try {
      await profileViewService.registerProfileView(user.userId)
    } catch (error) {
      console.error("Error registering profile view:")
    }
  }

  const handleMessageUser = (userId: string) => {
    setSelectedUser(null)
    router.push(`/chats/${userId}`)
  }

  const isUserConnected = (userId: string): boolean => {
    const isConnected = connections.some((c) => c.receiverId === userId || c.senderId === userId)
    return isConnected
  }

  const isTheConnectionPending = (userId: string): boolean => {
    const isPending = pendingsConnections.some((c) => c.receiverId === userId)
    return isPending
  }

  const { width } = useWindowDimensions()
  const RADAR_SIZE = Math.min(420, width)
  const center = RADAR_SIZE / 2
  const scan = useScan(
    nearbyUsers,
    bySender,
    nearbyEvents,
    currentLocation,
    radius,
    user?.userId,
    RADAR_SIZE,
    eventNow,
    refreshVisibility,
    en,
  )
  const openMarker = (m: Marker) => {
    scan.expand("")
    if (m.event) router.push("/events/" + encodeURIComponent(m.event.eventId))
    else if (m.signal && (!m.user || scan.filter === "signals")) openRadarSignal(m.signal)
    else if (m.user) void handleSelectUser(m.user)
  }
  useEffect(() => {
    if (!currentLocation) {
      setSelectedUser(null)
      closeSignal()
      setIsSearching(false)
    } else if (selectedUser && !nearbyUsers.some((u) => u.userId === selectedUser.userId))
      setSelectedUser(null)
  }, [currentLocation, selectedUser, nearbyUsers, closeSignal])
  const info = failed
    ? en
      ? "Unable to refresh"
      : "No se pudo actualizar"
    : scan.range + (partial ? (en ? " loaded · more may exist" : " cargados · puede haber más") : "")
  const controls = (
    <Stack>
      <Copy kind="muted">
        {en
          ? "Approximate distance from the last recorded location."
          : "Distancia aproximada según la última ubicación registrada."}
      </Copy>
      {/* Filtro por tipo desactivado. El radar muestra todas las categorías. */}
      {/* <Stack row>
        {scan.options.map((o) => (
          <Action
            key={o.key}
            label={o.label}
            selected={scan.filter === o.key}
            onPress={() => scan.select(o.key)}
          />
        ))}
      </Stack> */}
      {scan.items && (
        <Stack panel>
          {scan.items.map((m) => (
            <Action
              key={m.id}
              label={m.event?.title || m.user?.displayName || "Radar"}
              onPress={() => openMarker(m)}
            />
          ))}
          <Action label={en ? "Close" : "Cerrar"} onPress={() => scan.expand("")} />
        </Stack>
      )}
    </Stack>
  )
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.radiusInfo}>
            <MapPin color="#00FFB3" size={14} />
            <Text style={styles.radiusLabel}>{radius / 1000} km</Text>
          </View>
        </View>
        <Text style={styles.title}>RADAR</Text>
        <View style={styles.headerRight}>
          <GhostButton
            onPress={isVisible ? toggleVisibility : () => router.push("/profile")}
            isActive={!isVisible}
          />
        </View>
      </View>

      <View style={styles.radiusFilter}>
        {radiusOptions.map((meters) => (
          <TouchableOpacity
            key={meters}
            accessibilityRole="button"
            accessibilityState={{ selected: radius === meters }}
            style={[styles.radiusButton, radius === meters && styles.radiusButtonActive]}
            onPress={() => {
              if (radius === meters) return
              requestId.current++
              setRadius(meters)
            }}
          >
            {radius === meters ? (
              <LinearGradient colors={["#00FFB3", "#1DE3F2"]} style={styles.radiusButtonGradient}>
                <Text style={styles.radiusButtonTextActive}>{meters / 1000} km</Text>
              </LinearGradient>
            ) : (
              <Text style={styles.radiusButtonText}>{meters / 1000} km</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {isSearching && searchMessage && (
        <MotiView
          from={{ opacity: 0, translateY: -20 }}
          animate={{ opacity: 1, translateY: 0 }}
          exit={{ opacity: 0, translateY: -20 }}
          style={styles.searchingBadge}
        >
          <Text style={styles.searchingText}>{searchMessage}</Text>
        </MotiView>
      )}

      {user?.invisibleMode && <InvisibleBadge text={en ? "Invisible mode on" : "Modo invisible activado"} />}

      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}>
        {!currentLocation && (
          <LocationPrompt
            en={en}
            profile={() => router.push("/profile")}
            agenda={() => router.push("/events")}
          />
        )}
        {isVisible && currentLocation && controls}
        <View style={styles.radarContainer}>
          <View
            style={{
              width: RADAR_SIZE,
              height: RADAR_SIZE,
              position: "relative",
            }}
          >
            <RadarAmbient size={RADAR_SIZE} animated={motionEnabled === true} />
            <RadarCompassNative />

            {motionEnabled && <RadarEffectsNative size={RADAR_SIZE} emphasized={isSearching} />}

            {[0.35, 0.6, 0.85].map((scale, i) => {
              const size = RADAR_SIZE * scale

              return (
                <View
                  key={i}
                  style={[
                    styles.radarCircle,
                    {
                      width: size,
                      height: size,
                      left: center - size / 2,
                      top: center - size / 2,
                    },
                  ]}
                />
              )
            })}

            {ownSignal && motionEnabled && <SignalWaves x={center} y={center} size={64} />}
            <View
              pointerEvents="box-none"
              style={{
                position: "absolute",
                left: center - 49,
                top: center - 49,
                width: 98,
                height: 98,
                zIndex: 20,
              }}
            >
              <CentralUserMarkerNative
                signal={ownSignalControl}
                motionEnabled={motionEnabled}
                initial={user?.displayName?.[0]?.toUpperCase() || user?.username?.[0]?.toUpperCase() || "U"}
              />
            </View>

            {scan.groups.map(({ position, items }) => {
              const m = items[0],
                feedback = {
                  motionEnabled,
                  claimDetection,
                  selected: selectedUser?.userId === m.user?.userId && !!m.user,
                }
              if (items.length > 1)
                return (
                  <TouchableOpacity
                    key={m.id}
                    accessibilityRole="button"
                    onPress={() => scan.expand(m.id)}
                    style={{
                      position: "absolute",
                      left: position.x - 24,
                      top: position.y - 24,
                      borderRadius: 24,
                      backgroundColor: "#00FFB3",
                      height: 48,
                      width: 48,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text>{items.length}</Text>
                  </TouchableOpacity>
                )
              return m.event ? (
                <EventMarkerNative
                  key={m.id}
                  event={m.event}
                  position={position}
                  onPress={() => openMarker(m)}
                  {...feedback}
                />
              ) : m.user ? (
                <UserMarkerNative
                  key={m.id}
                  user={m.user}
                  position={position}
                  hasSignal={!!m.signal}
                  onPress={() => openMarker(m)}
                  onSelectSignal={() => openRadarSignal(m.signal)}
                  signalLabel={signalCopy.open}
                  {...feedback}
                />
              ) : null
            })}
          </View>
        </View>
        {currentLocation && isVisible && (
          <View
            style={{
              flexDirection: "row",
              padding: 12,
              alignItems: "center",
              justifyContent: "space-evenly",
            }}
          >
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={en ? "Send signal" : "Enviar señal"}
              style={styles.sendSignalGradient}
              onPress={() => setIsSendSignalModalOpen(true)}
            >
              <Radio color="#00FFB3" size={28} />
            </TouchableOpacity>
            <View style={{ flexShrink: 1 }}>
              <Copy kind="accent">{scan.label}</Copy>
              <Copy kind="muted">{info}</Copy>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={scan.label}
              style={styles.refreshButton}
              onPress={scan.next}
              disabled={isSearching}
            >
              <RefreshCcw color="#00FFB3" size={20} />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
      <BottomNavNative
        activeTab="radar"
        onTabChange={(tab) => {
          if (tab === "chats") router.push("/chats")
          else if (tab === "events") router.push("/events")
          else if (tab === "profile") router.push("/profile")
        }}
      />

      <DialogPresence>
        {isSendSignalModalOpen && (
          <SendSignalModalNative onClose={() => setIsSendSignalModalOpen(false)} onSend={handleSendSignal} />
        )}
      </DialogPresence>

      <RadarInvite
        active={focused && isVisible && !visibilityUpdating && radiusReady && !!currentLocation}
        eventsRevision={eventsRevision}
      />

      <DialogPresence>
        {selectedSignal && (
          <SignalDetailModalNative
            signal={selectedSignal}
            isAuthor={selectedSignal.senderId === user?.userId}
            viewFeedback={signalViewFeedback(
              selectedSignal.viewCount,
              signalLoading,
              unavailable ? "unavailable" : signalError,
              retrySignal,
              signalCopy,
            )}
            onClose={closeSignal}
            onRespond={() => handleRespond(selectedSignal)}
            onViewProfile={() => handleViewProfile(selectedSignal.senderId)}
            isUserConnected={isUserConnected(selectedSignal.senderId)}
            isConnectionPending={() => isTheConnectionPending(selectedSignal.senderId)}
          />
        )}
      </DialogPresence>

      <DialogPresence>
        {selectedUser && (
          <UserProfileModalNative
            user={selectedUser}
            signal={bySender.get(selectedUser.userId)}
            onClose={() => setSelectedUser(null)}
            onMessage={() => handleMessageUser(selectedUser.userId)}
            isConnectionPending={() => isTheConnectionPending(selectedUser.userId)}
          />
        )}
      </DialogPresence>
    </View>
  )
}

const styles = StyleSheet.create({
  verificationLink: {
    alignSelf: "center",
    padding: 8,
    color: "#00FFB3",
    textDecorationLine: "underline",
  },
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
    backgroundColor: "rgba(26, 26, 26, 0.5)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 255, 179, 0.2)",
  },
  headerLeft: {
    flex: 1,
  },
  radiusInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: 2,
  },
  headerRight: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 8,
  },
  radiusLabel: {
    color: "#00FFB3",
    fontSize: 12,
    fontWeight: "600",
  },
  radiusFilter: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 4,
    gap: 6,
  },
  radiusButton: {
    flex: 1,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: "#1A1A1A",
    borderWidth: 1,
    borderColor: "rgba(0, 255, 179, 0.2)",
    alignItems: "center",
  },
  radiusButtonActive: {
    backgroundColor: "transparent",
    borderWidth: 0,
  },
  radiusButtonGradient: {
    paddingVertical: 2,
    paddingHorizontal: 16,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
  },
  radiusButtonText: {
    color: "#C5C5C5",
    fontSize: 12,
    fontWeight: "500",
  },
  radiusButtonTextActive: {
    color: "#000000",
    fontSize: 12,
    fontWeight: "600",
  },
  radarContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    backgroundColor: "#000000",
  },
  radarCircle: {
    position: "absolute",
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: "rgba(0, 255, 179, 0.2)",
  },
  centralUserWrapper: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
  },
  sendSignalButton: {
    position: "absolute",
    bottom: 32,
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 30,
  },
  sendSignalGradient: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  searchingBadge: {
    position: "absolute",
    top: 120,
    alignSelf: "center",
    backgroundColor: "rgba(0, 255, 179, 0.2)",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#00FFB3",
    zIndex: 50,
  },
  searchingText: {
    color: "#00FFB3",
    fontSize: 12,
    fontWeight: "600",
  },
  newBadge: {
    position: "absolute",
    backgroundColor: "#00FFB3",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 100,
  },
  newBadgeText: {
    color: "#000000",
    fontSize: 10,
    fontWeight: "700",
  },
  refreshButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#1A1A1A",
    borderWidth: 2,
    borderColor: "#00FFB3",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 30,
  },
  refreshBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#FF4FD8",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 40,
  },
  refreshBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
})
