import { useState } from "react"

export function useShowAge(serverValue: boolean | undefined) {
  const [edited, setEdited] = useState<boolean>()
  const showAge = edited ?? serverValue ?? false
  return { showAge, toggleShowAge: () => setEdited(!showAge) }
}
