"use client"

import { showFeedback } from "@radar/features/notifications/use-feedback-store"
import { radarRegistrationUrl, useRadarInvite } from "@radar/features/radar/use-radar-invite"
import { DialogPresence, FeedbackDialog } from "../feedback/dialog"
import type { RadarInviteCopy } from "./radar-invite-copy"

export function RadarInvite({ active, eventsRevision, locale, labels }: {
  active: boolean
  eventsRevision: number
  locale: string
  labels: RadarInviteCopy
}) {
  const invite = useRadarInvite(active, eventsRevision)

  async function share() {
    const url = new URL(radarRegistrationUrl)
    if (locale === "en") url.pathname = "/en/register"
    const data = { title: labels.shareTitle, text: labels.shareMessage, url: url.href }
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data)
        return true
      } catch (error) {
        if ((error as { name?: string }).name === "AbortError") return false
      }
    }
    await navigator.clipboard.writeText(url.href)
    showFeedback(labels.copied, "success")
    return true
  }

  return (
    <DialogPresence>
      {invite.visible && (
        <FeedbackDialog
          label={labels.title}
          onClose={() => void invite.dismiss()}
          overlayClass="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-5"
          panelClass="w-full max-w-sm rounded-2xl border border-[#00FFB3]/30 bg-[#1A1A1A] p-6 text-white"
        >
          <h2 className="text-lg font-semibold text-[#1DE3F2]">{labels.title}</h2>
          <p className="my-4 text-sm text-white/80">{labels.body}</p>
          {invite.error && <p role="alert" className="mb-3 text-sm text-[#FF85AC]">{labels.error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" disabled={invite.busy} onClick={() => void invite.dismiss()} className="rounded-full border border-white/30 px-4 py-2">
              {labels.cancel}
            </button>
            <button type="button" disabled={invite.busy} onClick={() => void invite.dismiss(share)} className="rounded-full bg-[#00FFB3] px-4 py-2 font-semibold text-black">
              {labels.invite}
            </button>
          </div>
        </FeedbackDialog>
      )}
    </DialogPresence>
  )
}
