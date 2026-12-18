"use client"

import Script from "next/script"
import { useLocale } from "next-intl"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { Button, Input } from "@radar/ui"
import { useGoogleAuth } from "@radar/features/auth/use-google-auth"

const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()

interface GoogleIdentity {
  initialize(config: {
    client_id: string
    ux_mode: "popup"
    auto_select: false
    callback: (result: { credential?: string }) => void
  }): void
  renderButton(container: HTMLElement, options: {
    type: "standard"
    text: "continue_with"
    theme: "outline"
    size: "large"
    shape: "pill"
    locale: string
    width: number
    click_listener: () => void
  }): void
}

function GoogleButton({ locale, onCredential, onCancel, unavailable, loading, popup, cancel }: {
  locale: string
  onCredential: (token: string) => void
  onCancel: () => void
  unavailable: string
  loading: string
  popup: string
  cancel: string
}) {
  const container = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const callbacks = useRef({ onCredential, onCancel })

  useEffect(() => {
    callbacks.current = { onCredential, onCancel }
  }, [onCredential, onCancel])

  useEffect(() => {
    if (ready || failed) return
    const timeout = setTimeout(() => setFailed(true), 15000)
    return () => clearTimeout(timeout)
  }, [ready, failed])

  useEffect(() => {
    const target = container.current
    if (!ready || !target || !clientId) return
    const sdk = (window as Window & { google?: { accounts?: { id?: GoogleIdentity } } }).google?.accounts?.id
    if (!sdk) return setFailed(true)
    let active = true
    let requested = false
    let width = 0
    function render() {
      if (!target || !sdk || !active) return
      const next = Math.min(400, target.clientWidth)
      if (next === width || !next) return
      width = next
      target.replaceChildren()
      sdk.renderButton(target, {
        type: "standard", text: "continue_with", theme: "outline", size: "large",
        shape: "pill", locale, width, click_listener: () => {
          requested = true
          setWaiting(true)
        },
      })
    }
    const observer = new ResizeObserver(render)
    try {
      sdk.initialize({
        client_id: clientId, ux_mode: "popup", auto_select: false,
        callback: ({ credential }) => {
          if (!active || !requested) return
          requested = false
          setWaiting(false)
          if (credential) callbacks.current.onCredential(credential)
          else callbacks.current.onCancel()
        },
      })
      render()
      observer.observe(target)
    } catch {
      setFailed(true)
    }
    return () => {
      active = false
      observer.disconnect()
      target.replaceChildren()
    }
  }, [locale, ready])

  if (failed) return <p role="alert" className="text-center text-sm text-[#C5C5C5]">{unavailable}</p>
  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" onReady={() => setReady(true)} onError={() => setFailed(true)} />
      {!ready && <p role="status" className="text-center">{loading}</p>}
      <div className="mx-auto w-full max-w-[400px]" ref={container} />
      {waiting && (
        <div className="text-center text-sm text-[#C5C5C5]">
          <p role="status">{popup}</p>
          <button type="button" className="min-h-11 text-[#00FFB3] underline" onClick={onCancel}>{cancel}</button>
        </div>
      )}
    </>
  )
}

export function GoogleAuth({ children, disabled, next }: { children: ReactNode; disabled: boolean; next: string }) {
  const locale = useLocale()
  const router = useRouter()
  const auth = useGoogleAuth(locale, () => router.replace(`/${locale}${next}`))
  const { labels, registration, link, busy } = auth
  // GIS has no reliable popup-close event. Cancel explicitly and invalidate its old callback.
  const [attempt, setAttempt] = useState(0)
  if (!clientId) return children

  function cancel() {
    setAttempt((value) => value + 1)
    auth.cancel()
  }

  return (
    <>
      <div className="space-y-4 text-white" inert={disabled} aria-busy={busy}>
        {busy ? <p role="status" className="text-center">{labels.loading}</p> : link || registration ? (
          <form className="space-y-4 rounded-2xl border border-[#00FFB3]/30 bg-[#0D0D0D] p-5"
            onSubmit={(event) => { event.preventDefault(); void auth.submit() }}>
            {link && (
              <>
                <p>{labels.link}</p>
                <p className="break-all text-sm text-[#C5C5C5]">{link.email}</p>
                <label className="block space-y-2">
                  <span>{labels.password}</span>
                  <Input className="h-12" type="password" maxLength={1024} autoComplete="current-password" required autoFocus
                    value={auth.password} onChange={(event) => auth.setPassword(event.target.value)} />
                </label>
              </>
            )}
            {registration && (
              <>
                <h2 className="text-lg font-semibold">{labels.register}</h2>
                {registration.missingFields.map((field) => (
                  <label key={field} className="block space-y-2">
                    <span>{labels[field]}</span>
                    <Input className="h-12" required maxLength={100} autoComplete={field === "firstName" ? "given-name" : "family-name"}
                      value={auth.names[field]} onChange={(e) => auth.setNames({ ...auth.names, [field]: e.target.value })} />
                  </label>
                ))}
                <label className="flex items-start gap-3 text-sm leading-relaxed text-[#C5C5C5]">
                  <input type="checkbox" required className="mt-1 size-4 shrink-0 accent-[#00FFB3]"
                    checked={auth.accepted} onChange={(e) => auth.setAccepted(e.target.checked)} />
                  <span>{labels.accept}{" "}
                    <a className="text-[#00FFB3] underline" href={`/${locale}/terms-conditions`} target="_blank" rel="noopener noreferrer">{labels.terms}</a>
                    {" "}{labels.and}{" "}
                    <a className="text-[#00FFB3] underline" href={`/${locale}/privacy-policy`} target="_blank" rel="noopener noreferrer">{labels.privacy}</a>
                  </span>
                </label>
              </>
            )}
            <Button className="h-12 w-full rounded-2xl bg-[#00FFB3] font-semibold text-black" type="submit" disabled={!auth.ready}>
              {link ? labels.confirmLink : labels.create}
            </Button>
            <button className="min-h-11 w-full text-[#C5C5C5] underline" type="button" onClick={cancel}>{labels.cancel}</button>
          </form>
        ) : (
          <GoogleButton key={attempt} locale={locale} {...labels} onCancel={cancel}
            onCredential={(token) => { if (!disabled) void auth.submit(async () => token) }} />
        )}
        {auth.message && <p role="status" className="text-center text-sm text-[#C5C5C5]">{auth.message}</p>}
        {!registration && !link && (
          <div className="flex items-center gap-4 text-sm text-[#C5C5C5]">
            <hr className="flex-1 border-white/20" />{labels.or}<hr className="flex-1 border-white/20" />
          </div>
        )}
      </div>
      <div hidden={!!link || !!registration} inert={busy}>{children}</div>
    </>
  )
}
