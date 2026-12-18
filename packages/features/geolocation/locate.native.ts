import { getSocket } from "@radar/api"
import { AppState } from "react-native"
import * as Location from "expo-location"
export async function locateOnce(prompt = true) {
  const p = await (prompt
    ? Location.requestForegroundPermissionsAsync()
    : Location.getForegroundPermissionsAsync())
  if (!p.granted) throw Error(p.canAskAgain ? "denied" : "blocked")
  if (!(await Location.hasServicesEnabledAsync())) throw Error("unavailable")
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const {
      coords: { latitude, longitude },
    } = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(Error("timeout")), 12000)
      }),
    ])
    return { latitude, longitude }
  } finally {
    clearTimeout(timer)
  }
}
export function foreground(cb: (active: boolean) => void) {
  // iOS can briefly become inactive while the foreground permission sheet is open.
  const sub = AppState.addEventListener("change", (state) => {
    if (state !== "inactive") cb(state === "active")
  })
  const socket = getSocket()
  const pause = () => cb(false)
  const resume = () => cb(AppState.currentState === "active")
  socket?.on("disconnect", pause)
  socket?.on("connect", resume)
  resume()
  return () => {
    sub.remove()
    socket?.off("disconnect", pause)
    socket?.off("connect", resume)
  }
}
