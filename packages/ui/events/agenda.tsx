"use client"
import { useState, type ReactNode } from "react"
import type { IEventResponse } from "@radar/types"
import { useAuthStore } from "@radar/features/auth/use-auth-store"
import { useEventsList } from "@radar/features/events/use-events-list"
import { useActivity } from "@radar/features/events/use-activity"
import { eventCategoryOptions, matchesEventCategory } from "@radar/features/events/event-editor-messages"
import { when, publicShare } from "@radar/features/events/agenda"
import { locateOnce } from "@radar/features/geolocation/locate"
import {
  Action,
  Copy,
  Field,
  Frame,
  Stack,
  ParticipantPhoto,
  Cover,
  openUrl,
  shareActivity,
} from "./controls"
import { EventMedia, EventMetadata } from "./event-metadata"
import { eventPresentation, safeEventUrl } from "./event-presentation"
import { eventDescriptionPreview, formatEventDistance } from "./event-detail-fields"
import { activityNotice } from "../legal"

type Props = {
  locale: string
  active: boolean
  go: (path: string) => void
  login: (path: string) => void
  back: () => void
}
function Activity({
  event: e,
  locale,
  detail,
  go,
}: {
  event: IEventResponse
  locale: string
  detail?: boolean
  go: (path: string) => void
}) {
  const en = locale.startsWith("en"),
    plan = e.eventType === "plan"
  const { fields, imageUrl, badge } = eventPresentation(e, locale)
  const category =
    eventCategoryOptions(locale).find((c) => matchesEventCategory(e.category, c.value))?.label ?? e.category
  const data = publicShare(e, locale)
  const [notice, say] = useState("")
  const [expanded, setExpanded] = useState(false)
  const excerpt = detail && e.description ? eventDescriptionPreview(e.description) : undefined
  const full = e.availability === "full"
  const type = plan ? "Plan" : en ? "Event" : "Evento"
  const planCard = plan && !detail
  const accent = planCard ? "plan" : "event"
  return (
    <Stack panel>
      {imageUrl ? (
        <EventMedia title={e.title} url={imageUrl} />
      ) : (
        <Cover plan={planCard} category={category || type} />
      )}
      <Copy kind={accent}>
        {[type, badge, imageUrl && category, !e.isPublic && (en ? "Private" : "Privado")]
          .filter(Boolean)
          .join(" · ")}
      </Copy>
      <Copy kind="heading">{e.title}</Copy>
      <Copy kind="accent">{when(e, locale)}</Copy>
      <Copy kind="muted">
        {[e.venueName, e.location, e.zone, e.city, formatEventDistance(e.distance, locale)]
          .filter(Boolean)
          .join(" · ")}
      </Copy>
      {e.description && (
        <>
          <Copy>
            {!detail && e.description.length > 140
              ? e.description.slice(0, 140) + "…"
              : excerpt && !expanded ? excerpt : e.description}
          </Copy>
          {excerpt && (
            <Action
              expanded={expanded}
              label={expanded ? (en ? "Read less" : "Leer menos") : (en ? "Read more" : "Leer más")}
              onPress={() => setExpanded((open) => !open)}
            />
          )}
        </>
      )}
      {plan && (
        <Copy kind={accent}>
          {e.participantCount} {en ? "of" : "de"} {e.maxAttendees} ·{" "}
          {full
            ? en
              ? "Full"
              : "Completo"
            : String(e.spotsLeft) +
              (en ? " spots left" : e.spotsLeft === 1 ? " lugar libre" : " lugares libres")}
          {e.hasWhatsAppGroup ? " · WhatsApp" : ""}
        </Copy>
      )}
      <EventMetadata fields={fields.filter((f) => !plan || !["confirmed", "interested"].includes(f.key))} />
      <Stack row>
        {!detail && (
          <Action
            primary
            label={plan ? (en ? "View plan" : "Ver plan") : en ? "View event" : "Ver evento"}
            onPress={() => go("/events/" + encodeURIComponent(e.eventId))}
          />
        )}
        {data && (
          <Action
            label={en ? "Share" : "Compartir"}
            onPress={async () => {
              try {
                if (await shareActivity(data)) say(en ? "Link copied" : "Enlace copiado")
              } catch (error) {
                if ((error as Error).name !== "AbortError") say(data.url)
              }
            }}
          />
        )}
      </Stack>
      {!!notice && <Copy kind="notice">{notice}</Copy>}
    </Stack>
  )
}

export function Agenda({
  locale,
  active,
  go,
  login,
  footer,
  credit,
}: Props & { footer: ReactNode; credit: ReactNode }) {
  const en = locale.startsWith("en")
  const {
    filters: f,
    change,
    status,
    more,
    events,
    reload,
    loadMore,
    offset,
    remember,
    radii,
    setRadius,
    radius,
  } = useEventsList(active)
  const { token } = useAuthStore()
  const [creating, create] = useState(false),
    [filters, expand] = useState(false)
  const [gps, say] = useState("")
  const access = (path: string) => (token ? go(path) : login(path))
  const dates = [
    ["today", en ? "Today" : "Hoy"],
    ["tomorrow", en ? "Tomorrow" : "Mañana"],
    ["weekend", en ? "This weekend" : "Este finde"],
  ]
  const types = [
    ["", en ? "All" : "Todos"],
    ["event", en ? "Events" : "Eventos"],
    ["plan", en ? "Plans" : "Planes"],
  ] as const
  const scopes = [
    ["public", en ? "Explore" : "Agenda"],
    ["owned", en ? "My events" : "Mis eventos"],
    ["joined", en ? "Joined" : "Me sumé"],
  ] as const
  async function locate() {
    const session = token
    say(en ? "Locating…" : "Buscando ubicación…")
    try {
      const location = await locateOnce()
      if (session !== useAuthStore.getState().token) return
      change({ location })
      say("")
    } catch {
      change({ location: undefined })
      say(en ? "Location unavailable. Browsing by city." : "Sin ubicación. Seguís explorando por ciudad.")
    }
  }
  return (
    <Frame
      offset={offset}
      remember={remember}
      footer={footer}
      header={
        <Stack row>
          <Copy kind="title">{en ? "Events" : "Eventos"}</Copy>
          <Action
            primary
            label={creating ? (en ? "Close" : "Cerrar") : en ? "+ Create" : "+ Crear"}
            onPress={() => create(!creating)}
          />
          {!token && <Action label={en ? "Log in" : "Ingresar"} onPress={() => login("/events")} />}
        </Stack>
      }
    >
      <Stack>
        {creating && (
          <Stack row>
            <Action label={en ? "Create event" : "Crear evento"} onPress={() => access("/events/create")} />
            <Action
              label={en ? "Create plan" : "Crear plan"}
              onPress={() => access("/events/create?type=plan")}
            />
          </Stack>
        )}
        {token && (
          <Stack row>
            {scopes.map(([scope, label]) => (
              <Action
                key={scope}
                label={label}
                selected={f.scope === scope}
                onPress={() => change({ scope, eventType: undefined, category: undefined })}
              />
            ))}
          </Stack>
        )}
        {f.scope === "public" && (
          <Stack row>
            <Action
              label={f.location ? (en ? "Nearby" : "Cerca mío") : "⌖ " + (f.city || "Santa Fe")}
              selected={filters}
              onPress={() => expand(!filters)}
            />
            <Action label={en ? "Use my location" : "Usar mi ubicación"} onPress={locate} />
          </Stack>
        )}
        {!!gps && <Copy kind="notice">{gps}</Copy>}
        <Stack row>
          {types.map(([v, label]) => (
            <Action
              key={label}
              label={label}
              selected={(f.eventType ?? "") === v}
              onPress={() => change({ eventType: v || undefined, availability: undefined })}
            />
          ))}
        </Stack>
        {f.scope === "public" && (
          <Stack row>
            {dates.map(([date, label]) => (
              <Action
                key={date}
                label={label}
                selected={f.date === date}
                onPress={() => change({ date: f.date === date ? "" : date })}
              />
            ))}
          </Stack>
        )}
        <Stack row>
          <Action
            label={(en ? "Filters" : "Filtros") + " " + (filters ? "−" : "+")}
            onPress={() => expand(!filters)}
          />
          {!!(f.category || f.date || f.availability || f.zone) && (
            <Action
              label={en ? "Clear filters" : "Limpiar filtros"}
              onPress={() => change({ category: undefined, zone: "", date: "", availability: undefined })}
            />
          )}
        </Stack>
        {filters && (
          <Stack panel>
            {f.scope === "public" && (
              <>
                <Action
                  label={en ? "Choose city" : "Elegir ciudad"}
                  onPress={() => {
                    change({ location: undefined })
                    say("")
                  }}
                />
                {f.location ? (
                  <Stack row>
                    {radii.map((r) => (
                      <Action
                        key={r}
                        label={r / 1000 + " km"}
                        selected={r === radius}
                        onPress={() => setRadius(r)}
                      />
                    ))}
                  </Stack>
                ) : (
                  <Field label={en ? "City" : "Ciudad"} value={f.city} change={(city) => change({ city })} />
                )}
                <Stack row>
                  <Field
                    label={en ? "Area" : "Zona o barrio"}
                    value={f.zone}
                    change={(zone) => change({ zone })}
                  />
                  <Field
                    label={en ? "Calendar" : "Calendario"}
                    type="date"
                    value={f.date.includes("-") ? f.date : ""}
                    change={(date) => change({ date })}
                  />
                </Stack>
                {f.eventType !== "event" && (
                  <Stack row>
                    {(["open", "full"] as const).map((a) => (
                      <Action
                        key={a}
                        selected={f.availability === a}
                        label={a === "open" ? (en ? "Spots left" : "Con lugar") : en ? "Full" : "Completos"}
                        onPress={() => change({ availability: f.availability === a ? undefined : a })}
                      />
                    ))}
                  </Stack>
                )}
              </>
            )}
            <Copy kind="muted">{en ? "Category" : "Categoría"}</Copy>
            <Stack row>
              {eventCategoryOptions(locale).map((c) => (
                <Action
                  key={c.value}
                  label={c.label}
                  selected={f.category === c.value}
                  onPress={() => change({ category: f.category === c.value ? undefined : c.value })}
                />
              ))}
            </Stack>
          </Stack>
        )}
        <Stack grid>
          {events.map((event) => (
            <Activity key={event.eventId} event={event} locale={locale} go={go} />
          ))}
        </Stack>
        {status === "loading" ? (
          <Copy kind="muted">{en ? "Loading…" : "Cargando…"}</Copy>
        ) : status === "error" ? (
          <>
            <Copy kind="notice">{en ? "Could not load activities" : "No pudimos cargar la agenda"}</Copy>
            <Action label={en ? "Retry" : "Reintentar"} onPress={reload} />
          </>
        ) : more ? (
          <Action label={en ? "Load more" : "Cargar más"} onPress={loadMore} />
        ) : (
          !events.length && (
            <Copy kind="muted">
              {en ? "No activities found" : "No encontramos actividades con estos filtros"}
            </Copy>
          )
        )}
        {events.some((e) => e.locationSource || e.geocodingProvider) && credit}
      </Stack>
    </Frame>
  )
}

export function Detail({ id, locale, active, go, login, back }: Props & { id: string }) {
  const en = locale.startsWith("en"),
    { token } = useAuthStore()
  const auth = () => login("/events/" + encodeURIComponent(id))
  const a = useActivity(id, en, active, auth, back, openUrl)
  const [ask, confirm] = useState("")
  const e = a.event
  function request(action: string) {
    if (!token) return auth()
    confirm(action)
  }
  const prompts: Record<string, string> = {
    join: en ? "Confirm your spot?" : "¿Confirmás tu lugar?",
    leave: en
      ? "Leave this plan? This won’t remove you from WhatsApp."
      : "¿Salís del plan? Esto no te saca del grupo de WhatsApp.",
    cancel: en ? "Cancel for everyone?" : "¿Cancelás el plan para todos?",
    delete: en ? "Delete this event?" : "¿Eliminás este evento?",
    group: en
      ? "You’re leaving Radar. Your phone number may be visible. Leaving the plan won’t remove you from WhatsApp or revoke copied links."
      : "Vas a salir de Radar. Tu número puede quedar visible. Salir del plan no te saca de WhatsApp ni revoca invitaciones copiadas.",
    report: en ? "Report this activity" : "Reportar actividad",
    interest: en ? "Update interest?" : "¿Actualizamos tu interés?",
  }
  const canConfirm =
    e &&
    (ask === "report" ||
      (!a.closed &&
        (ask === "join"
          ? !a.member && e.availability === "open"
          : ask === "group"
          ? a.member && e.hasWhatsAppGroup
          : ask === "leave"
          ? a.joined
          : ask === "cancel"
          ? a.organizer
          : ask === "delete"
          ? a.deletable
          : !a.plan)))
  return (
    <Frame
      header={
        <Stack row>
          <Action label={en ? "← Events" : "← Eventos"} onPress={back} />
          <Copy kind="heading">Radar</Copy>
        </Stack>
      }
    >
      <Stack>
        {!!a.notice && <Copy kind="notice">{a.notice}</Copy>}
        {a.loading ? (
          <Copy>{en ? "Loading…" : "Cargando…"}</Copy>
        ) : !e ? (
          <>
            <Copy>{en ? "Activity unavailable" : "Actividad no disponible"}</Copy>
            <Action label={en ? "Retry" : "Reintentar"} onPress={a.reload} />
          </>
        ) : (
          <>
            <Activity event={e} locale={locale} detail go={go} />
            {ask && canConfirm ? (
              <Stack panel>
                <Copy>{prompts[ask]}</Copy>
                {ask === "report" && (
                  <Field
                    label={en ? "Reason (up to 500 characters)" : "Motivo (hasta 500 caracteres)"}
                    value={a.reason}
                    change={a.write}
                  />
                )}
                <Stack row>
                  <Action
                    primary
                    disabled={
                      a.busy || (ask === "report" && (!a.reason.trim() || a.reason.trim().length > 500))
                    }
                    label={en ? "Confirm" : "Confirmar"}
                    onPress={() => {
                      void a.run(ask)
                      confirm("")
                    }}
                  />
                  <Action label={en ? "Back" : "Volver"} onPress={() => confirm("")} />
                </Stack>
              </Stack>
            ) : (
              <>
                {a.closed ? (
                  <Copy kind="notice">{en ? "Ended" : "Finalizó"}</Copy>
                ) : (
                  <>
                    {a.plan ? (
                      a.member ? (
                        <>
                          <Copy kind="accent">
                            {a.organizer
                              ? en
                                ? "You organize this plan"
                                : "Organizás este plan"
                              : en
                              ? "You’re in"
                              : "Ya estás dentro"}
                          </Copy>
                          {e.hasWhatsAppGroup && (
                            <Action
                              primary
                              label={en ? "Open WhatsApp group" : "Abrir grupo de WhatsApp"}
                              onPress={() => request("group")}
                            />
                          )}
                          <Action
                            disabled={a.busy}
                            label={en ? "Participants" : "Participantes"}
                            onPress={() => a.run("members")}
                          />
                          {a.members?.map((m, i) => (
                            <Stack row key={i}>
                              {m.photoUrl && safeEventUrl(m.photoUrl) && (
                                <ParticipantPhoto url={m.photoUrl} />
                              )}
                              <Copy>{m.displayName}</Copy>
                            </Stack>
                          ))}
                          <Action
                            danger
                            label={
                              a.organizer
                                ? en
                                  ? "Cancel plan"
                                  : "Cancelar plan"
                                : en
                                ? "Leave plan"
                                : "Salir del plan"
                            }
                            onPress={() => request(a.organizer ? "cancel" : "leave")}
                          />
                        </>
                      ) : (
                        <Action
                          primary
                          disabled={a.busy || e.availability !== "open"}
                          label={
                            e.availability === "open" ? (en ? "Join" : "Me sumo") : en ? "Full" : "Completo"
                          }
                          onPress={() => request("join")}
                        />
                      )
                    ) : (
                      <Action
                        primary
                        disabled={a.busy}
                        label={
                          a.interested
                            ? en
                              ? "Remove interest"
                              : "Ya no me interesa"
                            : en
                            ? "Interested"
                            : "Me interesa"
                        }
                        onPress={() => request("interest")}
                      />
                    )}
                    {a.editable && (
                      <Action
                        label={en ? "Manage" : "Administrar"}
                        onPress={() =>
                          go("/events/create?eventId=" + encodeURIComponent(id) + "&fromDetail=1")
                        }
                      />
                    )}
                    {a.deletable && (
                      <Action danger label={en ? "Delete" : "Eliminar"} onPress={() => request("delete")} />
                    )}
                  </>
                )}
                <Action label={en ? "Report" : "Reportar"} onPress={() => request("report")} />
              </>
            )}
            <Copy kind="muted">{activityNotice(en)}</Copy>
          </>
        )}
        <Action label={en ? "View other events" : "Ver otros eventos"} onPress={back} />
      </Stack>
    </Frame>
  )
}
