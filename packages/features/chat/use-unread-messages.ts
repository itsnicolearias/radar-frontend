"use client"

import { useEffect, useRef } from "react"
import { create } from "zustand"
import { messageService } from "@radar/api"
import type { IMessageResponse } from "@radar/types"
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

  useEffect(() => {
    received.current.clear()
    claimedRowCues.clear()
    claimedNavCues.clear()
    useUnreadMessages.setState({ count: 0, cue: undefined })
    if (token) void refreshUnreadMessages()
    return () => { latestRequest += 1 }
  }, [token])

  useSocketEvent<IMessageResponse>("new-message", (message) => {
    if (!userId || message.receiverId !== userId || received.current.has(message.messageId)) return
    received.current.add(message.messageId)
    const { activePeerId, receiveConversationMessage } = useChatStore.getState()
    receiveConversationMessage(message)
    if (!message.isRead && activePeerId !== message.senderId) void refreshUnreadMessages(message.messageId)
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
