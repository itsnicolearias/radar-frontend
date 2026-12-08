"use client"

import { useEffect, useState, type DependencyList } from "react"
import type { Socket } from "socket.io-client"
import { getSocket, initializeSocket, disconnectSocket } from "@radar/api"
import { useAuthStore } from "../auth/use-auth-store"

let socketToken: string | null = null

export const useSocket = () => {
  const token = useAuthStore((state) => state.isAuthenticated ? state.token : null)
  const [socket, setSocket] = useState<Socket | null>(null)

  useEffect(() => {
    if (socketToken !== token) {
      disconnectSocket()
      socketToken = token
    }
    setSocket(token ? getSocket() ?? initializeSocket(token) : null)
  }, [token])

  return token === socketToken ? socket : null
}

export const useSocketEvent = <T,>(event: string, callback: (data: T) => void, deps: DependencyList = []) => {
  const socket = useSocket()

  useEffect(() => {
    if (!socket) return
    socket.on(event, callback)
    return () => {
      socket.off(event, callback)
    }
  }, [socket, event, ...deps])
}
