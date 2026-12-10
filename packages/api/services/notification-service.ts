import { axiosRequestor } from "../../../lib/api/axios-client"
import type {
  INotificationResponse,
  IUnreadNotificationCountResponse,
  IMarkNotificationsAsReadResponse,
  IDeleteNotificationResponse,
} from "@radar/types"

export interface MarkNotificationsAsReadInput {
  notificationIds: string[]
}

interface NotificationEnvelope<T> {
  data: T
}

function isNotificationEnvelope<T>(body: T | NotificationEnvelope<T>): body is NotificationEnvelope<T> {
  return typeof body === "object" && body !== null && "data" in body
}

function unwrapNotificationResponse<T>(body: T | NotificationEnvelope<T>): T {
  return isNotificationEnvelope(body) ? body.data : body
}

export const notificationService = {
  async getNotifications(): Promise<INotificationResponse[]> {
    const response = await axiosRequestor.get<INotificationResponse[] | NotificationEnvelope<INotificationResponse[]>>(
      "/notifications",
    )
    const notifications = unwrapNotificationResponse(response.data)
    if (!Array.isArray(notifications)) throw new Error("Invalid notifications response")
    return notifications
  },

  async getUnreadCount(): Promise<IUnreadNotificationCountResponse> {
    const response = await axiosRequestor.get<IUnreadNotificationCountResponse | NotificationEnvelope<IUnreadNotificationCountResponse>>(
      "/notifications/unread/count",
    )
    return unwrapNotificationResponse(response.data)
  },

  async markAsRead(
    data: MarkNotificationsAsReadInput,
  ): Promise<IMarkNotificationsAsReadResponse> {
    const response = await axiosRequestor.patch<IMarkNotificationsAsReadResponse | NotificationEnvelope<IMarkNotificationsAsReadResponse>>(
      "/notifications/read",
      data,
    )
    return unwrapNotificationResponse(response.data)
  },

  async deleteNotification(notificationId: string): Promise<IDeleteNotificationResponse> {
    const response = await axiosRequestor.delete<IDeleteNotificationResponse | NotificationEnvelope<IDeleteNotificationResponse>>(
      `/notifications/${notificationId}`,
    )
    return unwrapNotificationResponse(response.data)
  },
}
