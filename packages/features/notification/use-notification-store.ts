import { create } from "zustand"
import { immer } from "zustand/middleware/immer"
import type { INotificationResponse } from "@radar/types"

export function isConnectionAcceptedNotification(notification: INotificationResponse): boolean {
  return notification.type === "connection_accept" || notification.type === "CONNECTION_ACCEPTED"
}

interface NotificationState {
  notifications: INotificationResponse[]
  unreadCount: number
  isLoading: boolean
  deliveredIds: Record<string, true>
  setNotifications: (notifications: INotificationResponse[]) => void
  setUnreadCount: (count: number) => void
  addNotification: (notification: INotificationResponse) => boolean
  markAsRead: (notificationId: string) => void
  markAllAsRead: () => void
  removeNotification: (notificationId: string) => void
  setLoading: (loading: boolean) => void
  reset: () => void
}

export const useNotificationStore = create<NotificationState>()(
  immer((set, get) => ({
    notifications: [],
    unreadCount: 0,
    isLoading: false,
    deliveredIds: {},
    setNotifications: (notifications) =>
      set((state) => {
        state.notifications = notifications
      }),
    setUnreadCount: (count) =>
      set((state) => {
        state.unreadCount = count
      }),
    addNotification: (notification) => {
      const { notificationId } = notification
      if (get().deliveredIds[notificationId] || get().notifications.some((item) => item.notificationId === notificationId)) return false
      set((state) => {
        state.deliveredIds[notificationId] = true
        state.notifications.unshift(notification)
        if (!notification.isRead) {
          state.unreadCount += 1
        }
      })
      return true
    },
    markAsRead: (notificationId) =>
      set((state) => {
        const notification = state.notifications.find((n) => n.notificationId === notificationId)
        if (notification && !notification.isRead) {
          notification.isRead = true
          state.unreadCount = Math.max(0, state.unreadCount - 1)
        }
      }),
    markAllAsRead: () =>
      set((state) => {
        state.notifications.forEach((n) => {
          n.isRead = true
        })
        state.unreadCount = 0
      }),
    removeNotification: (notificationId) =>
      set((state) => {
        const notification = state.notifications.find((n) => n.notificationId === notificationId)
        if (notification && !notification.isRead) {
          state.unreadCount = Math.max(0, state.unreadCount - 1)
        }
        state.notifications = state.notifications.filter((n) => n.notificationId !== notificationId)
      }),
    setLoading: (loading) =>
      set((state) => {
        state.isLoading = loading
      }),
    reset: () =>
      set((state) => {
        state.notifications = []
        state.deliveredIds = {}
        state.unreadCount = 0
        state.isLoading = false
      }),
  })),
)
