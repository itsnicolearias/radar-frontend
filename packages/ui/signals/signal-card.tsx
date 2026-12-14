import { Radio } from "lucide-react"
import { useTranslations } from "next-intl"
import type { IRadarSignal } from "@radar/types"
import { signalStyle as s } from "../radar/radar-motion"
import type { SignalViewFeedback } from "./signal-view-feedback"

export function SignalCard({ signal, feedback }: { signal: IRadarSignal; feedback?: SignalViewFeedback }) {
  const t = useTranslations("chatPage.distance")
  const minutes = Math.floor((Date.now() - new Date(signal.createdAt).getTime()) / 60000)
  const hours = Math.floor(minutes / 60)
  const age = minutes < 1 ? t("now") : minutes < 60 ? t("agoMinutes", { count: minutes })
    : hours < 24 ? t("agoHours", { count: hours }) : hours < 48 ? t("yesterday") : t("agoDays", { count: Math.floor(hours / 24) })
  const active = !feedback?.unavailable

  return (
    <div className="rounded-2xl border p-4 text-center"
      style={{ backgroundColor: active ? s.card : "#1A1A1A", borderColor: active ? s.wave : "#444" }}>
      <div className="flex items-center justify-center gap-2 font-semibold" style={{ color: active ? "#fff" : "#aaa" }}>
        {active && <Radio aria-hidden="true" size={18} color={s.violet} className="shrink-0" />}
        <span className="wrap-anywhere">{signal.note}</span>
      </div>
      <p className="mt-1 text-xs text-white/60">{age}</p>
      {feedback?.text && <p role="status" className="mt-1 text-xs text-white/75">{feedback.text}</p>}
      {feedback?.retry && <button type="button" onClick={feedback.retry} className="mt-2 text-sm text-white underline">{feedback.retryLabel}</button>}
    </div>
  )
}
