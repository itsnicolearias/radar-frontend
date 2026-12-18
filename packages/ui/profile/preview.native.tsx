import { Image } from "react-native"
import type { PreviewProps } from "./preview"
import { Copy, Stack } from "../events/controls"
export function ProfilePreview({ profile: p, name, interests }: PreviewProps) {
  return (
    <Stack panel>
      {p?.photoUrl && (
        <Image style={{ width: 80, height: 80, borderRadius: 40 }} source={{ uri: p.photoUrl }} />
      )}
      <Copy kind="heading">
        {name}
        {p?.showAge && p.age ? ", " + p.age : ""}
      </Copy>
      {p?.showLocation && <Copy>{p.province}</Copy>}
      <Copy>{p?.bio}</Copy>
      <Copy kind="accent">{interests.join(" · ")}</Copy>
    </Stack>
  )
}
