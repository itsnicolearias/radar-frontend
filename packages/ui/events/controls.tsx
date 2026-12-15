"use client"
import { useLayoutEffect, useRef } from "react"
import { Users, CalendarDays } from "lucide-react"
import type { ActionProps, FieldProps, StackProps, CopyProps, FrameProps } from "./controls.types"
export function Action({ label, onPress, selected, expanded, primary, danger, disabled }: ActionProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled}
      aria-pressed={selected}
      aria-expanded={expanded}
      className={
        "rounded-full min-h-10 px-4 py-2 font-semibold text-sm disabled:opacity-60 border transition hover:brightness-125 " +
        (primary || selected
          ? "bg-[#00FFB3] border-[#00FFB3] text-black"
          : danger
          ? "text-rose-300 border-rose-400/40"
          : "border-white/15 bg-[#191919] text-white")
      }
    >
      {label}
    </button>
  )
}
export function Field({ label, value, change, type = "text", placeholder }: FieldProps) {
  return (
    <label className="grid gap-1 text-sm text-zinc-300 flex-1 min-w-36">
      {label}
      <input
        className="min-w-0 w-full rounded-xl bg-[#191919] p-3 border border-white/15 text-white text-base [color-scheme:dark]"
        type={type}
        autoComplete={type === "password" ? "new-password" : "off"}
        value={value}
        placeholder={placeholder}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  )
}
export function Stack({ children, row, panel, grid }: StackProps) {
  return (
    <div
      className={
        (grid
          ? "grid md:grid-cols-2 xl:grid-cols-3 gap-5 items-start"
          : row
          ? "flex gap-2 flex-wrap items-center"
          : "flex flex-col gap-3") +
        (panel ? " bg-[#101010] border border-white/10 p-4 sm:p-5 rounded-3xl" : "") +
        " min-w-0 wrap-anywhere"
      }
    >
      {children}
    </div>
  )
}
export function Copy({ children, kind }: CopyProps) {
  if (kind === "title") return <h1 className="text-2xl font-bold tracking-tight">{children}</h1>
  if (kind === "heading") return <h2 className="text-xl font-bold leading-snug">{children}</h2>
  return (
    <p
      role={kind === "notice" ? "status" : undefined}
      className={
        "whitespace-pre-line " +
        (kind === "accent"
          ? "text-[#00FFB3] font-semibold"
          : kind === "plan"
          ? "text-[#FF9F43] font-semibold"
          : kind === "event"
          ? "text-[#ff568e] font-semibold"
          : kind === "notice"
          ? "text-amber-200"
          : kind === "muted"
          ? "text-sm text-zinc-300"
          : "text-white")
      }
    >
      {children}
    </p>
  )
}
export function Frame({ children, header, footer, offset, remember }: FrameProps) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollTop = offset ?? 0
  }, [])
  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-black text-white">
      <header className="border-b border-white/10 px-4 py-3 shrink-0">
        <div className="max-w-6xl mx-auto">{header}</div>
      </header>
      <main
        ref={ref}
        onScroll={(e) => remember?.(e.currentTarget.scrollTop)}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain"
      >
        <div className={"mx-auto px-4 py-5 pb-12 " + (footer ? "max-w-6xl" : "max-w-xl")}>{children}</div>
      </main>
      <div className="shrink-0 pb-[env(safe-area-inset-bottom)]">{footer}</div>
    </div>
  )
}
export function Cover({ plan, category }: { plan: boolean; category: string }) {
  const Icon = plan ? Users : CalendarDays
  return (
    <div
      className={
        "relative flex items-center gap-3 overflow-hidden rounded-2xl p-5 uppercase tracking-widest text-xs font-bold " +
        (plan
          ? "text-[#FF9F43] bg-gradient-to-br from-[#411f0a] to-[#1c140d]"
          : "text-[#ff568e] bg-gradient-to-br from-[#490921] to-[#1c0d17]")
      }
    >
      <Icon size={30} />
      {category}
      <Icon aria-hidden className="absolute right-1 rotate-12 opacity-10" size={100} />
    </div>
  )
}
export const openUrl = (url: string) => window.location.assign(url)
export async function shareActivity(data: ShareData) {
  if (navigator.share) {
    await navigator.share(data)
    return false
  }
  await navigator.clipboard.writeText([data.title, data.text, data.url].join("\n"))
  return true
}

export function ParticipantPhoto({ url }: { url: string }) {
  return <img src={url} referrerPolicy="no-referrer" alt="" className="rounded-full w-9 h-9 object-cover" />
}
