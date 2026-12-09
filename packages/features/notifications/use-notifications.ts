"use client"

import { useEffect } from "react"
import { isConnectionAcceptedNotification, useNotificationStore } from "../notification/use-notification-store"
import { notificationService } from "@radar/api"
import { useSocketEvent } from "../socket/use-socket"
import type { INotificationResponse } from "@radar/types"
import { showFeedback, useFeedbackStore } from "./use-feedback-store"
import { useAuthStore } from "../auth/use-auth-store"

export const useNotifications = () => {
  const { notifications, unreadCount, setNotifications, setUnreadCount, addNotification } = useNotificationStore()
  const { isAuthenticated, token } = useAuthStore()

  useEffect(() => {
    useNotificationStore.getState().reset()
    useFeedbackStore.setState({ current: null })
    if (!isAuthenticated) return
    let active = true

    const fetchNotifications = async () => {
      try {
        const [notifs, count] = await Promise.all([
          notificationService.getNotifications(),
          notificationService.getUnreadCount(),
        ])
        if (!active) return
        setNotifications(notifs)
        setUnreadCount(count.count ?? 0)
      } catch (error) {
        console.error("[v0] Error fetching notifications:", error)
      }
    }

    fetchNotifications()
    return () => { active = false }
  }, [isAuthenticated, token, setNotifications, setUnreadCount])

  // Listen for new notifications via Socket.io
  useSocketEvent<INotificationResponse>(
    "new-notification",
    (notification) => {
      if (!addNotification(notification)) return
      if (!document.hidden) {
        showFeedback(notification.message, isConnectionAcceptedNotification(notification) ? "success" : "info")
        return
      }

      // Show browser notification if supported
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Radar", {
          body: notification.message,
          icon: "/icon.png",
        })
      }
    },
    [addNotification],
  )

  const requestPermission = async () => {
    if ("Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission()
    }
  }

  return {
    notifications,
    unreadCount,
    requestPermission,
  }
}
