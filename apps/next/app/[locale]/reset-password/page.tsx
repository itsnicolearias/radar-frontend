"use client"
import { Recovery } from "@radar/ui/profile/account"
import { useRouter } from "next/navigation"
import { useLocale } from "next-intl"
import { useEffect, useState } from "react"
export default function Reset() {
  const router = useRouter(),
    locale = useLocale()
  const [token, set] = useState<string>()
  useEffect(() => {
    const url = new URL(window.location.href)
    set(
      (prev) =>
        prev ?? url.searchParams.get("token") ?? new URLSearchParams(url.hash.slice(1)).get("token") ?? "",
    )
    history.replaceState(history.state, "", url.pathname)
  }, [])
  return token === undefined ? null : (
    <Recovery en={locale === "en"} token={token} go={(p) => router.replace("/" + locale + p)} />
  )
}
