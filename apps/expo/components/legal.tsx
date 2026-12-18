import { googleMessages } from "@radar/features/auth/google-messages"
import { useRouter } from "expo-router"
import { Action, Frame, Stack, Copy } from "@radar/ui/events/controls"
import { activityNotice, privacyNotice } from "@radar/ui/legal"
import es from "../../next/messages/es/common.json"
import english from "../../next/messages/en/common.json"
export function Legal({ page }: { page: "privacy" | "terms" }) {
  const en = Intl.DateTimeFormat().resolvedOptions().locale.startsWith("en")
  const doc = (en ? english : es).legal[page]
  const router = useRouter()
  return (
    <Frame header={<Action label={en ? "← Back" : "← Volver"} onPress={() => router.back()} />}>
      <Stack>
        <Copy kind="title">{doc.title}</Copy>
        <Copy>{activityNotice(en)}</Copy>
        <Copy>{privacyNotice(en)}</Copy>
        {page === "privacy" && <Copy>{googleMessages(en ? "en" : "es").notice}</Copy>}
        {doc.sections.map(
          (s: { title: string; paragraphs?: string[]; bullets?: string[]; note?: string }) => (
            <Stack key={s.title}>
              <Copy kind="heading">{s.title}</Copy>
              {s.paragraphs?.map((text) => (
                <Copy key={text}>{text}</Copy>
              ))}
              {s.bullets?.map((text) => (
                <Copy kind="muted" key={text}>
                  • {text}
                </Copy>
              ))}
              {s.note && <Copy>{s.note}</Copy>}
            </Stack>
          ),
        )}
        <Copy>
          {doc.contact.prefix} {doc.contact.email}
        </Copy>
      </Stack>
    </Frame>
  )
}
