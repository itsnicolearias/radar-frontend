"use client"

import { useEffect, useRef } from "react"
import { AppState } from "react-native"
import * as Notifications from "expo-notifications"
import { isConnectionAcceptedNotification, useNotificationStore } from "../notification/use-notification-store"
import { notificationService } from "@radar/api"
import { useSocketEvent } from "../socket/use-socket"
import type { INotificationResponse } from "@radar/types"
import { showFeedback, useFeedbackStore } from "./use-feedback-store"
import { useAuthStore } from "../auth/use-auth-store"

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowList: true,
    shouldShowBanner: false,
  }),
})

export const useNotifications = () => {
  const { notifications, unreadCount, setNotifications, setUnreadCount, addNotification } = useNotificationStore()
  const { isAuthenticated, token } = useAuthStore()

  const notificationListener = useRef<Notifications.Subscription | null>(null)
  const responseListener = useRef<Notifications.Subscription | null>(null)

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

  useSocketEvent<INotificationResponse>(
    "new-notification",
    async (notification) => {
      if (!addNotification(notification)) return
      if (AppState.currentState === "active") {
        showFeedback(notification.message, isConnectionAcceptedNotification(notification) ? "success" : "info")
        return
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Radar",
          body: notification.message,
          data: { notificationId: notification.notificationId },
        },
        trigger: null,
      })
    },
    [addNotification],
  )

  useEffect(() => {
    if (!isAuthenticated) return

    const requestPermissions = async () => {
      const { status } = await Notifications.requestPermissionsAsync()
      if (status !== "granted") {
        console.warn("[v0] Notification permissions not granted")
      }
    }

    requestPermissions()

    notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
      console.log("[v0] Notification received:", notification)
    })

    responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
      console.log("[v0] Notification response:", response)
    })

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove()
      }
      if (responseListener.current) {
        responseListener.current.remove()
      }
    }
  }, [isAuthenticated])

  return {
    notifications,
    unreadCount,
  }
}
