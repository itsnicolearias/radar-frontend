import { connectionService } from "@radar/api"
import { useAuthStore } from "../auth/use-auth-store"
import { useConnectionStore } from "./use-connection-store"

export async function acceptConnection(connectionId: string) {
  const token = useAuthStore.getState().token
  const accepted = await connectionService.updateConnection(connectionId, "accepted")
  if (token !== useAuthStore.getState().token) return false

  const store = useConnectionStore.getState()
  if (accepted?.Sender?.userId && accepted.Receiver?.userId) {
    store.setConnections([accepted, ...store.connections.filter((item) => item.connectionId !== connectionId)])
  } else {
    store.updateConnection(connectionId, "accepted")
    if (!useConnectionStore.getState().connections.some((item) => item.connectionId === connectionId)) {
      const connections = await connectionService.getAcceptedConnections()
      if (token !== useAuthStore.getState().token) return false
      store.setConnections(connections)
    }
  }
  store.setPendingRequests(useConnectionStore.getState().pendingRequests.filter((item) => item.connectionId !== connectionId))
  return true
}
