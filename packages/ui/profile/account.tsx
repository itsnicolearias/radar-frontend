"use client"
import { useState, useEffect, type ReactNode } from "react"
import { useAuthStore } from "@radar/features/auth/use-auth-store"
import { usePresence, activate } from "@radar/features/geolocation/presence"
import { interestLabel } from "@radar/features/auth/interests"
import { useEmailVerification } from "@radar/features/auth/use-email-verification"
import { failure, destination } from "@radar/features/events/agenda"
import { profileService, userService, authService } from "@radar/api"
import { Action, Stack, Copy, Frame, Field } from "../events/controls"
import { ProfilePreview } from "./preview"

export function Gate({
  children,
  path,
  replace,
  en,
  edit,
}: {
  children: ReactNode
  path: string
  replace: (url: string) => void
  en: boolean
  edit: () => void
}) {
  const { token, user, hydrated } = useAuthStore()
  const privateRoute = /^\/(radar|profile|chats|events\/create)(\/|$|\?)/.test(path)
  useEffect(() => {
    if (hydrated && !token && privateRoute) replace("/login?next=" + encodeURIComponent(destination(path)))
  }, [token, hydrated, privateRoute, path])
  if (privateRoute && (!hydrated || !token)) return null
  if (
    token &&
    user &&
    (user.onboardingCompletedAt === null || !user.displayName?.trim()) &&
    /^\/(radar|chats|events)(\/|$|\?)/.test(path)
  )
    return <Welcome key={user.userId} edit={edit} en={en} />
  return <>{children}</>
}
export function VisibilityNotice({ en }: { en: boolean }) {
  const user = useAuthStore((s) => s.user)
  if (user?.isVerified !== false || user.invisibleMode) return null
  return (
    <Copy kind="notice">
      {en
        ? "Verify your email in Profile to activate your radar."
        : "Verificá tu correo en Perfil para activar el radar."}
    </Copy>
  )
}
export function LocationPrompt({ en, agenda }: { en: boolean; agenda: () => void }) {
  const status = usePresence((s) => s.status)
  const states: Record<string, string> = {
    pending: en
      ? "Allow location in the foreground to see people, signals and events nearby."
      : "Usá tu ubicación en primer plano para ver personas, señales y eventos cercanos.",
    loading: en ? "Getting location…" : "Buscando ubicación…",
    denied: en ? "Permission denied" : "Permiso denegado",
    verification: en
      ? "Verify your email in Profile to activate your radar."
      : "Verificá el correo en Perfil para activar el radar.",
    blocked: en
      ? "Enable location in device or browser settings."
      : "Habilitá la ubicación desde Ajustes del dispositivo o navegador.",
    timeout: en ? "Location timed out" : "La ubicación está demorando.",
  }
  return (
    <Stack panel>
      <Copy kind="muted">{states[status] ?? (en ? "GPS unavailable" : "GPS no disponible")}</Copy>
      <Stack row>
        <Action
          disabled={status === "loading"}
          primary
          label={
            status === "pending"
              ? en
                ? "Enable location"
                : "Activar ubicación"
              : en
              ? "Retry"
              : "Reintentar"
          }
          onPress={activate}
        />
        <Action label={en ? "View calendar" : "Ver agenda"} onPress={agenda} />
      </Stack>
    </Stack>
  )
}
export function AccountSettings({ en, notify }: { en: boolean; notify: () => Promise<unknown> }) {
  const { pending, resend, resendStatus, refresh } = useEmailVerification()
  const { isVisible, toggleVisibility, visibilityUpdating } = useAuthStore()
  useEffect(() => {
    void refresh()
  }, [refresh])
  return (
    <Stack panel>
      <Copy>
        {pending
          ? en
            ? "Email not verified"
            : "Correo pendiente de verificación"
          : en
          ? "Email verified"
          : "Correo verificado"}
      </Copy>
      {pending && (
        <Action
          label={
            resendStatus === "success"
              ? en
                ? "Sent"
                : "Enviado"
              : resendStatus === "error"
              ? en
                ? "Retry"
                : "Reintentar"
              : en
              ? "Resend verification"
              : "Reenviar verificación"
          }
          disabled={resendStatus === "sending"}
          onPress={resend}
        />
      )}
      <Action
        label={en ? "Enable notifications" : "Activar notificaciones"}
        onPress={() => void notify().catch(() => {})}
      />
      <Action
        label={en ? "Visible on radar" : "Visible en el radar"}
        selected={isVisible}
        disabled={visibilityUpdating}
        onPress={toggleVisibility}
      />
    </Stack>
  )
}
function Welcome({ en, edit }: { en: boolean; edit: () => void }) {
  const { user, profile, refreshProfile, isVisible, token } = useAuthStore()
  const [step, set] = useState(user?.displayName?.trim() ? 2 : 1)
  const [name, write] = useState(user?.displayName || user?.firstName || "")
  const [busy, wait] = useState(false),
    [error, say] = useState("")
  async function next(gps = false) {
    if (busy) return
    wait(true)
    say("")
    try {
      if (step === 1) {
        if (!name.trim()) return
        await profileService.updateMyProfile({ User: { displayName: name.trim() } })
        await refreshProfile()
        set(2)
      } else {
        if (gps && isVisible) await activate()
        if (useAuthStore.getState().token !== token) return
        await userService.completeOnboarding()
        await refreshProfile()
        if (!useAuthStore.getState().user?.onboardingCompletedAt) throw Error()
      }
    } catch (err) {
      say(failure(err, en))
    } finally {
      wait(false)
    }
  }
  return (
    <Frame header={<Copy kind="accent">Radar · {step}/2</Copy>}>
      <Stack>
        {step === 1 ? (
          <>
            <Copy kind="title">{en ? "How others see you" : "Así te van a ver"}</Copy>
            <ProfilePreview
              name={name.trim()}
              profile={profile}
              interests={profile?.interests?.map((i) => interestLabel(i, en)) ?? []}
              en={en}
            />
            <Field label={en ? "Public nickname" : "Apodo público"} value={name} change={write} />
            <Action
              label={
                en
                  ? "Edit photo, bio, age, interests and privacy"
                  : "Editar foto, biografía, edad, intereses y privacidad"
              }
              onPress={edit}
            />
            <Action
              primary
              label={en ? "Confirm nickname" : "Confirmar apodo"}
              disabled={!name.trim() || busy}
              onPress={() => next()}
            />
          </>
        ) : (
          <>
            <Copy kind="title">{en ? "Activate your radar" : "Activá tu radar"}</Copy>
            <Copy>
              {en
                ? "Find people, signals and events nearby. Your location updates in the foreground. Other people see approximate distance only. You can browse by city without GPS."
                : "Descubrí personas, señales y eventos cercanos. Tu ubicación se actualiza en primer plano. Los demás ven una distancia aproximada. Podés explorar por ciudad sin GPS."}
            </Copy>
            {isVisible ? (
              <Action
                primary
                disabled={busy}
                label={en ? "Enable location" : "Activar ubicación"}
                onPress={() => next(true)}
              />
            ) : (
              <Copy>
                {en
                  ? "You can enable visibility later in Profile"
                  : "Podés activar la visibilidad más tarde en Perfil"}
              </Copy>
            )}
            <Action disabled={busy} label={en ? "Not now" : "Ahora no"} onPress={() => next()} />
          </>
        )}
        {!!error && <Copy kind="notice">{error}</Copy>}
      </Stack>
    </Frame>
  )
}
export function Recovery({ en, token, go }: { en: boolean; token?: string; go: (path: string) => void }) {
  const reset = token !== undefined
  const [value, write] = useState(""),
    [repeat, confirm] = useState(""),
    [status, set] = useState(""),
    [busy, wait] = useState(false)
  const done = status === "done"
  async function submit() {
    if (busy) return
    wait(true)
    try {
      if (reset) {
        if (!token) return set("expired")
        if (value.length < 6 || value !== repeat) return set("invalid")
        await authService.resetPassword(token, value)
        useAuthStore.getState().logout()
      } else await authService.forgotPassword(value.trim())
      write("")
      confirm("")
      set("done")
    } catch (error) {
      const code = (error as { response?: { status: number } })?.response?.status
      set(reset && [400, 401, 404, 409, 410, 422].includes(code ?? 0) ? "expired" : "error")
    } finally {
      wait(false)
    }
  }
  return (
    <Frame header={<Copy kind="heading">Radar</Copy>}>
      <Stack panel>
        <Copy kind="heading">
          {reset
            ? en
              ? "New password"
              : "Nueva contraseña"
            : en
            ? "Forgot my password"
            : "Olvidé mi contraseña"}
        </Copy>
        {done ? (
          <Copy kind="accent">
            {reset
              ? en
                ? "Password updated"
                : "Contraseña actualizada"
              : en
              ? "If the account exists, you’ll receive a link valid for 30 minutes."
              : "Si la cuenta existe, vas a recibir un enlace válido por 30 minutos."}
          </Copy>
        ) : status === "expired" || (reset && !token) ? (
          <>
            <Copy kind="notice">{en ? "Link used or expired" : "Enlace usado o vencido"}</Copy>
            <Action
              label={en ? "Request another link" : "Solicitar otro enlace"}
              onPress={() => go("/forgot-password")}
            />
          </>
        ) : (
          <>
            <Field
              type={reset ? "password" : "email"}
              label={reset ? (en ? "Password" : "Contraseña") : "Email"}
              value={value}
              change={write}
            />
            {reset && (
              <Field
                type="password"
                label={en ? "Confirm password" : "Confirmá tu contraseña"}
                value={repeat}
                change={confirm}
              />
            )}
            {status === "invalid" && (
              <Copy kind="notice">
                {en
                  ? "Passwords must match and have at least 6 characters."
                  : "Las contraseñas deben coincidir y tener al menos 6 caracteres."}
              </Copy>
            )}
            {status === "error" && (
              <Copy kind="notice">{en ? "Try again later" : "Volvé a intentar más tarde"}</Copy>
            )}
            <Action
              primary
              disabled={!value.trim() || busy}
              onPress={submit}
              label={
                reset ? (en ? "Save password" : "Guardar contraseña") : en ? "Send link" : "Enviar enlace"
              }
            />
          </>
        )}
        <Action label={en ? "Back to login" : "Volver al ingreso"} onPress={() => go("/login")} />
      </Stack>
    </Frame>
  )
}
