import type { IEventResponse } from "@radar/types"

export function eventSourceType(event: IEventResponse) {
  if (event.sourceType === "user") return "community"
  // Older community events have neither a source type nor import metadata.
  return event.sourceType ?? (event.sourceName || event.sourceUrl ? undefined : "community")
}

export function canManageEvent(
  event: IEventResponse | undefined,
  userId: string | undefined,
  action: "canEdit" | "canDelete",
) {
  if (!event || !userId) return false
  if (action === "canDelete" && event.sourceType === "official") return false
  if (event.eventType === "plan")
    return action === "canEdit" && event.canEdit !== false && event.myParticipation === "organizer"
  const permission = event[action]
  if (typeof permission === "boolean") return permission

  return eventSourceType(event) === "community" && event.userId === userId
}

export function canEditOwnEvent(event: IEventResponse | undefined, userId: string | undefined) {
  return (
    (event?.userId === userId || event?.myParticipation === "organizer") &&
    canManageEvent(event, userId, "canEdit")
  )
}
