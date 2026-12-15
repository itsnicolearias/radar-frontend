import type { useEventEditor, EventEditorMessages } from "@radar/features"
import { Stack, Field, Copy, Action, Cover } from "./controls"
type Props = {
  editor: ReturnType<typeof useEventEditor>
  labels: EventEditorMessages
  plan: boolean
  group?: boolean
}
export function PlanFields({ editor: { fields: f, change, errors, cover }, labels: l, plan, group }: Props) {
  return (
    <Stack>
      <Field label={l.zone} value={f.zone} change={(text) => change("zone", text)} />
      {errors.zone && <Copy kind="notice">{l.invalidZone}</Copy>}
      {!cover && (
        <>
          <Field label={l.image} value={f.imageUrl} change={(text) => change("imageUrl", text)} />
          {errors.imageUrl && <Copy kind="notice">{l.invalidImage}</Copy>}
        </>
      )}
      <Copy kind="muted">{l.publicPlace}</Copy>
      {plan && (
        <>
          <Copy kind="plan">{l.capacityHelp}</Copy>
          {!f.removeGroup && (
            <Field
              label={l.group}
              value={f.whatsappGroupUrl}
              change={(text) => change("whatsappGroupUrl", text)}
            />
          )}
          {errors.whatsappGroupUrl && <Copy kind="notice">{l.invalidGroup}</Copy>}
          {group && (
            <Action
              label={l.removeGroup}
              selected={f.removeGroup}
              onPress={() => change("removeGroup", !f.removeGroup)}
            />
          )}
          <Copy kind="muted">{l.groupHelp}</Copy>
        </>
      )}
    </Stack>
  )
}
export function Preview({ editor: { fields: f, location }, plan, labels }: Props) {
  return (
    <Stack panel>
      <Copy kind="muted">{labels.preview}</Copy>
      <Cover plan={plan} category={f.category || labels.category} />
      <Copy kind="heading">{f.title || labels.title}</Copy>
      <Copy>{f.description}</Copy>
      <Copy kind="accent">
        {[f.startDate.replace("T", " "), location.venueName, f.zone].filter(Boolean).join(" · ")}
      </Copy>
      {plan && (
        <Copy kind="plan">
          {labels.maxAttendees} · {f.maxAttendees}
          {f.whatsappGroupUrl && !f.removeGroup ? " · WhatsApp" : ""}
        </Copy>
      )}
    </Stack>
  )
}
