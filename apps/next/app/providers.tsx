"use client"

import type React from "react"

import { useEffect } from "react"
import { useAuthStore, useNotifications } from "@radar/features"
import { GeolocationProvider } from "./GeolocationProvider"
import { useTranslations } from "next-intl"
import { NotificationToast } from "@radar/ui/feedback/notification-toast"
import { useSyncUnreadMessages } from "@radar/features/chat/use-unread-messages"
import AuthRehydrator from "./AuthRehydrator"

export function Providers({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  const { requestPermission } = useNotifications()

  useSyncUnreadMessages()
  const t = useTranslations()

  // Request notification permission on mount
  useEffect(() => {
    if (isAuthenticated) {
      requestPermission()
      
    }
  }, [isAuthenticated])

  return (
    <>
      <AuthRehydrator />
      <GeolocationProvider />
      {children}
      {isAuthenticated && <NotificationToast closeLabel={t("closeNotification")} />}
    </>
  )
}
