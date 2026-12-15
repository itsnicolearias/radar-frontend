import { useLocalSearchParams, usePathname, useRouter } from "expo-router"
import { useIsFocused } from "@react-navigation/native"
import { Gate } from "@radar/ui/profile/account"
import { useAuthStore } from "@radar/features"
import type { ComponentType } from "react"
export function guarded(Screen: ComponentType) {
  return function Guarded() {
    const router = useRouter(),
      path = usePathname().replace(/^\/(en|es)\//, "/")
    const focused = useIsFocused()
    const { type } = useLocalSearchParams()
    const locale = useAuthStore((s) => s.profile?.language) ?? Intl.DateTimeFormat().resolvedOptions().locale
    return (
      <Gate
        en={locale.startsWith("en")}
        edit={() => router.push("/profile")}
        path={path + (type === "plan" ? "?type=plan" : "")}
        replace={(url) => {
          if (focused) router.replace(url as never)
        }}
      >
        <Screen />
      </Gate>
    )
  }
}
