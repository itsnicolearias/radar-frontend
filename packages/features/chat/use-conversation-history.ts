import { useEffect, useState } from "react"
import { messageService } from "@radar/api"
import type { MessageSocketEvent } from "@radar/types"
import { useAuthStore } from "../auth/use-auth-store"
import { useSocketEvent } from "../socket/use-socket"
import { useChatStore } from "./use-chat-store"
import { refreshUnreadMessages } from "./use-unread-messages"

async function markAsRead(messageIds: string[]) {
  if (!messageIds.length) return
  try {
    await messageService.markAsRead(messageIds)
    void refreshUnreadMessages()
  } catch (error) {
    console.error("[chat] Error marking messages as read:", error)
  }
}

export function useConversationHistory(peerId: string, announce: (messageId: string) => void, focused = true) {
  const viewerId = useAuthStore((state) => state.user?.userId)
  const token = useAuthStore((state) => state.token)
  const [revision, refresh] = useState(0)

  useEffect(() => {
    if (!focused || !token || !viewerId || !peerId || peerId === viewerId) return
    let active = true
    const store = useChatStore.getState()
    const atStart = new Set(store.messages[peerId]?.map(({ messageId }) => messageId))
    void messageService.getMessages(peerId).then((data) => {
      if (!active || token !== useAuthStore.getState().token) return
      const fetched = new Set(data.map(({ messageId }) => messageId))
      const arrived = useChatStore.getState().messages[peerId]?.filter(
        ({ messageId }) => !atStart.has(messageId) && !fetched.has(messageId),
      ) ?? []
      store.setMessages(peerId, [...data, ...arrived])
      store.resetUnreadCount(peerId)
      void markAsRead(data.filter(
        (message) => !message.isRead && message.receiverId === viewerId && !message.deletedFor?.includes(viewerId),
      ).map(({ messageId }) => messageId))
    }, (error) => {
      if (active) console.error("[chat] Error fetching messages:", error)
    })
    return () => { active = false }
  }, [peerId, viewerId, token, focused, revision])

  useSocketEvent<MessageSocketEvent>("new-message", (message) => {
    if (!focused || !viewerId) return
    if (!("messageId" in message)) {
      // Older servers send a notification only. Load the message saved by POST.
      if (message.senderId === peerId) refresh((value) => value + 1)
      return
    }
    if (message.deletedFor?.includes(viewerId)) return
    const incoming = message.senderId === peerId && message.receiverId === viewerId
    const outgoing = message.senderId === viewerId && message.receiverId === peerId
    if ((!incoming && !outgoing) || !useChatStore.getState().addMessage(peerId, message)) return
    if (incoming) {
      announce(message.messageId)
      if (!message.isRead) void markAsRead([message.messageId])
    }
  }, [peerId, viewerId, focused, announce])
}
