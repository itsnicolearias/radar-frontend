"use client"

import { useState } from "react"
import { ExternalLink } from "lucide-react"
import type { eventPresentation } from "./event-presentation"

export function EventSourceBadge({ label }: { label?: string }) {
  if (!label) return null
  return <span className="inline-flex w-fit rounded-full border border-white/20 px-3 py-1 text-xs font-medium text-[#C5C5C5]">{label}</span>
}

export function EventMetadata({ fields }: Pick<ReturnType<typeof eventPresentation>, "fields">) {
  return (
    <div className="space-y-1 text-sm text-[#C5C5C5]">
      {fields.map(({ key, label, value, href }) => (
        <p key={key} className="wrap-anywhere">
          {key !== "tickets" && <strong>{label} · </strong>}
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" onClick={(event) => event.stopPropagation()}
              className="inline-flex items-center gap-1 text-[#00FFB3] underline underline-offset-2">
              {value} <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
            </a>
          ) : value}
        </p>
      ))}
    </div>
  )
}

export function EventMedia({ title, url }: { title: string; url?: string }) {
  const [failedUrl, setFailedUrl] = useState<string>()

  return (
    <div className="aspect-video overflow-hidden rounded-xl border border-[#1DE3F2]/20 bg-linear-to-br from-[#00FFB3]/20 to-[#1DE3F2]/20 flex items-center justify-center">
      {url && url !== failedUrl ? (
        <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setFailedUrl(url)} className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true" className="text-5xl font-bold text-[#00FFB3]">{title.charAt(0).toUpperCase()}</span>
      )}
    </div>
  )
}
