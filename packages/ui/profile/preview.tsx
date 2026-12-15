import type { IProfile } from "@radar/types"
import { ProfileCard } from "./profile-card"
export type PreviewProps = { profile: IProfile | null; name: string; interests: string[]; en: boolean }
export function ProfilePreview({ profile: p, name, interests, en }: PreviewProps) {
  return (
    <div>
      {p?.photoUrl && (
        <img className="rounded-full w-20 h-20 mx-auto mb-3 object-cover" src={p.photoUrl} alt="" />
      )}
      <ProfileCard
        name={name}
        age={p?.age ?? undefined}
        showAge={p?.showAge}
        bio={p?.bio ?? undefined}
        showLocation={p?.showLocation}
        location={p?.province}
        interests={interests}
        labels={{
          about: en ? "About" : "Sobre mí",
          interests: en ? "Interests" : "Intereses",
          near: "",
          connect: "",
          message: "",
          remove: "",
        }}
        onDeleteConnection={() => {}}
      />
    </div>
  )
}
