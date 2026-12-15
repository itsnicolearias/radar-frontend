import type { Metadata } from "next"
import { API_BASE_URL } from "@radar/config"
import { publicShare } from "@radar/features/events/agenda"
export { default } from "../../../events/page"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; eventId: string }>
}): Promise<Metadata> {
  const { locale, eventId } = await params
  const hidden = {
    title: locale === "en" ? "Activity unavailable" : "Actividad no disponible",
    robots: { index: false },
    openGraph: null,
    twitter: null,
    alternates: null,
  }
  if (!/^[\w-]+$/.test(eventId)) return hidden
  try {
    const res = await fetch(API_BASE_URL + "/events/" + eventId, {
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    })
    if (!res.ok) return hidden
    const event = await res.json()
    const share = publicShare(event, locale)
    if (!share || event.eventId !== eventId) return hidden
    const { title, text: description, url } = share
    const card = { title, description, images: ["/radar-og.png"] }
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: { ...card, url, type: "website" },
      twitter: { ...card, card: "summary_large_image" },
    }
  } catch {
    return hidden
  }
}
