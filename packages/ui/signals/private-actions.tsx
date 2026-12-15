import { useRef, useState } from "react"
import { messageService, connectionService } from "@radar/api"
import { useAuthStore } from "@radar/features/auth/use-auth-store"
import { useConnectionStore } from "@radar/features/connection/use-connection-store"
import { useChatStore } from "@radar/features/chat/use-chat-store"
import { failure } from "@radar/features/events/agenda"
import type { IRadarSignal } from "@radar/types"
import { Action, Stack, Field, Copy } from "../events/controls"

export function RequestButton({ id, pending, en }: { id: string; pending: boolean; en: boolean }) {
  const local = useConnectionStore((s) => s.localConnectionStates[id])
  const [error, say] = useState("")
  const [busy, wait] = useState(false)
  const token = useAuthStore((s) => s.token)
  const disabled = pending || busy || local === "pending"
  const label = busy
    ? en
      ? "Sending…"
      : "Enviando"
    : disabled
    ? en
      ? "Pending"
      : "Pendiente"
    : en
    ? "Send request"
    : "Enviar solicitud"
  async function send() {
    const store = useConnectionStore.getState()
    if (disabled || store.localConnectionStates[id] === "pending") return
    store.setLocalConnectionState(id, "pending")
    say("")
    wait(true)
    try {
      await connectionService.createConnection(id)
    } catch (err) {
      if (useAuthStore.getState().token === token) {
        store.setLocalConnectionState(id, null)
        say(failure(err, en))
      }
    } finally {
      wait(false)
    }
  }
  return (
    <Stack>
      <Action label={label} disabled={disabled} onPress={send} />
      {!!error && <Copy kind="notice">{error}</Copy>}
    </Stack>
  )
}
export function PrivateReply({ signal, en, open }: { signal: IRadarSignal; en: boolean; open: () => void }) {
  const [draft, write] = useState(""),
    [error, say] = useState(""),
    [sent, done] = useState(false),
    [busy, wait] = useState(false)
  const lock = useRef(false)
  const { token, user } = useAuthStore()
  if (!token || signal.senderId === user?.userId) return null
  async function send() {
    if (lock.current || !draft.trim() || sent) return
    lock.current = true
    wait(true)
    say("")
    try {
      if (
        Date.parse(String(signal.expiresAt ?? "")) <= Date.now() ||
        (!signal.expiresAt && +new Date(signal.createdAt) + 86400000 <= Date.now())
      )
        throw Error()
      const message = await messageService.sendMessage({
        receiverId: signal.senderId,
        signalId: signal.signalId,
        content: draft.trim(),
      })
      if (token !== useAuthStore.getState().token) return
      useChatStore.getState().addMessage(signal.senderId, { ...message, Signal: message.Signal ?? signal })
      done(true)
      write("")
    } catch (err) {
      say(failure(err, en))
    } finally {
      lock.current = false
      wait(false)
    }
  }
  return (
    <Stack>
      {sent ? (
        <>
          <Copy kind="accent">{en ? "Reply sent" : "Respuesta enviada"}</Copy>
          <Action primary label={en ? "Open chat" : "Abrir chat"} onPress={open} />
        </>
      ) : (
        <>
          <Field label={en ? "Private reply" : "Respuesta privada"} value={draft} change={write} />
          <Action
            primary
            disabled={busy || !draft.trim()}
            label={busy ? (en ? "Sending…" : "Enviando") : en ? "Reply privately" : "Responder en privado"}
            onPress={send}
          />
          {!!error && <Copy kind="notice">{error}</Copy>}
        </>
      )}
    </Stack>
  )
}
