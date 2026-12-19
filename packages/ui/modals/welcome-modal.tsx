"use client"

import type React from "react"
import { useWelcomeNickname } from "@radar/features/auth/use-welcome-nickname"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { X, Mail, User, Sparkles } from "lucide-react"
import { useUIStore } from "@radar/features"
import { useIsPresent } from "framer-motion"
import { FeedbackDialog } from "../feedback/dialog"

function ModalPortal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  const modalRoot = typeof document !== "undefined" ? document.getElementById("modal-root") : null
  if (!modalRoot) return null

  return createPortal(children, modalRoot)
}

interface WelcomeModalProps {
  isOpen: boolean
  onClose: () => void
  locale: string
  emailPending: boolean
  onResend: () => void
  isResending: boolean
  resendMessage?: string
  labels?: {
    title: string
    emailTitle: string
    emailDescription: string
    resendEmail: string
    nicknameTitle: string
    nicknameDescription: string
    confirmButton: string
  }
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  isOpen,
  onClose,
  locale,
  emailPending,
  onResend,
  isResending,
  resendMessage,
  labels,
}) => {
  const present = useIsPresent()
  const { openModal, closeModal } = useUIStore()
  const form = useWelcomeNickname(locale, onClose)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (form.fieldError && !form.busy) input.current?.focus()
  }, [form.fieldError, form.busy])
  const copy = {
    title: labels?.title ?? "",
    emailTitle: labels?.emailTitle ?? "",
    emailDescription: labels?.emailDescription ?? "",
    resendEmail: labels?.resendEmail ?? "",
    nicknameTitle: labels?.nicknameTitle ?? "",
    nicknameDescription: labels?.nicknameDescription ?? "",
    confirmButton: labels?.confirmButton ?? "",
  }

  useEffect(() => {
    if (!present || !isOpen) return
    document.body.style.overflow = "hidden"
    openModal()
    return () => {
      document.body.style.overflow = ""
      closeModal()
    }
  }, [openModal, closeModal, present, isOpen])

  if (!isOpen) return null

  return (
    <ModalPortal>
      <FeedbackDialog onClose={form.close} label={copy.title} dismissOnBackdrop
        overlayClass="fixed inset-0 bg-black/90 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
        panelClass={`relative max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain bg-gradient-to-br from-[#0A0E12] to-[#0F2B33] rounded-3xl w-full border border-[#00FFB3]/30 ${form.enabled ? "max-w-[390px] px-[21px] pt-7 pb-5 max-[370px]:p-3.5" : "max-w-md p-8"}`}
      >
          <button
            type="button" aria-label={form.copy.close} onClick={form.close}
            className="absolute top-3 right-3 w-10 h-10 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-black/50 transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>

          <div className="flex flex-col items-center text-center">
            <div className="size-[76px] max-[370px]:size-14 rounded-full bg-gradient-to-br from-[#00FFB3] to-[#1DE3F2] flex items-center justify-center mb-4">
              <Sparkles className="w-10 h-10 text-black" />
            </div>

            <h2 className="text-2xl tracking-tight font-bold text-white mb-5 max-[370px]:text-xl max-[370px]:mb-3">{copy.title}</h2>

            <div className="w-full space-y-4 mb-6 max-[370px]:mb-4">
              {emailPending && (
                <div className="flex items-start gap-4 p-4 max-[370px]:gap-2 max-[370px]:p-3 bg-[#1A1A1A]/50 rounded-xl border border-[#00FFB3]/20">
                  <div className="w-10 h-10 rounded-full bg-[#00FFB3]/20 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5 text-[#00FFB3]" />
                  </div>
                  <div className="flex-1 text-left">
                    <h3 className="text-white font-semibold mb-1">{copy.emailTitle}</h3>
                    <p className="text-sm text-[#C5C5C5]">{copy.emailDescription}</p>
                    <button type="button" onClick={onResend} disabled={isResending}
                      className="mt-3 text-sm font-semibold text-[#00FFB3] underline disabled:opacity-50">
                      {copy.resendEmail}
                    </button>
                    {resendMessage && <p role="status" className="mt-2 text-sm text-[#C5C5C5]">{resendMessage}</p>}
                  </div>
                </div>
              )}

              {form.enabled ? (
                <div className="rounded-2xl border border-[#00FFB3]/25 bg-[#101b20]/90 p-4 text-left max-[370px]:p-3">
                  <label htmlFor="welcome-nickname" className="flex items-center gap-2.5 font-bold text-white">
                    <span className="grid size-[30px] place-items-center rounded-full bg-[#00FFB3]/10">
                      <User aria-hidden size={18} color="#00FFB3" />
                    </span>
                    {form.copy.title}
                  </label>
                  <p id="nickname-help" className="mt-1.5 mb-2.5 text-balance text-sm leading-[19px] text-[#c2d1ce]">
                    {form.copy.description}
                  </p>
                  <input ref={input} id="welcome-nickname" value={form.value} autoComplete="off"
                    autoCapitalize="none" spellCheck={false} readOnly={form.busy || form.saved}
                    aria-invalid={form.fieldError} aria-describedby="nickname-help nickname-error"
                    onChange={(event) => form.change(event.target.value)}
                    onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault() }}
                    className="h-[46px] w-full rounded-[10px] border border-[#00FFB3]/45 bg-[#041113] px-3 text-base text-white focus-visible:outline-2 focus-visible:outline-[#00FFB3]"
                  />
                  <p role="alert" id="nickname-error" className="mt-2 text-sm text-[#ffb6bc] empty:hidden">{form.error}</p>
                  <div className="mt-2 text-[13px] leading-[17px] text-[#c2d1ce]">
                    {form.eligible ? (
                      <>
                        <p>{form.copy.notice}</p>
                        <a className="mt-1 inline-block font-bold text-[#00FFB3] hover:underline"
                          href={`/${locale}/privacy-policy`} target="_blank" rel="noopener noreferrer">
                          {form.copy.privacy}
                        </a>
                      </>
                    ) : form.status}
                  </div>
                </div>
              ) : form.needsName && (
                <div className="flex items-start gap-4 p-4 max-[370px]:gap-2 max-[370px]:p-3 bg-[#1A1A1A]/50 rounded-xl border border-[#00FFB3]/20">
                  <div className="w-10 h-10 rounded-full bg-[#00FFB3]/20 flex items-center justify-center shrink-0">
                    <User className="w-5 h-5 text-[#00FFB3]" />
                  </div>
                  <div className="flex-1 text-left">
                    <h3 className="text-white font-semibold mb-1">{copy.nicknameTitle}</h3>
                    <p className="text-sm text-[#C5C5C5]">{copy.nicknameDescription}</p>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button" aria-disabled={form.busy} aria-busy={form.busy}
              onClick={() => void form.submit(form.eligible)}
              className="w-full min-h-[52px] px-2 py-2 aria-disabled:opacity-60 max-[370px]:text-sm rounded-full bg-gradient-to-r from-[#00FFB3] to-[#1DE3F2] text-black font-bold hover:shadow-lg transition-all duration-300 shadow-[#00FFB3]/30"
            >
              {form.enabled ? (form.eligible ? form.primary : form.secondary) : copy.confirmButton}
            </button>
            {form.eligible && (
              <button type="button" aria-disabled={form.busy} onClick={() => void form.submit(false)}
                className="mt-2 min-h-11 w-full rounded-full text-[15px] font-bold text-white hover:underline aria-disabled:opacity-60">
                {form.secondary}
              </button>
            )}
          </div>
      </FeedbackDialog>
    </ModalPortal>
  )
}
