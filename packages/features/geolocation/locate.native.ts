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
  const sub = AppState.addEventListener("change", (state) => cb(state === "active"))
  cb(AppState.currentState === "active")
  return () => sub.remove()
}
