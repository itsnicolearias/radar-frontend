import type { IConversation, IMessageResponse, IRadarSignal } from "@radar/types"
import { create } from "zustand"
import { immer } from "zustand/middleware/immer"

interface ChatState {
  chats: IConversation[]
  currentChat: IConversation | null
  replyingToSignal: IRadarSignal | null
  // Clave por conversationId
  messages: Record<string, IMessageResponse[]>
  // Maneja conversationIds que están tecleando
  typingUsers: Set<string>
  isLoading: boolean
  unreadCues: Record<string, string>
  activePeerId: string | null

  setChats: (chats: IConversation[]) => void
  setCurrentChat: (chat: IConversation | null) => void
  setReplyingToSignal: (signal: IRadarSignal | null) => void

  // Acciones por conversationId
  setMessages: (conversationId: string, messages: IMessageResponse[]) => void
  addMessage: (conversationId: string, message: IMessageResponse) => boolean
  receiveConversationMessage: (message: IMessageResponse) => void
  setActivePeer: (peerId: string | null) => void
  resetUnreadCount: (conversationId: string) => void
  removeMessage: (conversationId: string, messageId: string) => void
  removeConversation: (conversationId: string) => void

  addTypingUser: (conversationId: string) => void
  removeTypingUser: (conversationId: string) => void

  setLoading: (loading: boolean) => void
  reset: () => void
}

export const useChatStore = create<ChatState>()(
  immer((set, get) => ({
    chats: [],
    currentChat: null,
    replyingToSignal: null,
    messages: {},
    typingUsers: new Set(),
    isLoading: false,
    unreadCues: {},
    activePeerId: null,

    setChats: (chats) =>
      set((state) => {
        state.chats = chats
      }),

    setCurrentChat: (chat) =>
      set((state) => {
        state.currentChat = chat
      }),

    setReplyingToSignal: (signal) =>
      set((state) => {
        state.replyingToSignal = signal
      }),

    setMessages: (conversationId, messages) =>
      set((state) => {
        state.messages[conversationId] = messages
      }),

    addMessage: (conversationId, message) => {
      if (get().messages[conversationId]?.some((item) => item.messageId === message.messageId)) return false
      set((state) => {
        state.messages[conversationId] ??= []
        state.messages[conversationId].push(message)
      })
      return true
    },

    receiveConversationMessage: (message) =>
      set((state) => {
        const chat = state.chats.find((item) => item.user.userId === message.senderId || item.conversationId === message.senderId)
        if (!chat) return
        chat.lastMessage = message
        if (!message.isRead && state.activePeerId !== message.senderId) {
          chat.unreadCount += 1
          state.unreadCues[chat.conversationId] = message.messageId
        }
      }),

    setActivePeer: (peerId) => set({ activePeerId: peerId }),

    resetUnreadCount: (conversationId) =>
      set((state) => {
        const chat = state.chats.find((c) => c.conversationId === conversationId || c.user.userId === conversationId)
        if (chat) {
          chat.unreadCount = 0
          delete state.unreadCues[chat.conversationId]
        }
      }),

    removeMessage: (conversationId, messageId) =>
      set((state) => {
        if (state.messages[conversationId]) {
          state.messages[conversationId] = state.messages[conversationId].filter(
            (m) => m.messageId !== messageId
          )
        }
      }),

    removeConversation: (conversationId) =>
      set((state) => {
        state.chats = state.chats.filter((c) => c.conversationId !== conversationId && c.user.userId !== conversationId)
        delete state.messages[conversationId]
      }),

    addTypingUser: (conversationId) =>
      set((state) => {
        state.typingUsers.add(conversationId)
      }),

    removeTypingUser: (conversationId) =>
      set((state) => {
        state.typingUsers.delete(conversationId)
      }),

    setLoading: (loading) =>
      set((state) => {
        state.isLoading = loading
      }),

    reset: () =>
      set((state) => {
        state.chats = []
        state.currentChat = null
        state.activePeerId = null
        state.unreadCues = {}
        state.messages = {}
        state.typingUsers = new Set()
        state.isLoading = false
      }),
  })),
)
