import { useCallback, useEffect, useRef, useState } from "react"
import type { IAuthResponse } from "@radar/types"
import { isAxiosError } from "axios"
import { authService, googleName, profileService, type GoogleChallenge } from "@radar/api"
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

  const registration = challenge && "missingFields" in challenge ? challenge : null
  const link = challenge?.code === "GOOGLE_LINK_REQUIRED" ? challenge : null
  const ready = registration
    ? accepted && registration.missingFields.every((field) => googleName.safeParse(names[field].trim()).success)
    : !!link && password.length > 0 && password.length <= 1024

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
        await authService.linkGoogle(idToken, password, login.data.token)
        await finish(login, false)
      } else {
        const fields = registration?.missingFields.map((field) => [field, names[field].trim()]) ?? []
        const result = await authService.googleLogin({
          idToken, language, acceptedTerms: !!registration && accepted, ...Object.fromEntries(fields),
        })
        if (!active.current) return
        if ("code" in result) {
          if (result.code === "TERMS_REQUIRED") setAccepted(false)
          if (result.code === "REGISTRATION_INCOMPLETE") setMessage(labels.incomplete)
          setChallenge(result)
          return
        }
        await finish(result, result.data.isNewUser)
      }
    } catch (error) {
      if (!active.current) return
      const response = isAxiosError(error) ? error.response : undefined
      const status = response?.status
      const code = response?.data?.code
      if (status === 403 && code === "EMAIL_VERIFICATION_REQUIRED") {
        setPassword("")
        setMessage(labels.verifyEmail)
        return
      }
      if (status === 409 && code === "GOOGLE_IDENTITY_CONFLICT") return reset(labels.conflict)
      if (status === 429) return reset(labels.rateLimited)
      if (status === 503) return reset(labels.unavailable)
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
        !user?.userId || typeof newUser !== "boolean" || typeof user.isVerified !== "boolean") {
      return reset(labels.failed)
    }
    // Login omits effective visibility. Fetch the profile before publishing a
    // session so private accounts never appear visible, even for one render.
    reset("")
    const profile = await profileService.getMyProfile(token)
    if (!active.current) return
    const current = profile.User
    if (current?.userId !== user.userId || typeof current.isVisible !== "boolean" ||
        typeof current.isVerified !== "boolean") return reset(labels.failed)
    await useAuthStore.getState().setAuth({ ...user, ...current }, profile, token, newUser && current.isVerified)
    if (active.current) onSuccess()
  }

  return {
    labels, busy, message, registration, link, password, setPassword, names, setNames,
    accepted, setAccepted, ready, submit, cancel: () => reset(labels.cancelled),
  }
}
