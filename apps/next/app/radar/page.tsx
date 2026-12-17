"use client"

import { SignalCard } from "@radar/ui/signals/signal-card"
import { SignalWaves } from "@radar/ui/signals/signal-pulse"
import { useActiveSignals } from "@radar/features/radar/use-active-signals"
import { useRadarVisibility } from "@radar/features/radar/use-radar-visibility"
import { useSignalOpening } from "@radar/features/radar/use-signal-opening"
import { signalViewFeedback } from "@radar/ui/signals/signal-view-feedback"
import { RadarInvite } from "@radar/ui/radar/radar-invite"
import { showFeedback } from "@radar/features/notifications/use-feedback-store"
import { useEmailVerification } from "@radar/features/auth/use-email-verification"
import { DialogPresence } from "@radar/ui/feedback/dialog"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useRelativeTime } from "../../i18n/use-relative-time"
import { useLocale, useTranslations } from "next-intl"
import {
  useUIStore,
  useRadarStore,
  useSearchRadius,
  useSearchRadiusStore,
  useEventsStore,
  useAuthStore,
  useSocketEvent,
  useConnectionStore,
  useChatStore,
} from "@radar/features"
import {
  connectionService,
  profileViewService,
  radarService,
  signalService,
} from "@radar/api"
import type {
  IRadarUser,
  IRadarSignal,
  IConnectionResponse,
} from "@radar/types"
import {
  BottomNav,
  cn,
  GhostButton,
  InvisibleBadge,
  WelcomeModal,
} from "@radar/ui"
import { SendSignalModal } from "../../../../packages/ui/modals/send-signal-modal"
import { SignalDetailModal } from "../../../../packages/ui/signals/signal-detail-modal"
import { UserProfileModal } from "../../../../packages/ui/profile/user-profile-modal"
import { EventDetailModal } from "../../../../packages/ui/events/event-detail-modal"
import { UserMarker } from "../../../../packages/ui/radar/user-marker"
import { EventMarker } from "../../../../packages/ui/radar/event-marker"
import { projectRadarEvents } from "../../../../packages/features/radar/event-projection"
import { useRadarEventClock } from "../../../../packages/features/radar/use-radar-event-clock"
import { isCurrentSearchLocation } from "../../../../packages/features/radar/use-search-location"
import { isRadarEventInProgress } from "../../../../packages/features/events/radar-event-status"
import { CentralUserMarker } from "../../../../packages/ui/radar/central-user-marker"
import { RadarAmbient } from "@radar/ui/radar/radar-ambient"
import { RadarEffects, useRadarMotionEnabled } from "../../../../packages/ui/radar/radar-effects"
import { useRadarDetections } from "../../../../packages/ui/radar/radar-motion"
import { AnimatePresence, motion } from "framer-motion"
import { Radio, MapPin, RefreshCcw } from "lucide-react"
import { RadarCompass } from "../../../../packages/ui/radar/radar-compass"
import { calculateBearing } from "../../../../lib/utils/calculate-bearing"
import { resolveAllCollisions, type MarkerPosition } from "../../../../lib/utils/collision-detection"

/* =========================
   RADAR CONSTANTS
========================= */

const CENTER = 50
const USER_RADII = [12.5, 20, 27.5, 35]
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const RADIAL_JITTER = 1.2
const ANGLE_JITTER = Math.PI / 36

function hashToUnit(value: string, salt = ""): number {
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
  targetLat: number | null,
  targetLon: number | null,
  distance: number,
  maxDistance: number,
  jitterAmount: number = 0
) {
  // Si no tenemos coordenadas, retornar posición default
  if (!userLat || !userLon || targetLat === null || targetLon === null) {
    return { x: CENTER, y: CENTER }
  }

  // Calcular bearing entre usuario y target
  const bearing = calculateBearing(userLat, userLon, targetLat, targetLon)
  
  // Aplicar jitter determinístico
  const angle = bearing + jitterAmount

  // Normalizar distancia a radio del radar
  const normalizedDistance = Math.min(distance / maxDistance, 1)
  const radius = normalizedDistance * 45 // 45% of container

  // Convertir coordenadas polares a cartesianas
  // Ajustar para que Norte (0 radianes) apunte arriba (eje Y negativo)
  const x = CENTER + radius * Math.sin(angle)
  const y = CENTER - radius * Math.cos(angle)

  return { x, y }
}

export default function RadarPage() {
  const t = useTranslations("dashboard.radar")
  const nav = useTranslations("dashboard.bottomNav")
  const formatRelativeTime = useRelativeTime()
  const profileT = useTranslations("profilePage.userProfile")
  const router = useRouter()
  const locale = useLocale()
  const { user, token, isVisible, visibilityUpdating, toggleVisibility, welcomePending, dismissWelcome } = useAuthStore()
  const { pending: emailPending, required: emailRequired, refresh: refreshEmail, resend, resendStatus } = useEmailVerification()
  const {
    nearbyUsers,
    nearbyEvents,
    nearbySignals,
    setNearbyUsers,
    setNearbyEvents,
    pruneExpiredEvents,
    setNearbySignals,
    addNearbySignal,
    updateUserLocation,
  } = useRadarStore()

  const { connections, setConnections } =
    useConnectionStore()

  const { location: currentLocation, radius, radiusOptions, setRadius, radiusReady } = useSearchRadius(isVisible)
  const eventsRevision = useEventsStore((state) => state.revision)
  const [selectedUser, setSelectedUser] = useState<IRadarUser | null>(null)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const radarRef = useRef<HTMLDivElement>(null)
  const motionEnabled = useRadarMotionEnabled(radarRef)
  const claimDetection = useRadarDetections()
  const [radarSize, setRadarSize] = useState(0)
  const requestId = useRef(0)
  const visibilityRevision = useRef(0)
  const pendingId = useRef<number | null>(null)
  const eventNow = useRadarEventClock()
  const {
    selected: selectedSignal, error: signalError, loading: signalLoading, retry: retrySignal,
    open: openSignal, close: closeSignal, closeFrom: closeSignalFrom,
  } = useSignalOpening()
  const { bySender, unavailable } = useActiveSignals(nearbySignals, selectedSignal)
  const profileSignal = selectedUser && bySender.get(selectedUser.userId)
  const ownSignal = isVisible && user?.userId ? bySender.get(user.userId) : undefined
  const openRadarSignal = (signal: IRadarSignal | undefined) =>
    openSignal(signal, currentLocation ? { ...currentLocation, radius } : undefined)
  const ownSignalControl = ownSignal && {
    label: t("signalViews.open"),
    onPress: () => openRadarSignal(ownSignal),
  }
  const [pendingsConnections, setPendingsConnections] = useState<IConnectionResponse[]>([])
  const [isSendSignalModalOpen, setIsSendSignalModalOpen] = useState(false)
  const [showWelcomeModal, setShowWelcomeModal] = useState(false)
  const { setReplyingToSignal } = useChatStore()
  const [isSearching, setIsSearching] = useState(false)
  const [searchMessage, setSearchMessage] = useState("")
  const [newMarkersCount, setNewMarkersCount] = useState(0)
  const [newMarkerIds, setNewMarkerIds] = useState<Set<string>>(new Set())
  
  const searchMessages = useMemo(() => [
    t("searchMessages.one"),
    t("searchMessages.two"),
    t("searchMessages.three"),
    t("searchMessages.four"),
    t("searchMessages.five"),
    t("searchMessages.six"),
  ], [t])
  /* =========================
     FETCH
  ========================= */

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
    let msgIndex = 0

    const msgTimer = setInterval(() => {
      if (!isCurrent()) {
        clearInterval(msgTimer)
        return
      }
      setSearchMessage(searchMessages[msgIndex % searchMessages.length])
      msgIndex++
    }, 1500)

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

      const prevIds = new Set(useRadarStore.getState().nearbyUsers.map((u) => u.userId))
      setNewMarkerIds(
        new Set(users.filter((u) => !prevIds.has(u.userId)).map((u) => u.userId)),
      )

      setNearbyUsers(users)
      setNearbyEvents(events)
      setNearbySignals(signals)

      setTimeout(() => {
        if (isCurrent()) setNewMarkerIds(new Set())
      }, 3000)

      const connections = await connectionService.getAcceptedConnections()
      if (!isCurrent()) return
      setConnections(connections)
      const pending = await connectionService.getMyPendingConnections()
      if (isCurrent()) setPendingsConnections(pending)
    } catch (error) {
      if (isCurrent()) {
        useSearchRadiusStore.getState().applyLimitError(error, token)
        console.error("Error fetching nearby data:", error)
      }
    } finally {
      if (pendingId.current === id) pendingId.current = null
      clearInterval(msgTimer)
      if (isCurrent()) setTimeout(() => {
        if (isCurrent()) setIsSearching(false)
      }, 800)
    }
  }, [currentLocation, isVisible, radius, radiusReady, token, eventsRevision, searchMessages, pruneExpiredEvents,
    setNearbyUsers, setNearbyEvents, setNearbySignals, setConnections])

  const refreshVisibility = useCallback(() => {
    requestId.current++
    visibilityRevision.current++
    void fetchNearbyData()
  }, [fetchNearbyData])

  useRadarVisibility(isVisible && !visibilityUpdating && radiusReady, currentLocation, radius, refreshVisibility, closeSignalFrom)

  useEffect(() => {
    closeSignal()
  }, [closeSignal, isVisible, token])


  useEffect(() => {
    if (!isVisible) {
      setNearbyUsers([])
      setNearbyEvents([])
      setNearbySignals([])
      setIsSearching(false)
      return
    }

    let refreshFrame: number
    function refreshWhenVisible() {
      if (document.visibilityState !== "visible") return
      cancelAnimationFrame(refreshFrame)
      refreshFrame = requestAnimationFrame(() => void fetchNearbyData())
    }
    function refreshOnPageRestore(event: PageTransitionEvent) {
      if (event.persisted) refreshWhenVisible()
    }

    void fetchNearbyData()
    document.addEventListener("visibilitychange", refreshWhenVisible)
    window.addEventListener("focus", refreshWhenVisible)
    window.addEventListener("pageshow", refreshOnPageRestore)
    return () => {
      requestId.current++
      cancelAnimationFrame(refreshFrame)
      document.removeEventListener("visibilitychange", refreshWhenVisible)
      window.removeEventListener("focus", refreshWhenVisible)
      window.removeEventListener("pageshow", refreshOnPageRestore)
    }
  }, [fetchNearbyData, isVisible, setNearbyUsers, setNearbyEvents, setNearbySignals])

  useEffect(() => {
    const radar = radarRef.current
    if (!radar) return

    const observer = new ResizeObserver(([entry]) => setRadarSize(entry.contentRect.width))
    observer.observe(radar)
    return () => observer.disconnect()
  }, [])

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
      showFeedback(t("sendSignal.sent"), "success")
    } catch (error) {
      console.error("[radar] Error sending signal:", error)
      if (token === useAuthStore.getState().token) {
        showFeedback(t("sendSignal.error"), "error")
      }
    }
  }

  const isUserConnected = (userId: string): boolean => {
    const isConnected = connections.some((c) => c.receiverId === userId || c.senderId === userId)
    return isConnected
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

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void refreshEmail()
    }
    refresh()
    document.addEventListener("visibilitychange", refresh)
    window.addEventListener("focus", refresh)
    window.addEventListener("pageshow", refresh)
    return () => {
      document.removeEventListener("visibilitychange", refresh)
      window.removeEventListener("focus", refresh)
      window.removeEventListener("pageshow", refresh)
    }
  }, [refreshEmail])

  const handleUserClick = async (nearbyUser: IRadarUser) => {
    setSelectedUser(nearbyUser)

    try {
      await profileViewService.registerProfileView(nearbyUser.userId)
    } catch (error) {
      console.error("Error registering profile view:", error)
    }
  }

  const handleSignalClick = async (senderId: string) => {
    const findUser = nearbyUsers.find((u) => u.userId === senderId)
    setSelectedUser(findUser)

    try {
      await profileViewService.registerProfileView(senderId)
    } catch (error) {
      console.error("Error registering profile view:", error)
    }
  }

  const handleRespond = (signal: IRadarSignal) => {
    setReplyingToSignal(signal)
    router.push(`/chats/${signal.senderId}?signalId=${signal.signalId}`)
    closeSignal()
  }

  const handleViewProfile = (userId: string) => {
    closeSignal()
    router.push(`/profile/${userId}`)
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
  const formatProfileDistance = (distance?: number) => {
    if (distance == null) return profileT("near")
    const displayDistance = distance < 50 ? 50 : distance
    if (displayDistance < 1000) return profileT("distanceMeters", { count: Math.round(displayDistance) })
    return profileT("distanceKm", { count: (displayDistance / 1000).toFixed(1) })
  }

  const usersToRender = [...nearbyUsers]
    .filter((u) => typeof u.distance === "number")
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 15)

  const ringsCount = USER_RADII.length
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

  const { isModalOpen } = useUIStore()
  const eventMarkers = useMemo(
    () => isVisible ? projectRadarEvents(nearbyEvents, currentLocation, radius, radarSize) : [],
    [isVisible, nearbyEvents, currentLocation, radius, radarSize],
  )
  const selectedEvent = eventMarkers.find(({ event }) => event.eventId === selectedEventId)?.event

  return (
    <div className="relative w-full h-screen bg-black  flex flex-col">

      {/* HEADER */}
      <header className="z-20 bg-[#1A1A1A]/60 backdrop-blur p-6 border-b border-[#00FFB3]/20">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="w-4 h-4 text-[#00FFB3]" />
            <span className="text-[#00FFB3]">{radius / 1000} km</span>
          </div>
          <h1 className="text-white font-bold">{t("title")}</h1>
          <GhostButton onClick={toggleVisibility} isActive={!isVisible} />
        </div>

        <div className="flex gap-2">
          {radiusOptions.map((r) => (
            <button
              key={r}
              aria-pressed={radius === r}
              onClick={() => {
                if (radius === r) return
                requestId.current++
                setSelectedEventId(null)
                setRadius(r)
              }}
              className={`flex-1 py-2 rounded-full text-sm ${
                radius === r
                  ? "bg-gradient-to-r from-[#00FFB3] to-[#1DE3F2] text-black"
                  : "border border-[#00FFB3]/20 text-[#C5C5C5]"
              }`}
            >
              {r / 1000} km
            </button>
          ))}
        </div>
        {emailPending && (
          <button type="button" onClick={() => setShowWelcomeModal(true)}
            className="mt-3 text-sm text-[#00FFB3] underline">
            {t("welcome.pending")}
          </button>
        )}
      </header>

      <AnimatePresence>
        {isSearching && (
          <motion.div
            className="absolute top-28 left-1/2 -translate-x-1/2 px-6 py-2 rounded-full border border-[#00FFB3] bg-[#00FFB3]/20 z-50"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <span className="text-[#00FFB3] text-sm font-semibold">
              {searchMessage}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {!isVisible && <InvisibleBadge label={t("invisibleBadge")} />}
       

      {/* RADAR */}
      <div className={cn("flex-1 flex items-center justify-center relative", selectedUser && "pointer-events-none")}>
        <motion.div
          ref={radarRef}
          className="relative w-full max-w-[420px] aspect-square"
          style={{ pointerEvents: isModalOpen ? 'none' : 'auto', filter: isModalOpen ? 'blur(2px)' : 'none' }}
        >
          <RadarAmbient animated={motionEnabled === true} />
          <RadarCompass />

          {motionEnabled && <RadarEffects />}

          {/* RINGS */}
          {[35, 60, 85].map((s, i) => (
            <div
              key={i}
              className="absolute rounded-full border border-[#00FFB3]/20"
              style={{
                width: `${s}%`,
                height: `${s}%`,
                left: `${(100 - s) / 2}%`,
                top: `${(100 - s) / 2}%`,
              }}
            />
          ))}

          {/* CENTER */}
          {ownSignal && motionEnabled && <SignalWaves x={50} y={50} size={64} />}
          <CentralUserMarker
            signal={ownSignalControl}
            initial={user?.displayName?.[0]?.toUpperCase() || "U"}
            label={t("selfLabel")}
            motionEnabled={motionEnabled}
          />

          {/* USERS */}
            {isVisible && (() => {
              // Calcular posiciones iniciales de todos los usuarios
              const initialPositions: Array<MarkerPosition & { user: IRadarUser }> = []
              
              ringBuckets.forEach((bucket, ringIndex) => {
                const offset = ringIndex * (Math.PI / 6)
                
                bucket.forEach((nearbyUser, idxInRing) => {
                  const jitterAngle = (hashToUnit(nearbyUser.userId, "a") - 0.5) * ANGLE_JITTER
                  const hasBearingData = currentLocation && 
                    nearbyUser.lastLatitude !== null && 
                    nearbyUser.lastLongitude !== null
                  
                  const position = hasBearingData
                    ? getMarkerPositionFromBearing(
                        currentLocation?.latitude,
                        currentLocation?.longitude,
                        nearbyUser.lastLatitude,
                        nearbyUser.lastLongitude,
                        nearbyUser.distance,
                        radius,
                        jitterAngle
                      )
                    : (() => {
                        const angle = idxInRing * GOLDEN_ANGLE + offset + jitterAngle
                        const radii = USER_RADII[ringIndex]
                        const markerRadius = radii + (hashToUnit(nearbyUser.userId, "r") - 0.5) * 2 * RADIAL_JITTER
                        return {
                          x: CENTER + markerRadius * Math.cos(angle),
                          y: CENTER + markerRadius * Math.sin(angle),
                        }
                      })()
                  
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
                markerDiameter: 12,
                maxDisplacement: 10,
              })
              const positionMap = new Map(adjustedPositions.map(p => [p.userId, { x: p.x, y: p.y }]))
              
              return initialPositions.map((item) => {
                const adjustedPos = positionMap.get(item.userId)
                const finalPosition = adjustedPos || { x: item.x, y: item.y }
                const findSignal = bySender.get(item.user.userId)
                const isNew = newMarkerIds.has(item.user.userId)
                
                return (
                  <div key={item.user.userId}>
                    {findSignal && motionEnabled && <SignalWaves {...finalPosition} size={48} />}
                    {isNew && (
                      <motion.div
                        initial={motionEnabled ? { opacity: 0, scale: 0.5 } : false}
                        animate={{ opacity: 1, scale: 1 }}
                        className="pointer-events-none absolute bg-[#00FFB3] px-3 py-1 rounded-full z-30"
                        style={{
                          left: `${finalPosition.x}%`,
                          top: `${finalPosition.y - 8}%`,
                          transform: "translate(-50%, -100%)",
                        }}
                      >
                        <p className="text-black text-[10px] font-bold">{t("newBadge")}</p>
                      </motion.div>
                    )}
                    <UserMarker
                      user={item.user}
                      position={finalPosition}
                      hasSignal={!!findSignal}
                      onClick={() => handleUserClick(item.user)}
                      motionEnabled={motionEnabled}
                      claimDetection={claimDetection}
                      selected={selectedUser?.userId === item.user.userId}
                      onSelectSignal={() => openRadarSignal(findSignal)}
                      signalLabel={t("signalViews.open")}
                    />
                  </div>
                )
              })
            })()}

          {eventMarkers.map(({ event, position }) => (
            <EventMarker
              key={event.eventId}
              event={event}
              position={{ x: position.x / radarSize * 100, y: position.y / radarSize * 100 }}
              onClick={() => setSelectedEventId(event.eventId)}
              motionEnabled={motionEnabled}
              claimDetection={claimDetection}
              selected={selectedEventId === event.eventId}
            />
          ))}
        </motion.div>

        {/* ACTION BUTTONS */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30" style={{ pointerEvents: isModalOpen ? 'none' : 'auto', opacity: isModalOpen ? 0 : 1 }}>
          <motion.button
            aria-label={t("sendSignal.title")}
            onClick={() => setIsSendSignalModalOpen(true)}
            className="relative w-16 h-16 rounded-full flex items-center justify-center bg-gradient-to-br from-[#00FFB3] to-[#1DE3F2]"
          >
            <Radio className="text-black" />
          </motion.button>
        </div>

        <motion.button
          onClick={fetchNearbyData}
          className="absolute bottom-8 right-8 w-14 h-14 rounded-full border-2 border-[#00FFB3] flex items-center justify-center z-30"
          animate={{ rotate: motionEnabled && isSearching ? 360 : 0 }}
          transition={{ duration: motionEnabled ? 1 : 0, ease: "linear" }}
        >
          {newMarkerIds.size > 0 && (
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-[#FF4FD8] rounded-full flex items-center justify-center z-10">
              <span className="text-white text-[10px] font-bold">{newMarkerIds.size}</span>
            </div>
          )}
          <RefreshCcw className="text-[#00FFB3]" />
        </motion.button>
      </div>


      <BottomNav
        activeTab="radar"
        onTabChange={(tab) => router.push(`/${locale}/${tab}`)}
        labels={{
          radar: nav("radar"),
          chats: nav("chats"),
          events: nav("events"),
          profile: nav("profile"),
        }}
      />


      {/* MODALS */}
      <DialogPresence>
        {isSendSignalModalOpen && (
          <SendSignalModal
            onClose={() => setIsSendSignalModalOpen(false)}
            onSend={handleSendSignal}
            labels={{
              title: t("sendSignal.title"),
              placeholder: t("sendSignal.placeholder"),
              send: t("sendSignal.send"),
              quickReplies: [t("sendSignal.quickOne"), t("sendSignal.quickTwo"), t("sendSignal.quickThree")],
            }}
          />
        )}
      </DialogPresence>

      <RadarInvite active={isVisible && !visibilityUpdating && radiusReady && !showWelcomeModal} eventsRevision={eventsRevision} locale={locale} labels={{
        title: t("invite.title"), body: t("invite.body"), invite: t("invite.invite"), cancel: t("invite.cancel"),
        error: t("invite.error"), shareTitle: t("invite.shareTitle"), shareMessage: t("invite.shareMessage"), copied: t("invite.copied"),
      }} />

      <DialogPresence>
        {selectedSignal && (
          <SignalDetailModal
            signal={selectedSignal}
            age={formatRelativeTime(selectedSignal.createdAt)}
            isAuthor={selectedSignal.senderId === user?.userId}
            viewFeedback={signalViewFeedback(selectedSignal.viewCount, signalLoading, unavailable ? "unavailable" : signalError, retrySignal, {
              count: (count) => t("signalViews.count", { count }),
              loading: t("signalViews.loading"),
              unavailable: t("signalViews.unavailable"),
              error: t("signalViews.error"),
              retry: t("signalViews.retry"),
            })}
            onClose={closeSignal}
            onRespond={() => handleRespond(selectedSignal)}
            onViewProfile={() => handleSignalClick(selectedSignal.senderId)}
            isUserConnected={isUserConnected(selectedSignal.senderId)}
            sendConnection={() => handleConnect(selectedSignal.senderId)}
            isConnectionPending={() => isTheConnectionPending(selectedSignal.senderId)}
            labels={{
              respondSignal: t("respondSignal"),
              pending: t("pending"),
              sendRequest: t("sendRequest"),
              viewProfile: t("viewProfile"),
              close: t("close"),
            }}
          />
        )}
      </DialogPresence>

      <DialogPresence>
        {selectedUser && (
          <UserProfileModal
            user={selectedUser}
            signalCard={profileSignal && (
              <SignalCard signal={profileSignal} age={formatRelativeTime(profileSignal.createdAt)} />
            )}
            onClose={() => setSelectedUser(null)}
            onMessage={() => router.push(`/chats/${selectedUser.userId}`)}
            sendConnection={() => handleConnect(selectedUser.userId)}
            isConnectionPending={() => isTheConnectionPending(selectedUser.userId)}
            labels={{
              near: profileT("near"),
              distanceMeters: (count) => profileT("distanceMeters", { count }),
              distanceKm: (count) => profileT("distanceKm", { count }),
              distanceLabel: (distance) => formatProfileDistance(distance),
              interests: profileT("interests"),
              about: profileT("about"),
              message: profileT("message"),
              removeFriend: profileT("removeFriend"),
              removeFriendError: profileT("removeFriendError"),
              pending: t("pending"),
              sendRequest: t("sendRequest"),
            }}
          />
        )}
      </DialogPresence>

      <DialogPresence>
        {selectedEvent && (
          <EventDetailModal
            event={selectedEvent}
            onEdit={(eventId) => router.push(`/${locale}/events/create?eventId=${encodeURIComponent(eventId)}&fromDetail=1`)}
            editLabel={locale === "en" ? "Edit" : "Editar"}
            loadDetails
            onClose={() => setSelectedEventId(null)}
            inProgress={isRadarEventInProgress(selectedEvent, eventNow)}
            labels={{
              location: t("eventDetail.location"),
              date: t("eventDetail.date"),
              endDate: t("eventDetail.endDate"),
              category: t("eventDetail.category"),
              distance: t("eventDetail.distance"),
              missing: t("eventDetail.missing"),
              inProgress: t("eventDetail.inProgress"),
              close: t("close"),
              dateLocale: t("eventDetail.dateLocale"),
              readMore: t("eventDetail.readMore"),
              readLess: t("eventDetail.readLess"),
            }}
          />
        )}
      </DialogPresence>

      <DialogPresence>
        {(emailPending || welcomePending) && showWelcomeModal && (
          <WelcomeModal
            isOpen={showWelcomeModal}
            emailPending={emailPending}
            onClose={() => {
              setShowWelcomeModal(false)
              dismissWelcome()
            }}
            userDisplayName={user?.displayName}
            onResend={() => void resend()}
            isResending={resendStatus === "sending"}
            resendMessage={resendStatus === "success" ? t("welcome.resendSuccess")
              : resendStatus === "error" ? t("welcome.resendError") : undefined}
            labels={{
              title: t("welcome.title"),
              emailTitle: t("welcome.emailTitle"),
              emailDescription: t(emailRequired ? "welcome.emailRequired" : "welcome.emailOptional"),
              resendEmail: t("welcome.resendEmail"),
              nicknameTitle: t("welcome.nicknameTitle"),
              nicknameDescription: t("welcome.nicknameDescription"),
              confirmButton: t("welcome.confirmButton"),
            }}
          />
        )}
      </DialogPresence>
    </div>
  )
}

