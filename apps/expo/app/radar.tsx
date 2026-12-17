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
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, AppState } from "react-native"
import { LinearGradient } from "expo-linear-gradient"
import { useFocusEffect, useRouter } from "expo-router"
import { MotiView } from "moti"
import { Radio, MapPin, RefreshCcw } from "lucide-react-native"
import { useRadarStore, useSearchRadius, useSearchRadiusStore, useEventsStore, useAuthStore, useSocketEvent, useChatStore, useConnectionStore } from "@radar/features"
import { connectionService, profileViewService, radarService, signalService } from "@radar/api"
import type { IRadarUser, IRadarSignal, IConnectionResponse } from "@radar/types"
import { BottomNavNative } from "../../../packages/ui/navigation/bottom-nav.native"
import { SendSignalModalNative } from "../../../packages/ui/signals/send-signal-modal.native"
import { SignalDetailModalNative } from "../../../packages/ui/signals/signal-detail-modal.native"
import { UserProfileModalNative } from "../../../packages/ui/profile/user-profile-modal.native"
import { EventDetailModal } from "../../../packages/ui/events/event-detail-modal.native"
import { UserMarkerNative } from "../../../packages/ui/radar/user-marker.native"
import { EventMarkerNative } from "../../../packages/ui/radar/event-marker.native"
import { projectRadarEvents } from "../../../packages/features/radar/event-projection"
import { useRadarEventClock } from "../../../packages/features/radar/use-radar-event-clock"
import { isCurrentSearchLocation } from "../../../packages/features/radar/use-search-location"
import { isRadarEventInProgress } from "../../../packages/features/events/radar-event-status"
import { CentralUserMarkerNative } from "../../../packages/ui/radar/central-user-marker.native"
import { RadarAmbient } from "@radar/ui/radar/radar-ambient.native"
import { RadarEffectsNative, useRadarMotionEnabled } from "../../../packages/ui/radar/radar-effects.native"
import { useRadarDetections } from "../../../packages/ui/radar/radar-motion"
import GhostButton from "../../../packages/ui/components/ghost-button.native"
import InvisibleBadge from "../../../packages/ui/components/invisible-badge.native"
import { WelcomeModalNative } from "../../../packages/ui/modals/welcome-modal.native"
import { RadarCompassNative } from "../../../packages/ui/radar/radar-compass.native"
import { calculateBearing } from "../../../lib/utils/calculate-bearing"
import { resolveAllCollisions, type MarkerPosition } from "../../../lib/utils/collision-detection"

const MAX_USERS_ON_RADAR = 15

const { width } = Dimensions.get("window")
const RADAR_SIZE = width * 0.85
const center = RADAR_SIZE / 2
const RING_STEPS = [0.25, 0.4, 0.55, 0.7]
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const RADIAL_JITTER = 6
const ANGLE_JITTER = Math.PI / 36
const CENTRAL_MARKER_RADIUS = 32
const USER_MARKER_RADIUS = 24
const CENTER_PADDING = 6
const MIN_CENTER_DISTANCE = CENTRAL_MARKER_RADIUS + USER_MARKER_RADIUS + CENTER_PADDING

const hashToUnit = (value: string, salt = ""): number => {
  let hash = 0
  const input = `${value}:${salt}`
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0
  }
  return Math.abs(hash % 1000) / 1000
}

function getMarkerPositionFromBearing(
  userLat: number | undefined,
  userLon: number | undefined,
  targetLat: number | undefined,
  targetLon: number | undefined,
  distance: number,
  maxDistance: number,
  jitterAmount: number = 0
) {
  // Si no tenemos coordenadas, retornar posición default
  if (userLat == null || userLon == null || targetLat == null || targetLon == null) {
    return { x: center, y: center }
  }

  // Calcular bearing entre usuario y target
  const bearing = calculateBearing(userLat, userLon, targetLat!, targetLon!)
  
  // Aplicar jitter determinístico
  const angle = bearing + jitterAmount

  // Normalizar distancia a radio del radar
  const normalizedDistance = Math.min(distance / maxDistance, 1)
  const radius = normalizedDistance * (center * 0.7) // 70% del radio disponible

  // Convertir coordenadas polares a cartesianas
  // Ajustar para que Norte (0 radianes) apunte arriba (eje Y negativo)
  const x = center + radius * Math.sin(angle)
  const y = center - radius * Math.cos(angle)

  return { x, y }
}

function clampAwayFromCenter(position: { x: number; y: number }) {
  const dx = position.x - center
  const dy = position.y - center
  const distance = Math.sqrt(dx * dx + dy * dy)

  if (distance >= MIN_CENTER_DISTANCE) {
    return position
  }

  if (distance === 0) {
    return { x: center + MIN_CENTER_DISTANCE, y: center }
  }

  const factor = MIN_CENTER_DISTANCE / distance
  return {
    x: center + dx * factor,
    y: center + dy * factor,
  }
}

export default function RadarScreen() {
  const router = useRouter()
  const [focused, setFocused] = useState(false)
  useFocusEffect(useCallback(() => {
    setFocused(true)
    return () => setFocused(false)
  }, []))
  const motionEnabled = useRadarMotionEnabled(focused)
  const claimDetection = useRadarDetections()
  const { user, token, isVisible, visibilityUpdating, toggleVisibility, welcomePending, dismissWelcome } = useAuthStore()
  const { pending: emailPending, required: emailRequired, refresh: refreshEmail, resend, resendStatus } = useEmailVerification()
  const { setReplyingToSignal } = useChatStore()
  const {
    nearbyUsers,
    nearbyEvents,
    nearbySignals,
    setNearbyUsers,
    setNearbySignals,
    addNearbySignal,
    updateUserLocation,
    setNearbyEvents,
    pruneExpiredEvents,
  } = useRadarStore()
  const { connections, setConnections } =
    useConnectionStore()

  const { location: currentLocation, radius, radiusOptions, setRadius, radiusReady } = useSearchRadius(isVisible)
  const eventsRevision = useEventsStore((state) => state.revision)
  const [isSendSignalModalOpen, setIsSendSignalModalOpen] = useState(false)
  const {
    selected: selectedSignal, error: signalError, loading: signalLoading, retry: retrySignal,
    open: openSignal, close: closeSignal, closeFrom: closeSignalFrom,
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
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const requestId = useRef(0)
  const visibilityRevision = useRef(0)
  const pendingId = useRef<number | null>(null)
  const eventNow = useRadarEventClock()
  const [pendingsConnections, setPendingsConnections] = useState<IConnectionResponse[]>([])
  const [showWelcomeModal, setShowWelcomeModal] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [searchMessage, setSearchMessage] = useState("")
  const [newMarkersCount, setNewMarkersCount] = useState(0)
  const [newMarkerIds, setNewMarkerIds] = useState<Set<string>>(new Set())


  const searchMessages = [
    "Buscando nuevas señales",
    "Detectando señales en el Radar",
    "Escuchando nuevas señales",
    "Rastreando usuarios cercanos",
    "Explorando el área",
    "Señales en detección",
  ]

  const fetchNearbyData = useCallback(async () => {
    if (!token || !currentLocation || !isVisible || !radiusReady || radius <= 0 || pendingId.current === requestId.current) return

    const id = ++requestId.current
    pendingId.current = id
    const isCurrent = () => requestId.current === id && useAuthStore.getState().isVisible &&
      useAuthStore.getState().token === token &&
      isCurrentSearchLocation(currentLocation) &&
      useSearchRadiusStore.getState().radius === radius &&
      useEventsStore.getState().revision === eventsRevision
    pruneExpiredEvents(Date.now())
    setIsSearching(true)
    try {
      const { users, events, signals } = await radarService.getNearby(
        currentLocation.latitude,
        currentLocation.longitude,
        radius,
        token,
        eventsRevision,
        visibilityRevision.current,
      )

      if (!isCurrent()) return

      const previousUserIds = new Set(useRadarStore.getState().nearbyUsers.map((u) => u.userId))
      const newUsers = users.filter((u) => !previousUserIds.has(u.userId))
      const newIds = new Set(newUsers.map((u) => u.userId))

      setNewMarkerIds(newIds)
      setNewMarkersCount(newUsers.length)
      setNearbyUsers(users)
      setNearbySignals(signals)
      setNearbyEvents(events)

      setTimeout(() => {
        if (!isCurrent()) return
        setNewMarkerIds(new Set())
        setNewMarkersCount(0)
      }, 3000)

      const friends = await connectionService.getAcceptedConnections()
      if (!isCurrent()) return
      setConnections(friends)
      const pendings = await connectionService.getMyPendingConnections()
      if (isCurrent()) setPendingsConnections(pendings)
    } catch (error) {
      if (isCurrent()) {
        useSearchRadiusStore.getState().applyLimitError(error, token)
        console.error("Error fetching nearby data:", error)
      }
    } finally {
      if (pendingId.current === id) pendingId.current = null
      if (isCurrent()) setTimeout(() => {
        if (isCurrent()) setIsSearching(false)
      }, 2000)
    }
  }, [currentLocation, isVisible, radius, radiusReady, token, eventsRevision, pruneExpiredEvents,
    setNearbyUsers, setNearbyEvents, setNearbySignals, setConnections])

  const refreshVisibility = useCallback(() => {
    requestId.current++
    visibilityRevision.current++
    void fetchNearbyData()
  }, [fetchNearbyData])

  useRadarVisibility(focused && isVisible && !visibilityUpdating && radiusReady, currentLocation, radius, refreshVisibility, closeSignalFrom)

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

  useFocusEffect(useCallback(() => {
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
  }, [fetchNearbyData, isVisible]))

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
      console.error("[radar] Error sending signal:", error)
      if (token === useAuthStore.getState().token) {
        showFeedback("No se pudo enviar la señal", "error")
      }
    }
  }

  useSocketEvent<{ userId: string; latitude: number; longitude: number }>(
    "location-updated",
    (data) => {
      updateUserLocation(data.userId, data.latitude, data.longitude)
    },
    [updateUserLocation],
  )

  useEffect(() => {
    setShowWelcomeModal((emailPending || welcomePending) && !user?.displayName)
  }, [emailPending, welcomePending, token, user?.displayName])

  useFocusEffect(useCallback(() => {
    void refreshEmail()
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshEmail()
    })
    return () => subscription.remove()
  }, [refreshEmail]))

  const getRingPosition = (
    ringIndex: number,
    indexInRing: number,
    totalInRing: number,
    userId: string,
    userLat?: number,
    userLon?: number,
    targetLat?: number | null,
    targetLon?: number | null,
    distance?: number
  ) => {
    // Calcular jitter determinístico basado en userId
    const jitterAngle = (hashToUnit(userId, "a") - 0.5) * ANGLE_JITTER

    // Usar bearing geográfico si tenemos coordenadas válidas
    const hasBearingData = userLat != null && userLon != null && targetLat != null && targetLon != null
    
    if (hasBearingData && distance != null) {
      return getMarkerPositionFromBearing(userLat, userLon, targetLat, targetLon, distance, radius, jitterAngle)
    }

    // Fallback a posicionamiento relativo si no hay bearing
    const baseRadius = center * RING_STEPS[ringIndex]
    const offset = ringIndex * (Math.PI / 6)
    const angle = indexInRing * GOLDEN_ANGLE + offset + jitterAngle
    const markerRadius = baseRadius + (hashToUnit(userId, "r") - 0.5) * 2 * RADIAL_JITTER

    return {
      x: center + Math.cos(angle) * markerRadius,
      y: center + Math.sin(angle) * markerRadius,
    }
  }


  const handleRespond = (signal: IRadarSignal) => {
    setReplyingToSignal(signal)
    router.push(`/chats/${signal.senderId}?signalId=${signal.signalId}`)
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
      console.error("Error registering profile view:", error)
    }
  }

  const handleSelectUser = async (user: IRadarUser) => {
    setSelectedUser(user)
    try {
      await profileViewService.registerProfileView(user.userId)
    } catch (error) {
      console.error("Error registering profile view:", error)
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

  const handleConnect = async (receiverId: string) => {
    try {
      await connectionService.createConnection(receiverId!)
    } catch (error) {
      console.error("[v0] Error:", error)
    }
  }

  const isTheConnectionPending = (userId: string): boolean => {
    const isPending = pendingsConnections.some((c) => c.receiverId === userId)
    return isPending
  }

  const usersToRender = [...nearbyUsers]
    .filter((u) => typeof u.distance === "number")
    .sort((a, b) => a.distance - b.distance)
    .slice(0, MAX_USERS_ON_RADAR)

  const ringsCount = RING_STEPS.length
  const ringBuckets: IRadarUser[][] = Array.from({ length: ringsCount }, () => [])

  const usersSortedByDistance = usersToRender.slice().sort((a, b) => {
    if (a.distance !== b.distance) return a.distance - b.distance
    return (a.userId || "").localeCompare(b.userId || "")
  })

  usersSortedByDistance.forEach((u, rank) => {
    const t = usersSortedByDistance.length > 0 ? rank / usersSortedByDistance.length : 1
    const ringIndex = Math.min(ringsCount - 1, Math.floor(t * ringsCount))
    ringBuckets[ringIndex].push(u)
  })

  const eventMarkers = useMemo(
    () => isVisible ? projectRadarEvents(nearbyEvents, currentLocation, radius, RADAR_SIZE) : [],
    [isVisible, nearbyEvents, currentLocation, radius],
  )
  const selectedEvent = eventMarkers.find(({ event }) => event.eventId === selectedEventId)?.event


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
          <GhostButton onPress={toggleVisibility} isActive={!isVisible} />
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
              setSelectedEventId(null)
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

      {emailPending && (
        <TouchableOpacity accessibilityRole="button" onPress={() => setShowWelcomeModal(true)}>
          <Text style={styles.verificationLink}>Correo pendiente de verificación</Text>
        </TouchableOpacity>
      )}

      {isSearching && (
        <MotiView
          from={{ opacity: 0, translateY: -20 }}
          animate={{ opacity: 1, translateY: 0 }}
          exit={{ opacity: 0, translateY: -20 }}
          style={styles.searchingBadge}
        >
          <Text style={styles.searchingText}>{searchMessage}</Text>
        </MotiView>
      )}

      {!isVisible && <InvisibleBadge />}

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
          initial={user?.displayName?.[0]?.toUpperCase() || user?.firstName?.[0]?.toUpperCase() || "U"}
        />
      </View>

      {isVisible && (() => {
        // Calcular posiciones iniciales de todos los usuarios
        const initialPositions: Array<MarkerPosition & { user: IRadarUser }> = []
        
        ringBuckets.forEach((bucket, ringIndex) => {
          const count = bucket.length || 1
          
          bucket.forEach((nearbyUser, indexInRing) => {
            const position = getRingPosition(
              ringIndex,
              indexInRing,
              count,
              nearbyUser.userId,
              currentLocation?.latitude,
              currentLocation?.longitude,
              nearbyUser.lastLatitude,
              nearbyUser.lastLongitude,
              nearbyUser.distance,
            )
            
            initialPositions.push({
              userId: nearbyUser.userId,
              x: position.x,
              y: position.y,
              user: nearbyUser,
            })
          })
        })
        
        // Aplicar resolución de colisiones
        const adjustedPositions = resolveAllCollisions(initialPositions, 3, {
          markerDiameter: 48,
          maxDisplacement: 64,
        })
        const positionMap = new Map(adjustedPositions.map(p => [p.userId, { x: p.x, y: p.y }]))
        
        return initialPositions.map((item) => {
          const adjustedPos = positionMap.get(item.user.userId)
          const finalPosition = clampAwayFromCenter(adjustedPos || { x: item.x, y: item.y })
          const findSignal = bySender.get(item.user.userId)
          const isNew = newMarkerIds.has(item.user.userId)
          
          return (
            <Fragment key={item.user.userId}>
              {findSignal && motionEnabled && <SignalWaves {...finalPosition} size={48} />}
              {isNew && (
                <MotiView
                  from={motionEnabled ? { opacity: 0, scale: 0.5 } : undefined}
                  animate={{ opacity: 1, scale: 1 }}
                  style={[
                    styles.newBadge,
                    {
                      left: finalPosition.x - 30,
                      top: finalPosition.y - 60,
                    },
                  ]}
                >
                  <Text style={styles.newBadgeText}>Nuevo!</Text>
                </MotiView>
              )}

              <UserMarkerNative
                user={item.user}
                position={finalPosition}
                hasSignal={!!findSignal}
                onPress={() => handleSelectUser(item.user)}
                motionEnabled={motionEnabled}
                claimDetection={claimDetection}
                selected={selectedUser?.userId === item.user.userId}
                onSelectSignal={() => openRadarSignal(findSignal)}
                signalLabel={signalCopy.open}
              />
            </Fragment>
          )
        })
      })()}
        {eventMarkers.map(({ event, position }) => (
          <EventMarkerNative
            key={event.eventId}
            event={event}
            position={position}
            onPress={() => setSelectedEventId(event.eventId)}
            motionEnabled={motionEnabled}
            claimDetection={claimDetection}
            selected={selectedEventId === event.eventId}
          />
        ))}
      </View>


      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Enviar señal" style={styles.sendSignalButton} onPress={() => setIsSendSignalModalOpen(true)}>
          <LinearGradient colors={["#00FFB3", "#1DE3F2"]} style={styles.sendSignalGradient}>
            <Radio color="#000000" size={28} />
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity style={styles.refreshButton} onPress={fetchNearbyData} disabled={isSearching}>
          {newMarkersCount > 0 && (
            <View style={styles.refreshBadge}>
              <Text style={styles.refreshBadgeText}>{newMarkersCount}</Text>
            </View>
          )}
          {motionEnabled && isSearching ? (
            <MotiView
              from={{ rotate: "0deg" }}
              animate={{ rotate: "360deg" }}
              transition={{ type: "timing", duration: 1000, loop: true }}
            >
              <RefreshCcw color="#00FFB3" size={20} />
            </MotiView>
          ) : <RefreshCcw color="#00FFB3" size={20} />}
        </TouchableOpacity>
      </View>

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

      <RadarInvite active={focused && isVisible && !visibilityUpdating && radiusReady && !showWelcomeModal} eventsRevision={eventsRevision} />

      <DialogPresence>
        {selectedSignal && (
          <SignalDetailModalNative
            signal={selectedSignal}
            isAuthor={selectedSignal.senderId === user?.userId}
            viewFeedback={signalViewFeedback(selectedSignal.viewCount, signalLoading, unavailable ? "unavailable" : signalError, retrySignal, signalCopy)}
            onClose={closeSignal}
            onRespond={() => handleRespond(selectedSignal)}
            onViewProfile={() => handleViewProfile(selectedSignal.senderId)}
            isUserConnected={isUserConnected(selectedSignal.senderId)}
            sendConnection={() => handleConnect(selectedSignal.senderId)}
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
            sendConnection={() => handleConnect(selectedUser.userId)}
            isConnectionPending={() => isTheConnectionPending(selectedUser.userId)}
          />
        )}
      </DialogPresence>

      <DialogPresence>
        {selectedEvent && (
          <EventDetailModal
            event={selectedEvent}
            onEdit={(eventId) => {
              setSelectedEventId(null)
              router.push({ pathname: "/events/create", params: { eventId, fromDetail: "1" } })
            }}
            loadDetails
            onClose={() => setSelectedEventId(null)}
            inProgress={isRadarEventInProgress(selectedEvent, eventNow)}
          />
        )}
      </DialogPresence>

      <DialogPresence>
        {(emailPending || welcomePending) && showWelcomeModal && (
          <WelcomeModalNative
            isOpen={showWelcomeModal}
            emailPending={emailPending}
            onClose={() => {
              setShowWelcomeModal(false)
              dismissWelcome()
            }}
            userDisplayName={user?.displayName}
            emailVerificationRequired={emailRequired}
            onResend={() => void resend()}
            isResending={resendStatus === "sending"}
            resendMessage={resendStatus === "success" ? "Enviamos un nuevo enlace de verificación a tu correo."
              : resendStatus === "error" ? "No pudimos reenviar el correo. Vuelve a intentarlo en unos minutos." : undefined}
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
    position: "absolute",
    bottom: 32,
    right: 32,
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
