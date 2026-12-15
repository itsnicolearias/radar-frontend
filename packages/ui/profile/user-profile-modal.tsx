"use client";

import { SignalBadge } from "../signals/signal-pulse"
import { signalStyle } from "../radar/radar-motion"
import { useFriendRemoval } from "@radar/features/connection/use-friend-removal"
import { useAuthStore } from "@radar/features/auth/use-auth-store"
import type { IUserProfilePreview } from "@radar/types";
import { motion, useIsPresent } from "framer-motion";
import { X, MapPin, MessageCircle, HeartOff } from "lucide-react";
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {useLocale} from "next-intl"
import { useUIStore } from "@radar/features";
import { FeedbackDialog } from "../feedback/dialog"

export function ModalPortal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const modalRoot = typeof document !== "undefined" ? document.getElementById("modal-root") : null;
  if (!modalRoot) return null;

  return createPortal(children, modalRoot);
}

import {RequestButton} from "../signals/private-actions"
import {interestLabel} from "@radar/features/auth/interests"
import {proximityLabel} from "@radar/features/radar/proximity"
interface UserProfileModalProps {
  signalCard?: React.ReactNode
  user: IUserProfilePreview;
  onClose: () => void;
  onMessage: () => void;
  isConnectionPending: () => boolean;
  labels?: {
    near: string;
    unnamed?: string;
    distanceMeters?: (count: number) => string;
    distanceKm?: (count: string) => string;
    distanceLabel?: (distance?: number) => string;
    interests: string;
    about: string;
    message: string;
    removeFriend: string;
    removeFriendError?: string;
    pending: string;
    sendRequest: string;
  };
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  user,
  signalCard,
  onClose,
  onMessage,
  isConnectionPending,
  labels,
}) => {
  const present = useIsPresent()
  const { openModal, closeModal } = useUIStore();

  const t = labels ?? {
    near: "Cerca",
    distanceMeters: (count: number) => `A ${count}m de distancia`,
    distanceKm: (count: string) => `A ${count}km de distancia`,
    interests: "Intereses",
    about: "Sobre mi",
    message: "Enviar mensaje",
    removeFriend: "Eliminar amigo",
    pending: "Pendiente",
    sendRequest: "Enviar solicitud",
  };
  const profile = user.Profile;
  const name = user.displayName?.trim() || (labels?.unnamed ?? "Usuario");
  const viewerId = useAuthStore((state) => state.user?.userId)
  const { connected, removing, removalFailed, removeFriend } = useFriendRemoval(user.userId);
  const en=useLocale()==="en"
  useEffect(() => {
    if (!present) return
    document.body.style.overflow = "hidden";
    openModal();
    return () => {
      document.body.style.overflow = "";
      closeModal();
    };
  }, [openModal, closeModal, present]);

  return (
    <ModalPortal>
      <FeedbackDialog onClose={onClose} label={name} dismissOnBackdrop
        overlayClass="fixed inset-0 bg-black/90 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
        panelClass="bg-[#0A0E12] rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto"
      >
          <div className="relative bg-linear-to-b from-[#197387] to-[#0F2B33] p-8 pb-16">
            <button
              onClick={onClose}
              className="absolute top-4 left-4 w-10 h-10 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center"
            >
              <X className="w-5 h-5 text-white" />
            </button>

            <div className="flex flex-col items-center">
              <div style={{ borderColor: signalCard ? signalStyle.violet : undefined }} className="relative w-24 h-24 rounded-full bg-white flex items-center justify-center text-black font-bold text-4xl mb-4 border-2 border-[#00FFB3]">
                {profile?.photoUrl ? (
                  <img src={profile.photoUrl || "/placeholder.svg"} alt={name} className="w-full h-full rounded-full object-cover" />
                ) : (
                  <span>{name[0].toUpperCase()}</span>
                )}
                {signalCard && <span className="absolute right-0 top-0"><SignalBadge /></span>}
              </div>
              {user.distanceBand != null && <div className="flex items-center gap-2 text-white/90">
                <MapPin className="w-4 h-4 text-[#1DE3F2]" />
                <span>{proximityLabel(user,en)}</span>
              </div>}
            </div>
          </div>

          <div className="p-6 space-y-6">
            <div>
              <h2 className="text-white font-bold text-2xl">
                {profile?.showAge === true && profile.age != null ? `${name}, ${profile.age}` : name}
              </h2>
              {user.username && <p className="mt-1 text-sm text-[#1DE3F2]">@{user.username}</p>}
              {profile?.showLocation && profile.province && (
                <p className="text-[#1DE3F2] flex items-center gap-1 mt-1">
                  <MapPin className="w-4 h-4" />
                  {profile.province || t.near}
                </p>
              )}
            </div>

            {signalCard}
            {profile?.interests && profile.interests.length > 0 && (
              <div>
                <h3 className="text-white font-semibold mb-3">{t.interests}</h3>
                <div className="flex flex-wrap gap-2">
                  {profile.interests.map((interest) => (
                    <span key={interestLabel(interest,en)} className="px-4 py-2 bg-white rounded-full text-black text-sm font-medium">
                      {interestLabel(interest,en)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {profile?.bio && (
              <div>
                <h3 className="text-white font-semibold mb-2">{t.about}</h3>
                <p className="text-[#C5C5C5] leading-relaxed">{profile.bio}</p>
              </div>
            )}

            <div className="flex flex-col gap-3 pt-4">
              {viewerId && viewerId !== user.userId && (
                <button
                  onClick={onMessage}
                  className="min-h-12 rounded-full bg-gradient-to-r from-[#00FFB3] to-[#1DE3F2] text-black font-semibold hover:shadow-lg transition-all duration-300 shadow-[#00FFB3]/30 flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-5 h-5" />
                  {t.message}
                </button>
              )}
              {connected ? (
                <button
                  className="h-14 px-6 rounded-full border border-[#FF005C]/30 flex items-center justify-center gap-2 hover:bg-[#FF005C]/10 transition-colors bg-[#1A1A1A] text-[#FF005C] font-medium"
                  onClick={removeFriend}
                  disabled={removing}
                >
                  <HeartOff className="w-5 h-5" />
                  {t.removeFriend}
                </button>
              ) : <RequestButton id={user.userId} pending={isConnectionPending()} en={en}/>}
              </div>
            {removalFailed && <p role="alert" className="mt-2 text-sm text-red-300">{labels?.removeFriendError ?? "No se pudo eliminar al amigo. Volvé a intentarlo."}</p>}
          </div>
      </FeedbackDialog>
    </ModalPortal>
  );
};
