import type { IConnectionResponse, IConversation, IMessageResponse, IUserProfilePreview } from "@radar/types"

export function getConversationPeer(
  userId: string,
  messages: readonly IMessageResponse[],
  chats: readonly IConversation[],
  connections: readonly IConnectionResponse[],
): IUserProfilePreview | undefined {
  const connection = connections.find((item) => item.senderId === userId || item.receiverId === userId)
  const connectionPeer = connection?.senderId === userId ? connection.Sender : connection?.Receiver
  const chatPeer = chats.find((chat) => chat.user?.userId === userId)?.user
  const message = messages.find((item) => {
    const participant = item.senderId === userId ? item.Sender : item.Receiver
    return participant?.userId === userId && (participant.displayName || participant.Profile || participant.username)
  })
  const messagePeer = message?.senderId === userId ? message.Sender : message?.Receiver
  const acceptedPeer = connectionPeer?.userId === userId ? connectionPeer : undefined

  if (!messagePeer && !chatPeer && !acceptedPeer) return undefined
  return {
    userId,
    displayName: acceptedPeer?.displayName ?? chatPeer?.displayName ?? messagePeer?.displayName,
    username: acceptedPeer?.username ?? chatPeer?.username ?? messagePeer?.username,
    ...((acceptedPeer?.distanceBand??chatPeer?.distanceBand??messagePeer?.distanceBand)?{distanceBand:acceptedPeer?.distanceBand??chatPeer?.distanceBand??messagePeer?.distanceBand}:{}),
    distance: acceptedPeer?.distance ?? chatPeer?.distance ?? messagePeer?.distance,
    Profile: acceptedPeer?.Profile ?? chatPeer?.Profile ?? messagePeer?.Profile,
  }
}
