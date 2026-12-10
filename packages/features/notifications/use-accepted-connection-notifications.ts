"use client"

import { useEffect, useState } from "react"
import { notificationService } from "@radar/api"
import { useAuthStore } from "../auth/use-auth-store"
import { isConnectionAcceptedNotification, useNotificationStore } from "../notification/use-notification-store"

export function useAcceptedConnectionNotifications() {
  const token = useAuthStore((state) => state.token)
  const { notifications, setNotifications, markAsRead } = useNotificationStore()
  const [markingNotificationIds, setMarkingNotificationIds] = useState<string[]>([])

  useEffect(() => {
    if (!token) return
    let active = true
    const cached = useNotificationStore.getState().notifications

    async function refreshNotifications() {
      try {
        const refreshed = await notificationService.getNotifications()
        if (!active || token !== useAuthStore.getState().token) return

        const current = useNotificationStore.getState().notifications
        // A socket event, a read update or the global refresh may have updated the store.
        if (cached === current || (cached.length === 0 && current.length === 0)) {
          setNotifications(refreshed)
        }
      } catch (error) {
        console.error("[chats] Error fetching notifications:", error)
      }
    }

    void refreshNotifications()
    return () => { active = false }
  }, [setNotifications, token])

  async function markNotificationAsRead(notificationId: string) {
    setMarkingNotificationIds((ids) => [...ids, notificationId])
    try {
      await notificationService.markAsRead({ notificationIds: [notificationId] })
      if (token === useAuthStore.getState().token) markAsRead(notificationId)
    } catch (error) {
      console.error("[chats] Error marking notification as read:", error)
    } finally {
      setMarkingNotificationIds((ids) => ids.filter((id) => id !== notificationId))
    }
  }

  return {
    unreadAcceptedNotifications: notifications.filter(
      (notification) => isConnectionAcceptedNotification(notification) && !notification.isRead,
    ),
    markingNotificationIds,
    markNotificationAsRead,
  }
}
