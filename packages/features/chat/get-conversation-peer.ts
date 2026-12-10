import type { IConnectionResponse, IConversation, IMessageResponse, IUserProfilePreview } from "@radar/types"

export function getConversationPeer(
  userId: string,
  messages: readonly IMessageResponse[],
  chats: readonly IConversation[],
  connections: readonly IConnectionResponse[],
): IUserProfilePreview | undefined {
  for (const message of messages) {
    const peer = message.senderId === userId ? message.Sender : message.Receiver
    if (peer?.userId === userId) return { ...peer, userId }
  }

  const connection = connections.find((item) => item.senderId === userId || item.receiverId === userId)
  const connectionPeer = connection?.senderId === userId ? connection.Sender : connection?.Receiver
  if (connectionPeer?.userId === userId) return { ...connectionPeer, userId }

  const chatPeer = chats.find((chat) => chat.user.userId === userId)?.user
  if (chatPeer) return { ...chatPeer, userId }
}
