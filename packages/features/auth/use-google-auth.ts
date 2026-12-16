import { useCallback, useEffect, useRef, useState } from "react"
import type { IAuthResponse } from "@radar/types"
import { isAxiosError } from "axios"
import { authService, registerSchema, type GoogleChallenge } from "@radar/api"
import { useAuthStore } from "./use-auth-store"
import { googleMessages } from "./google-messages"

export function useGoogleAuth(locale: string, onSuccess: () => void) {
  const language = locale.toLowerCase().startsWith("en") ? "en" : "es"
  const labels = googleMessages(language)
  const credential = useRef<string | null>(null)
  const active = useRef(false)
  const locked = useRef(false)
  const [busy, setBusy] = useState(false)
  const [challenge, setChallenge] = useState<GoogleChallenge | null>(null)
  const [message, setMessage] = useState("")
  const [password, setPassword] = useState("")
  const [accepted, setAccepted] = useState(false)
  const [names, setNames] = useState({ firstName: "", lastName: "" })

  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
      credential.current = null
    }
  }, [])

  const reset = useCallback((notice: string) => {
    credential.current = null
    setChallenge(null)
    setMessage(notice)
    setPassword("")
    setNames({ firstName: "", lastName: "" })
    setAccepted(false)
  }, [])

  useEffect(() => {
    if (!challenge) return
    const timeout = setTimeout(() => {
      if (!locked.current) reset(labels.expired)
    }, 10 * 60 * 1000)
    return () => clearTimeout(timeout)
  }, [challenge, labels, reset])

  const registration = challenge?.code === "GOOGLE_REGISTRATION_REQUIRED" ? challenge : null
  const link = challenge?.code === "GOOGLE_LINK_REQUIRED" ? challenge : null
  const ready = registration
    ? accepted && registration.missingFields.every((field) => registerSchema.shape[field].safeParse(names[field].trim()).success)
    : !!link && password.length > 0

  async function submit(getCredential?: () => Promise<string | null>) {
    if (!active.current || locked.current || (!getCredential && !ready)) return
    locked.current = true
    setBusy(true)
    setMessage("")
    let choosingAccount = !!getCredential
    let checkingPassword = false
    try {
      const idToken = getCredential ? await getCredential() : credential.current
      if (!active.current) return
      if (!idToken) return reset(labels.cancelled)

      choosingAccount = false
      credential.current = idToken
      if (link) {
        checkingPassword = true
        const login = await authService.login({ email: link.email, password })
        checkingPassword = false
        if (!active.current) return
        if (!login.success || !login.data.token || login.data.user.email.toLowerCase() !== link.email.toLowerCase()) {
          return reset(labels.failed)
        }
        const linked = await authService.linkGoogle(idToken, login.data.token)
        if (linked.data.user.userId !== login.data.user.userId) return reset(labels.failed)
        await finish(linked, false)
      } else {
        const fields = registration?.missingFields.map((field) => [field, names[field].trim()]) ?? []
        const result = await authService.googleLogin({
          idToken, language, acceptedTerms: !!registration && accepted, ...Object.fromEntries(fields),
        })
        if (!active.current) return
        if ("code" in result) {
          setChallenge(result)
          return
        }
        await finish(result, !!registration)
      }
    } catch (error) {
      if (!active.current) return
      const status = isAxiosError(error) ? error.response?.status : undefined
      if (choosingAccount) return reset(labels.unavailable)
      if (checkingPassword && (status === 400 || status === 401)) {
        setPassword("")
        setMessage(labels.denied)
      } else {
        reset(status === 401 ? labels.expired : labels.failed)
      }
    } finally {
      locked.current = false
      if (active.current) setBusy(false)
    }
  }

  async function finish(result: IAuthResponse, newUser: boolean) {
    if (!active.current) return
    const { user, token } = result.data
    if (!result.success || typeof token !== "string" || !token.trim() || token === credential.current ||
        !user?.userId || typeof user.isVerified !== "boolean" ||
        (typeof user.isVisible !== "boolean" && typeof user.invisibleMode !== "boolean")) {
      return reset(labels.failed)
    }
    reset("")
    await useAuthStore.getState().setAuth(user, user.Profile ?? null, token, newUser && user.isVerified)
    if (active.current) onSuccess()
  }

  return {
    labels, busy, message, registration, link, password, setPassword, names, setNames,
    accepted, setAccepted, ready, submit, cancel: () => reset(labels.cancelled),
  }
}
