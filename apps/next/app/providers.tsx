"use client"

import type React from "react"

import { useRouter, usePathname } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { GeolocationProvider } from "./GeolocationProvider"
import { Gate } from "@radar/ui/profile/account"
import { Analytics } from "@vercel/analytics/next"
import { useAuthStore, useNotifications } from "@radar/features"
import { NotificationToast } from "@radar/ui/feedback/notification-toast"
import { useSyncUnreadMessages } from "@radar/features/chat/use-unread-messages"
import AuthRehydrator from "./AuthRehydrator"

export function Providers({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  useNotifications()
  const locale = useLocale(),
    router = useRouter(),
    path = usePathname().replace(/^\/(en|es)\//, "/")

  useSyncUnreadMessages()
  const t = useTranslations()

  return (
    <>
      <AuthRehydrator />
      <GeolocationProvider />
      <Gate
        en={locale === "en"}
        path={path}
        replace={(url) =>
          router.replace(
            "/" +
              locale +
              url +
              (path === "/events/create" && new URLSearchParams(window.location.search).get("type") === "plan"
                ? "%3Ftype%3Dplan"
                : ""),
          )
        }
        edit={() => router.push("/" + locale + "/profile?welcome=1")}
      >
        {children}
      </Gate>
      {!path.startsWith("/reset-password") && (
        <Analytics beforeSend={(event) => ({ ...event, url: event.url.split(/[?#]/)[0] })} />
      )}
      {isAuthenticated && <NotificationToast closeLabel={t("closeNotification")} />}
    </>
  )
}
