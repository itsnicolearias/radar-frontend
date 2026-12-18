"use client";

import { useNickname, validNickname } from "@radar/features/auth/nickname"
import { normalizeInterests } from "@radar/features/auth/interests"
import {AccountSettings} from "@radar/ui/profile/account"
import { useShowAge } from "@radar/features/auth/use-show-age"
import { showFeedback } from "@radar/features/notifications/use-feedback-store"
import { useState } from "react";
import { ArrowLeft, Settings, LogOut } from "lucide-react";
import {useLocale,useTranslations} from "next-intl";
import { useAuthStore } from "@radar/features";
import PlanCard from "@radar/ui/components/plan-card";
import ProfileField from "@radar/ui/components/profile-field";
import InterestsSelector from "@radar/ui/components/interest-selector";
import AvatarBlock from "@radar/ui/components/avatar-block";
import { profileService } from "@radar/api";
import { BottomNav } from "@radar/ui";
import { useRouter } from "next/navigation";

export default function ProfilePage(){
 const {user,profile,refreshProfile}=useAuthStore()
 return user?.userId && profile?<ProfileForm key={user?.userId}/>:<button onClick={refreshProfile}>Reintentar / Retry</button>
}
function ProfileForm(){
 const en=useLocale()==="en"
  const t = useTranslations("profilePage");
  const nav = useTranslations("dashboard.bottomNav");
  const { user, profile, setProfile, token, logout } = useAuthStore();
  const router = useRouter();

  const [displayName, setDisplayName] = useNickname(user);
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [age, setAge] = useState(profile?.age || "");
  const [country, setCountry] = useState(profile?.country || "");
  const [province, setProvince] = useState(profile?.province || "");
  const [interests, setInterests] = useState<string[]>(normalizeInterests(profile?.interests));

  const { showAge, toggleShowAge } = useShowAge(profile?.showAge);
  const [showLocation, setShowLocation] = useState(profile?.showLocation ?? true);
  const [isSaving, setIsSaving] = useState(false);

  const handlePhotoUpload = async (photoUrl: string) => {
    try {
      await profileService.updateMyProfile({
        Profile: { photoUrl },
      });
      if (profile && useAuthStore.getState().token === token) {
        setProfile({ ...profile, photoUrl });
      }
    } catch (error) {
      console.error("[profile] Error updating photo:");
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const handleSave = async () => {
    if (isSaving) return
    if(!validNickname(displayName)){showFeedback(en?"Enter a nickname of 1 to 50 characters":"Ingresá un apodo de 1 a 50 caracteres","error");return}
    setIsSaving(true);

    try {
      const profilePayload: any = {
        bio,
        country,
        province,
        interests,
        showAge,
        showLocation,
      };

      if (age !== "" && age !== undefined) {
        profilePayload.age = Number(age);
      }

      await profileService.updateMyProfile({
        Profile: profilePayload,
        User: {
          displayName:displayName.trim(),
          firstName,
          lastName,
        },
      });

      if (useAuthStore.getState().token !== token) return
      await useAuthStore.getState().refreshProfile()
      if (useAuthStore.getState().token !== token) return
      showFeedback(t("alerts.saved"), "success");
    } catch (error) {
      console.error("[profile] Error saving profile:");
      showFeedback(t("alerts.saveError"), "error");
    } finally {
      setIsSaving(false);
    }
  };



  return (
    <div className="min-h-screen bg-black flex flex-col relative overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(circle at 50% 0%, rgba(0,255,179,0.06) 0%, transparent 60%)",
        }}
      />


      <div className="bg-[#1A1A1A]/40 backdrop-blur-xl p-6 pb-8 border-b border-[#00FFB3]/20 relative z-10">
        <div className="flex items-center justify-between">
          <button onClick={()=>window.location.search.includes("welcome=1")?router.back():router.push("/radar")} className="w-10 h-10 rounded-full border border-[#00FFB3]/30 flex items-center justify-center bg-[#101010] hover:scale-110 transition">
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>

          <h2 className="text-white text-center flex-1 -ml-10">{t("title")}</h2>

          <div className="w-10 h-10 rounded-full border border-[#00FFB3]/30 flex items-center justify-center bg-[#101010]">
            <Settings className="w-5 h-5 text-white" />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 relative z-10 scrollbar-hide">
        <AccountSettings en={en} notify={()=>window.Notification?.requestPermission()??Promise.resolve()}/>
        <AvatarBlock src={profile?.photoUrl} initials={displayName.trim().slice(0, 2)} onUpload={handlePhotoUpload} />

        <PlanCard
          texts={{
            title: t("plan.title"),
            radarRangeLabel: t("plan.radarRange"),
            radarRangeValue: t("plan.radarRangeValue"),
            signalsLabel: t("plan.signals"),
            signalsValue: t("plan.signalsValue"),
            visitors: t("plan.visitors"),
          }}
        />

        <div className="space-y-6 animate-slide-up">
          {user?.username && <p className="text-sm font-semibold text-[#1DE3F2]">@{user.username}</p>}
          <ProfileField label={t("fields.displayName")} value={displayName} onChange={setDisplayName} />
          <ProfileField label={t("fields.firstName")} value={firstName} onChange={setFirstName} />
          <ProfileField label={t("fields.lastName")} value={lastName} onChange={setLastName} />

          <ProfileField
            label={t("fields.age")}
            value={String(age)}
            onChange={setAge}
            privacy={{
              visible: showAge,
              onToggle: toggleShowAge,
            }}
            privacyLabels={{ visible: t("privacy.visible"), hidden: t("privacy.hidden") }}
            type="number"
          />

          <ProfileField label={t("fields.country")} value={country} onChange={setCountry} />

          <ProfileField
            label={t("fields.province")}
            value={province}
            onChange={setProvince}
            privacy={{
              visible: showLocation,
              onToggle: () => setShowLocation(!showLocation),
            }}
            privacyLabels={{ visible: t("privacy.visible"), hidden: t("privacy.hidden") }}
            type="text"
          />

          <ProfileField label={t("fields.bio")} value={bio} onChange={setBio} multiline />
        </div>

        <InterestsSelector
          selected={interests}
          label={t("fields.interests")}
          en={en}
          onToggle={(name) => {
            setInterests((prev) => (prev.includes(name) ? prev.filter((i) => i !== name) : [...prev, name]));
          }}
        />

        <div className="pt-4 border-t border-[#197387]/20">
          <button
            onClick={handleLogout}
            className="w-full h-12 rounded-full bg-[#0A0E12]/50 border border-[#197387]/30 hover:bg-[#0A0E12]/80 text-[#C5C5C5] hover:text-white transition-all duration-300 flex items-center justify-center gap-2"
          >
            <LogOut className="w-5 h-5" />
            {t("logout")}
          </button>
        </div>
      </div>

      <div className="p-6 bg-[#0F2B33]/80 backdrop-blur-xl border-t border-[#197387]/20">
        <button disabled={isSaving} onClick={handleSave} className="w-full h-14 rounded-full bg-linear-to-r from-[#197387] to-[#15657a] text-white hover:shadow-lg transition-all">
          {isSaving ? t("saving") : t("save")}
        </button>
      </div>
      <BottomNav
        activeTab="profile"
        onTabChange={(tab) => router.push(`/${tab === "profile" ? "profile" : tab}`)}
        labels={{
          radar: nav("radar"),
          chats: nav("chats"),
          events: nav("events"),
          profile: nav("profile"),
        }}
      />
    </div>
  );
}
