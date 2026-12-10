"use client"

import { useEffect, useRef } from "react"
import { create } from "zustand"
import { messageService } from "@radar/api"
import type { MessageSocketEvent } from "@radar/types"
import { useAuthStore } from "../auth/use-auth-store"
import { useSocketEvent } from "../socket/use-socket"
import { useChatStore } from "./use-chat-store"

export const useUnreadMessages = create<{ count: number; cue?: string }>(() => ({ count: 0 }))

let latestRequest = 0

export async function refreshUnreadMessages(cue?: string) {
  const { token } = useAuthStore.getState()
  if (!token) return
  const request = ++latestRequest
  try {
    const { count } = await messageService.getUnreadCount()
    if (request !== latestRequest || token !== useAuthStore.getState().token || typeof count !== "number") return
    useUnreadMessages.setState((previous) => ({
      count,
      cue: count === 0 ? undefined : cue && count > previous.count ? cue : previous.cue,
    }))
  } catch (error) {
    console.error("[chat] Error fetching unread count:", error)
  }
}

export function useSyncUnreadMessages() {
  const userId = useAuthStore((state) => state.user?.userId)
  const token = useAuthStore((state) => state.token)
  const received = useRef(new Set<string>())
  const conversationRequest = useRef(0)

  useEffect(() => {
    received.current.clear()
    claimedRowCues.clear()
    claimedNavCues.clear()
    useUnreadMessages.setState({ count: 0, cue: undefined })
    if (token) void refreshUnreadMessages()
    return () => {
      latestRequest += 1
      conversationRequest.current += 1
    }
  }, [token])

  useSocketEvent<MessageSocketEvent>("new-message", (message) => {
    if (!userId || !token) return
    const { activePeerId, chats, receiveConversationMessage, setChats } = useChatStore.getState()
    if ("messageId" in message) {
      if (message.receiverId !== userId || received.current.has(message.messageId)) return
      received.current.add(message.messageId)
      if (chats.some((chat) => chat.user.userId === message.senderId || chat.conversationId === message.senderId)) {
        receiveConversationMessage(message)
        if (!message.isRead && activePeerId !== message.senderId) void refreshUnreadMessages(message.messageId)
        return
      }
    }
    if (activePeerId !== message.senderId) void refreshUnreadMessages()
    const request = ++conversationRequest.current
    void messageService.getConversations().then((conversations) => {
      if (request === conversationRequest.current && token === useAuthStore.getState().token) setChats(conversations)
    }, (error) => console.error("[chat] Error refreshing conversations:", error))
  }, [userId, token])
}

const claimedRowCues = new Set<string>()
const claimedNavCues = new Set<string>()

function claimCue(seen: Set<string>, cue: string | number) {
  const key = String(cue)
  if (seen.has(key)) return false
  seen.add(key)
  return true
}

export const claimUnreadCue = (cue: string | number) => claimCue(claimedRowCues, cue)
export const claimNavCue = (cue: string | number) => claimCue(claimedNavCues, cue)
