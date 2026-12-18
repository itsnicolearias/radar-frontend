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
  useConnectionStore,
} from "@radar/features"
import { connectionService, profileViewService, radarService, signalService } from "@radar/api"
import type { IRadarUser, IRadarSignal } from "@radar/types"
import { BottomNav, cn, GhostButton, InvisibleBadge } from "@radar/ui"
import { SendSignalModal } from "../../../../packages/ui/modals/send-signal-modal"
import { SignalDetailModal } from "../../../../packages/ui/signals/signal-detail-modal"
import { UserProfileModal } from "../../../../packages/ui/profile/user-profile-modal"
import { UserMarker } from "../../../../packages/ui/radar/user-marker"
import { EventMarker } from "../../../../packages/ui/radar/event-marker"
import { useRadarEventClock } from "../../../../packages/features/radar/use-radar-event-clock"
import { isCurrentSearchLocation } from "../../../../packages/features/radar/use-search-location"
import { CentralUserMarker } from "../../../../packages/ui/radar/central-user-marker"
import { RadarAmbient } from "@radar/ui/radar/radar-ambient"
import { RadarEffects, useRadarMotionEnabled } from "../../../../packages/ui/radar/radar-effects"
import { useRadarDetections } from "../../../../packages/ui/radar/radar-motion"
import { AnimatePresence, motion } from "framer-motion"
import { Radio, MapPin, RefreshCcw } from "lucide-react"
import { RadarCompass } from "../../../../packages/ui/radar/radar-compass"
import { useScan } from "@radar/features/radar/use-scan"
import { peopleWithSenders, type Marker } from "@radar/features/radar/scan"
import { LocationPrompt } from "@radar/ui/profile/account"
import { Action, Stack, Copy } from "@radar/ui/events/controls"
export default function RadarPage() {
  const t = useTranslations("dashboard.radar")
  const nav = useTranslations("dashboard.bottomNav")
  const formatRelativeTime = useRelativeTime()
  const profileT = useTranslations("profilePage.userProfile")
  const router = useRouter()
  const locale = useLocale()
  const { user, token, isVisible, visibilityUpdating, toggleVisibility } = useAuthStore()
  const { refresh: refreshEmail } = useEmailVerification()
  const {
    nearbyUsers,
    nearbyEvents,
    nearbySignals,
    setNearbyUsers,
    setNearbyEvents,
    pruneExpiredEvents,
    setNearbySignals,
    addNearbySignal,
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
  const [selectedUser, setSelectedUser] = useState<IRadarUser | null>(null)
  const radarRef = useRef<HTMLDivElement>(null)
  const motionEnabled = useRadarMotionEnabled(radarRef)
  const claimDetection = useRadarDetections()
  const [radarSize, setRadarSize] = useState(0)
  const requestId = useRef(0)
  const visibilityRevision = useRef(0)
  const pendingId = useRef<number | null>(null)
  const [partial, setPartial] = useState(false)
  const [failed, setFailed] = useState(false)
  const eventNow = useRadarEventClock()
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
  const profileSignal = selectedUser && bySender.get(selectedUser.userId)
  const ownSignal = isVisible && user?.userId ? bySender.get(user.userId) : undefined
  const openRadarSignal = (signal: IRadarSignal | undefined) =>
    openSignal(signal, currentLocation ? { ...currentLocation, radius } : undefined)
  const ownSignalControl = ownSignal && {
    label: t("signalViews.open"),
    onPress: () => openRadarSignal(ownSignal),
  }
  const { myPendingRequests: pendingsConnections, setMyPendingRequests: setPendingsConnections } =
    useConnectionStore()
  const [isSendSignalModalOpen, setIsSendSignalModalOpen] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [searchMessage, setSearchMessage] = useState("")

  const searchMessages = useMemo(
    () => [
      t("searchMessages.one"),
      t("searchMessages.two"),
      t("searchMessages.three"),
      t("searchMessages.four"),
      t("searchMessages.five"),
      t("searchMessages.six"),
    ],
    [t],
  )
  /* =========================
     FETCH
  ========================= */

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
      setNearbyEvents(events)
      setNearbySignals(signals)

      const connections = await connectionService.getAcceptedConnections()
      if (!isCurrent()) return
      setConnections(connections)
      const pending = await connectionService.getMyPendingConnections()
      if (isCurrent()) setPendingsConnections(pending)
    } catch (error) {
      if (isCurrent()) {
        useSearchRadiusStore.getState().applyLimitError(error, token)
        setFailed(true)
      }
    } finally {
      if (pendingId.current === id) pendingId.current = null
      clearInterval(msgTimer)
      if (isCurrent())
        setTimeout(() => {
          if (isCurrent()) setIsSearching(false)
        }, 800)
    }
  }, [
    currentLocation,
    isVisible,
    radius,
    radiusReady,
    token,
    eventsRevision,
    searchMessages,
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
    isVisible && !visibilityUpdating && radiusReady,
    currentLocation,
    radius,
    refreshVisibility,
    closeSignalFrom,
  )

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
      console.error("[radar] Error sending signal:")
      if (token === useAuthStore.getState().token) {
        showFeedback(t("sendSignal.error"), "error")
      }
    }
  }

  const isUserConnected = (userId: string): boolean => {
    const isConnected = connections.some((c) => c.receiverId === userId || c.senderId === userId)
    return isConnected
  }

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
      console.error("Error registering profile view:")
    }
  }

  const handleRespond = (signal: IRadarSignal) => {
    router.push(`/chats/${signal.senderId}`)
    closeSignal()
  }

  const handleViewProfile = (userId: string) => {
    closeSignal()
    router.push(`/profile/${userId}`)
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

  const { isModalOpen } = useUIStore()
  const en = locale === "en"
  const scan = useScan(
    nearbyUsers,
    bySender,
    nearbyEvents,
    currentLocation,
    radius,
    user?.userId,
    radarSize,
    eventNow,
    refreshVisibility,
    en,
  )
  const openMarker = (m: Marker) => {
    scan.expand("")
    if (m.event) router.push("/" + locale + "/events/" + encodeURIComponent(m.event.eventId))
    else if (m.signal && (!m.user || scan.filter === "signals")) openRadarSignal(m.signal)
    else if (m.user) void handleUserClick(m.user)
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
    <div className="relative w-full h-dvh overflow-hidden bg-black flex flex-col">
      {/* HEADER */}
      <header className="z-20 bg-[#1A1A1A]/60 backdrop-blur px-4 py-2 border-b border-[#00FFB3]/20">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="w-4 h-4 text-[#00FFB3]" />
            <span className="text-[#00FFB3]">{radius / 1000} km</span>
          </div>
          <h1 className="text-white font-bold">{t("title")}</h1>
          <GhostButton
            onClick={isVisible ? toggleVisibility : () => router.push("/" + locale + "/profile")}
            isActive={!isVisible}
          />
        </div>

        <div className="flex gap-2">
          {radiusOptions.map((r) => (
            <button
              key={r}
              aria-pressed={radius === r}
              onClick={() => {
                if (radius === r) return
                requestId.current++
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
      </header>

      <AnimatePresence>
        {isSearching && searchMessage && (
          <motion.div
            className="absolute top-28 left-1/2 -translate-x-1/2 px-6 py-2 rounded-full border border-[#00FFB3] bg-[#00FFB3]/20 z-50"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <span className="text-[#00FFB3] text-sm font-semibold">{searchMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {user?.invisibleMode && <InvisibleBadge label={t("invisibleBadge")} />}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="mx-auto w-full max-w-xl shrink-0 p-3">
          {!currentLocation && (
            <LocationPrompt
              en={en}
              profile={() => router.push("/" + locale + "/profile")}
              agenda={() => router.push("/" + locale + "/events")}
            />
          )}
          {isVisible && currentLocation && controls}
        </div>
        <div
          className={cn(
            "flex-1 flex items-center justify-center relative",
            selectedUser && "pointer-events-none",
          )}
        >
          <motion.div
            ref={radarRef}
            className="relative w-full max-w-[420px] aspect-square"
            style={{
              pointerEvents: isModalOpen ? "none" : "auto",
              filter: isModalOpen ? "blur(2px)" : "none",
            }}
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
            {scan.groups.map(({ position, items }) => {
              const point = { x: (position.x / radarSize) * 100, y: (position.y / radarSize) * 100 }
              const m = items[0],
                feedback = {
                  motionEnabled,
                  claimDetection,
                  selected: !!m.user && selectedUser?.userId === m.user.userId,
                }
              if (items.length > 1)
                return (
                  <button
                    key={m.id}
                    onClick={() => scan.expand(m.id)}
                    style={{ left: point.x + "%", top: point.y + "%" }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-[#00FFB3] text-black font-bold z-20"
                  >
                    {items.length}
                  </button>
                )
              return m.event ? (
                <EventMarker
                  key={m.id}
                  event={m.event}
                  position={point}
                  onClick={() => openMarker(m)}
                  {...feedback}
                />
              ) : m.user ? (
                <UserMarker
                  key={m.id}
                  user={m.user}
                  position={point}
                  hasSignal={!!m.signal}
                  onClick={() => openMarker(m)}
                  onSelectSignal={() => openRadarSignal(m.signal)}
                  signalLabel={t("signalViews.open")}
                  {...feedback}
                />
              ) : null
            })}
          </motion.div>
        </div>
        {currentLocation && isVisible && (
          <div className="mx-auto flex w-full max-w-md shrink-0 items-center justify-around gap-3 p-3">
            <button
              aria-label={t("sendSignal.title")}
              onClick={() => setIsSendSignalModalOpen(true)}
              className="shrink-0 w-14 h-14 rounded-full flex items-center justify-center bg-[#00FFB3] text-black"
            >
              <Radio />
            </button>
            <div>
              <Copy kind="accent">{scan.label}</Copy>
              <Copy kind="muted">{info}</Copy>
            </div>
            <button
              aria-label={scan.label}
              onClick={scan.next}
              disabled={isSearching}
              className="shrink-0 w-14 h-14 rounded-full border border-[#00FFB3] flex items-center justify-center text-[#00FFB3]"
            >
              <RefreshCcw />
            </button>
          </div>
        )}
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

      <RadarInvite
        active={isVisible && !visibilityUpdating && radiusReady && !!currentLocation}
        eventsRevision={eventsRevision}
        locale={locale}
        labels={{
          title: t("invite.title"),
          body: t("invite.body"),
          invite: t("invite.invite"),
          cancel: t("invite.cancel"),
          error: t("invite.error"),
          shareTitle: t("invite.shareTitle"),
          shareMessage: t("invite.shareMessage"),
          copied: t("invite.copied"),
        }}
      />

      <DialogPresence>
        {selectedSignal && (
          <SignalDetailModal
            en={en}
            signal={selectedSignal}
            age={formatRelativeTime(selectedSignal.createdAt)}
            isAuthor={selectedSignal.senderId === user?.userId}
            viewFeedback={signalViewFeedback(
              selectedSignal.viewCount,
              signalLoading,
              unavailable ? "unavailable" : signalError,
              retrySignal,
              {
                count: (count) => t("signalViews.count", { count }),
                loading: t("signalViews.loading"),
                unavailable: t("signalViews.unavailable"),
                error: t("signalViews.error"),
                retry: t("signalViews.retry"),
              },
            )}
            onClose={closeSignal}
            onRespond={() => handleRespond(selectedSignal)}
            onViewProfile={() => handleViewProfile(selectedSignal.senderId)}
            isUserConnected={isUserConnected(selectedSignal.senderId)}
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
            en={en}
            user={selectedUser}
            signalCard={
              profileSignal && (
                <SignalCard signal={profileSignal} age={formatRelativeTime(profileSignal.createdAt)} />
              )
            }
            onClose={() => setSelectedUser(null)}
            onMessage={() => router.push(`/chats/${selectedUser.userId}`)}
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
    </div>
  )
}
