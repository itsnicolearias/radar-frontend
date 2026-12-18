"use client"
import { useState, useEffect, useRef, type ReactNode } from "react"
import { useAuthStore } from "@radar/features/auth/use-auth-store"
import { useNickname, validNickname } from "@radar/features/auth/nickname"
import { visibilityNotice, locationHelp } from "../legal"
import { usePresence, readPosition, activationBlock } from "@radar/features/geolocation/presence"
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
  const { token, user, hydrated, welcomePending } = useAuthStore()
  const privateRoute = /^\/(radar|profile|chats|events\/create)(\/|$|\?)/.test(path)
  useEffect(() => {
    if (hydrated && !token && privateRoute) replace("/login?next=" + encodeURIComponent(destination(path)))
  }, [token, hydrated, privateRoute, path])
  if (privateRoute && (!hydrated || !token)) return null
  if (
    token &&
    user?.userId &&
    (user.onboardingCompletedAt === null || !user.displayName?.trim()) &&
    ((privateRoute && !path.startsWith("/profile")) || (welcomePending && /^\/events\/[^/]+$/.test(path)))
  )
    return <Welcome key={user.userId} edit={edit} en={en} />
  return <>{children}</>
}
function locationError(status: string, en: boolean) {
  const messages: Record<string, string> = {
    pending: "",
    granted: "",
    loading: en ? "Getting location…" : "Buscando ubicación…",
    denied: en ? "Permission denied." : "Permiso denegado.",
    verification: en
      ? "Verify your email in Profile to activate your radar."
      : "Verificá tu correo en Perfil para activar el radar.",
    invisible: en
      ? "Invisible mode is on. Change it in Profile."
      : "Tenés el modo invisible activado. Podés cambiarlo en Perfil.",
    blocked: en
      ? "Enable location in device or browser settings."
      : "Habilitá la ubicación desde Ajustes del dispositivo o navegador.",
    timeout: en ? "Location timed out." : "Se agotó el tiempo para obtener tu ubicación.",
  }
  return messages[status] ?? (en ? "Could not update your location." : "No se pudo actualizar tu ubicación.")
}

function Activation({
  en,
  profile,
  busy,
  run,
}: {
  en: boolean
  profile: () => void
  busy: boolean
  run: () => void
}) {
  const status = usePresence((s) => s.status)
  const { user, visibilityUpdating } = useAuthStore()
  const block = activationBlock(user)
  const message = locationError(block ?? status, en)
  return (
    <>
      <Copy kind="heading">{en ? "Do you want to appear on Radar?" : "¿Querés aparecer en Radar?"}</Copy>
      <Copy>{visibilityNotice(en)}</Copy>
      {!!message && <Copy kind="notice">{message}</Copy>}
      <Action
        primary
        disabled={busy || status === "loading" || visibilityUpdating}
        label={
          block
            ? en
              ? "Go to Profile"
              : "Ir a Perfil"
            : message
            ? en
              ? "Retry"
              : "Reintentar"
            : en
            ? "Activate my radar"
            : "Activar mi radar"
        }
        onPress={block ? profile : run}
      />
    </>
  )
}

export function LocationPrompt({
  en,
  agenda,
  profile,
}: {
  en: boolean
  agenda: () => void
  profile: () => void
}) {
  const user = useAuthStore((state) => state.user)
  return (
    <Stack panel>
      <Activation en={en} profile={profile} busy={false} run={() => void readPosition(true)} />
      <Stack row>
        <Action label={en ? "View calendar" : "Ver agenda"} onPress={agenda} />
        {!activationBlock(user) && (
          <Action label={en ? "Privacy in Profile" : "Privacidad en Perfil"} onPress={profile} />
        )}
      </Stack>
    </Stack>
  )
}
export function AccountSettings({ en, notify }: { en: boolean; notify: () => Promise<unknown> }) {
  const { pending, required, resend, resendStatus, refresh } = useEmailVerification()
  const { user, token, isVisible, toggleVisibility, visibilityUpdating } = useAuthStore()
  const [failed, setFailed] = useState(false)
  async function changeVisibility() {
    setFailed(false)
    await toggleVisibility()
    const current = useAuthStore.getState()
    if (current.token === token) setFailed(current.isVisible === isVisible)
  }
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
      <Copy kind="heading">{en ? "Radar visibility" : "Visibilidad en Radar"}</Copy>
      <Copy>{visibilityNotice(en)}</Copy>
      <Copy kind="muted">{locationHelp(en)}</Copy>
      {pending && required && <Copy kind="notice">{locationError("verification", en)}</Copy>}
      {!user?.displayName?.trim() && !isVisible && (
        <Copy kind="muted">
          {en
            ? "Save your nickname before making your profile visible."
            : "Guardá tu apodo antes de hacer visible tu perfil."}
        </Copy>
      )}
      {failed && !(pending && required) && (
        <Copy kind="notice">
          {en
            ? "Could not change visibility. Try again."
            : "No se pudo cambiar la visibilidad. Volvé a intentarlo."}
        </Copy>
      )}
      <Action
        label={
          isVisible
            ? en
              ? "Turn on invisible mode"
              : "Activar modo invisible"
            : en
            ? "Make my profile visible"
            : "Hacer visible mi perfil"
        }
        disabled={visibilityUpdating || (!isVisible && (!user?.displayName?.trim() || (pending && required)))}
        onPress={changeVisibility}
      />
    </Stack>
  )
}
function Welcome({ en, edit }: { en: boolean; edit: () => void }) {
  const { user, profile, refreshProfile, dismissWelcome, token } = useAuthStore()
  const [step, set] = useState(user?.displayName?.trim() ? 2 : 1)
  const [name, write] = useNickname(user)
  const lock = useRef(false)
  const { refresh } = useEmailVerification()
  useEffect(() => {
    void refresh()
  }, [refresh])
  const [busy, wait] = useState(false),
    [error, say] = useState("")
  async function next(gps = false) {
    if (lock.current) return
    lock.current = true
    wait(true)
    say("")
    try {
      if (step === 1) {
        if (!validNickname(name)) return
        await profileService.updateMyProfile({ User: { displayName: name.trim() } })
        if (useAuthStore.getState().token !== token) return
        await refreshProfile()
        const current = useAuthStore.getState()
        if (current.token !== token) return
        if (!current.user?.displayName?.trim()) throw Error()
        if (current.user.onboardingCompletedAt) dismissWelcome()
        else set(2)
      } else {
        if (gps && !(await readPosition(true))) return
        if (useAuthStore.getState().token !== token) return
        await userService.completeOnboarding()
        if (useAuthStore.getState().token !== token) return
        await refreshProfile()
        if (useAuthStore.getState().token !== token) return
        if (!useAuthStore.getState().user?.onboardingCompletedAt) throw Error()
        dismissWelcome()
      }
    } catch (err) {
      say(failure(err, en))
    } finally {
      lock.current = false
      wait(false)
    }
  }
  return (
    <Frame header={<Copy kind="accent">Radar · {step}/2</Copy>}>
      <Stack>
        {step === 1 ? (
          <>
            <Copy kind="title">{en ? "How others see you" : "Así te van a ver"}</Copy>
            <Copy>
              {en
                ? "We suggest a nickname so you can use Radar without sharing your real name. Edit it now or later in Profile."
                : "Te sugerimos un apodo para que puedas usar Radar sin poner tu nombre real. Podés editarlo ahora o cambiarlo después desde Perfil."}
            </Copy>
            <ProfilePreview
              name={name.trim()}
              profile={profile}
              interests={profile?.interests?.map((i) => interestLabel(i, en)) ?? []}
              en={en}
            />
            <Field label={en ? "Public nickname" : "Apodo público"} value={name} change={write} />
            {!validNickname(name) && (
              <Copy kind="notice">
                {en ? "Enter 1 to 50 characters." : "Ingresá entre 1 y 50 caracteres."}
              </Copy>
            )}
            <Action
              disabled={busy}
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
              disabled={!validNickname(name) || busy}
              onPress={() => next()}
            />
          </>
        ) : (
          <>
            <Activation en={en} profile={edit} busy={busy} run={() => next(true)} />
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
