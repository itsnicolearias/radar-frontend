import type { PlaceCoordinates } from "@radar/types"
export async function permission() {
  try {
    return (await navigator.permissions.query({ name: "geolocation" })).state
  } catch {
    return "unknown"
  }
}
export async function locateOnce(prompt = true): Promise<PlaceCoordinates> {
  if (!navigator.geolocation) throw Error("unavailable")
  const status = await permission()
  if (status === "denied") throw Error("blocked")
  if (!prompt && status !== "granted") throw Error("denied")
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => resolve({ latitude, longitude }),
      (e) => reject(Error(e.code === 1 ? "denied" : e.code === 3 ? "timeout" : "unavailable")),
      { timeout: 12000, maximumAge: 0 },
    ),
  )
}
export function foreground(cb: (active: boolean) => void) {
  const onChange = () => cb(!document.hidden && navigator.onLine !== false)
  document.addEventListener("visibilitychange", onChange)
  window.addEventListener("offline", pause)
  window.addEventListener("online", onChange)
  window.addEventListener("pagehide", pause)
  window.addEventListener("pageshow", onChange)
  function pause() {
    cb(false)
  }
  function permissionChanged() {
    if (handle?.state !== "granted") pause()
  }
  let active = true,
    handle: PermissionStatus | undefined
  navigator.permissions
    ?.query({ name: "geolocation" })
    .then((p) => {
      if (active) {
        handle = p
        p.addEventListener("change", permissionChanged)
      }
    })
    .catch(() => {})
  onChange()
  return () => {
    active = false
    handle?.removeEventListener("change", permissionChanged)
    document.removeEventListener("visibilitychange", onChange)
    window.removeEventListener("offline", pause)
    window.removeEventListener("online", onChange)
    window.removeEventListener("pagehide", pause)
    window.removeEventListener("pageshow", onChange)
  }
}
