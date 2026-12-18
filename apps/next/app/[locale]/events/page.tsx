import { APP_ORIGIN } from "@radar/config"
export { default } from "../../events/page"

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const en = (await params).locale === "en"
  const title = en ? "Santa Fe events and plans | Radar" : "Eventos y planes en Santa Fe | Radar"
  const url = APP_ORIGIN + (en ? "/en" : "/es") + "/events"
  return { title, alternates: { canonical: url }, openGraph: { title, url, images: ["/radar-og.png"] } }
}
