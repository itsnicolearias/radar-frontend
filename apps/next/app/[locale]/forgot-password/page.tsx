"use client"
import { Recovery } from "@radar/ui/profile/account"
import { useRouter } from "next/navigation"
import { useLocale } from "next-intl"
export default function Forgot() {
  const router = useRouter(),
    locale = useLocale()
  return <Recovery en={locale === "en"} go={(p) => router.replace("/" + locale + p)} />
}
