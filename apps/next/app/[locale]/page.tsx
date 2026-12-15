import Landing from "./landing"
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: requested } = await params
  const locale = requested === "en" ? "en" : "es"
  return (
    <Landing>
      <Events locale={locale} />
    </Landing>
  )
}
import { CalendarDays, Users } from "lucide-react"

type PublicActivity = {
  eventId: string
  title: string
  isPublic: boolean
  publicationStatus?: string
  eventType?: string
  startDate: string
  endDate?: string
  venueName?: string
  location?: string
  scheduleType?: string
  schedule?: { sessions?: { startsAt: string; endsAt: string }[] }
}
async function upcoming() {
  try {
    const base = process.env.NEXT_PUBLIC_API_URL
    if (!base) return []
    const result = await fetch(base + "/events?city=Santa%20Fe&page=1&limit=3", {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(3500),
    })
    if (!result.ok) return []
    const { rows }: { rows: PublicActivity[] } = await result.json()
    return rows
      .filter(
        (e) =>
          e.isPublic === true &&
          (!e.publicationStatus || e.publicationStatus === "published") &&
          /^[\w-]+$/.test(e.eventId) &&
          (!e.endDate ||
            Date.parse(e.endDate) > Date.now() ||
            e.schedule?.sessions?.some((s) => Date.parse(s.endsAt) > Date.now())),
      )
      .slice(0, 3)
  } catch {
    return []
  }
}
async function Events({ locale }: { locale: string }) {
  const rows = await upcoming(),
    en = locale === "en"
  const url = "/" + locale + "/events"
  return (
    <section id="eventos" className="bg-black px-6 py-16 text-white">
      <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-8 items-center">
        <div>
          <p className="text-[#00FFB3] font-semibold">SANTA FE</p>
          <h2 className="text-3xl sm:text-4xl my-4 font-bold">
            {en ? "Events and plans" : "Eventos y planes"}
          </h2>
          <p className="text-zinc-300 mb-6">
            {en
              ? "Browse by day and area without signing up or sharing your location."
              : "Explorá por día y barrio sin registrarte ni compartir tu ubicación."}
          </p>
          <a className="inline-block rounded-full bg-[#00FFB3] px-6 py-3 text-black font-semibold" href={url}>
            {en ? "View calendar" : "Ver agenda"} →
          </a>
        </div>
        <div className="grid gap-3">
          {rows.map((e) => {
            const plan = e.eventType === "plan",
              Icon = plan ? Users : CalendarDays
            const date = Date.parse(
              e.schedule?.sessions
                ?.slice()
                .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
                .find((s) => Date.parse(s.endsAt) > Date.now())?.startsAt ?? e.startDate,
            )
            const time =
              e.scheduleType === "unknown" || !Number.isFinite(date)
                ? en
                  ? "Time to be confirmed"
                  : "Horario a confirmar"
                : new Intl.DateTimeFormat(locale, {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "America/Argentina/Buenos_Aires",
                  }).format(date)
            return (
              <a
                key={e.eventId}
                className="flex items-center gap-4 p-5 bg-[#101010] border border-white/10 rounded-2xl hover:border-[#00FFB3]"
                href={url + "/" + e.eventId}
              >
                <Icon aria-hidden className="shrink-0" color={plan ? "#FF9F43" : "#FF005C"} />
                <div className="min-w-0 break-words">
                  <small className="text-zinc-300">
                    {plan ? "Plan" : en ? "Event" : "Evento"} · {time}
                  </small>
                  <h3 className="font-bold">{e.title}</h3>
                  <p className="text-zinc-300 text-sm">{e.venueName || e.location}</p>
                </div>
              </a>
            )
          })}
        </div>
      </div>
    </section>
  )
}
