"use client"
import { Suspense } from "react"
import { useLocale, useTranslations } from "next-intl"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { Agenda, Detail } from "@radar/ui/events/agenda"
import { BottomNav } from "@radar/ui"
import { useAuthStore } from "@radar/features"
import { PlaceAttribution } from "./create/location-picker"
function Events() {
  const locale = useLocale(),
    router = useRouter(),
    t = useTranslations("dashboard.bottomNav")
  const token = useAuthStore((s) => s.token)
  const legacy = useSearchParams().get("detail")
  const id = useParams<{ eventId: string }>()?.eventId ?? legacy
  const go = (path: string) => router.push("/" + locale + path)
  const login = (path: string) => go("/login?next=" + encodeURIComponent(path))
  const props = { locale, go, login, active: true, back: () => router.replace("/" + locale + "/events") }
  if (id) return <Detail key={id} id={id} {...props} />
  return (
    <Agenda
      {...props}
      credit={<PlaceAttribution />}
      footer={
        <BottomNav
          activeTab="events"
          className="px-2 py-1"
          labels={{ radar: t("radar"), chats: t("chats"), events: t("events"), profile: t("profile") }}
          onTabChange={(tab) => tab !== "events" && (token ? go : login)("/" + tab)}
        />
      }
    />
  )
}
export default function EventsPage() {
  return (
    <Suspense>
      <Events />
    </Suspense>
  )
}
