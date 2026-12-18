import { interestIds, interestLabel } from "@radar/features/auth/interests"
import { Action, Stack, Copy } from "../events/controls"
export default function InterestsSelector({
  selected,
  onToggle,
  en = false,
  label,
}: {
  selected: string[]
  onToggle: (name: string) => void
  en?: boolean
  label: string
}) {
  return (
    <Stack>
      <Copy>{label}</Copy>
      <Stack row>
        {[...new Set([...interestIds, ...selected])].map((id) => (
          <Action
            key={id}
            label={interestLabel(id, en)}
            selected={selected.includes(id)}
            onPress={() => onToggle(id)}
          />
        ))}
      </Stack>
    </Stack>
  )
}
