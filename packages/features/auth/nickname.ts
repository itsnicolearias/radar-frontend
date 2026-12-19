import { useState } from "react"
import type { IUser } from "@radar/types"

export function nickname(user?: Partial<IUser> | null) {
  return user?.displayName?.trim() || user?.username?.trim() || ""
}

export function validNickname(value: string) {
  const length = Array.from(value.trim()).length
  return length > 0 && length <= 50
}

// The parent form is keyed by session. Late profile data can update a suggestion
// until the first edit, including when the user explicitly clears the field.
export function useNickname(user?: Partial<IUser> | null) {
  const [draft, write] = useState<string>()
  return [draft ?? nickname(user), write] as const
}
