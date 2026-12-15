import { useCallback, useState } from "react"
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router"
import { AppState } from "react-native"
import { Agenda, Detail } from "@radar/ui/events/agenda"
import { useAuthStore } from "@radar/features"
import { BottomNavNative } from "@radar/ui/navigation/bottom-nav.native"
import { PlaceAttribution } from "../components/events/location-picker"

import { guarded } from "../components/guard"
export default guarded(Events)
function Events() {
  const router = useRouter(),
    { token, profile } = useAuthStore()
  const [active, set] = useState(false)
  useFocusEffect(
    useCallback(() => {
      set(true)
      const sub = AppState.addEventListener("change", (s) => set(s === "active"))
      return () => {
        sub.remove()
        set(false)
      }
    }, []),
  )
  const {
    eventId,
    detail,
    locale: lang,
  } = useLocalSearchParams<{ eventId: string; detail: string; locale: string }>()
  const id = eventId || detail
  const locale = (lang || profile?.language || Intl.DateTimeFormat().resolvedOptions().locale).startsWith(
    "en",
  )
    ? "en"
    : "es"
  const go = (path: string) => router.push(path as never)
  const login = (path: string) => router.push({ pathname: "/login", params: { next: path } })
  const props = { locale, active, go, login, back: () => router.dismissTo("/events") }
  if (id)
    return (
      <Detail
        key={id}
        id={id}
        {...props}
        back={() => (eventId ? router.dismissTo("/events") : router.setParams({ detail: undefined }))}
      />
    )
  return (
    <Agenda
      {...props}
      credit={<PlaceAttribution />}
      footer={
        <BottomNavNative
          activeTab="events"
          onTabChange={(tab) => tab !== "events" && (token ? go : login)("/" + tab)}
        />
      }
    />
  )
}
