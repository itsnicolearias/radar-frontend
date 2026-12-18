import { Recovery } from "@radar/ui/profile/account"
import { useRouter } from "expo-router"
export default function Forgot() {
  const router = useRouter()
  return (
    <Recovery
      en={Intl.DateTimeFormat().resolvedOptions().locale.startsWith("en")}
      go={(p) => router.replace(p as never)}
    />
  )
}
