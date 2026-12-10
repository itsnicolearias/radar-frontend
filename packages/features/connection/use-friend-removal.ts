import { useRef, useState } from "react"
import { connectionService } from "@radar/api"
import { useAuthStore } from "../auth/use-auth-store"
import { useConnectionStore } from "./use-connection-store"

export function useFriendRemoval(peerId: string) {
  const viewerId = useAuthStore((state) => state.user?.userId)
  const connection = useConnectionStore((state) => state.connections.find(
    (item) => (item.senderId === viewerId && item.receiverId === peerId)
      || (item.receiverId === viewerId && item.senderId === peerId),
  ))
  const inFlight = useRef(false)
  const [removing, setRemoving] = useState(false)
  const [failedPeer, setFailedPeer] = useState<string>()

  async function removeFriend() {
    if (!connection || inFlight.current) return
    const token = useAuthStore.getState().token
    inFlight.current = true
    setRemoving(true)
    setFailedPeer(undefined)
    try {
      await connectionService.deleteConnection(connection.connectionId)
      if (token === useAuthStore.getState().token) {
        useConnectionStore.getState().removeConnection(connection.connectionId, peerId)
      }
    } catch {
      setFailedPeer(peerId)
    } finally {
      inFlight.current = false
      setRemoving(false)
    }
  }

  return { connected: !!connection, removing, removalFailed: failedPeer === peerId, removeFriend }
}
