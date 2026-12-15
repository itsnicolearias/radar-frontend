"use client";

import {proximityLabel} from "@radar/features/radar/proximity"
import {PrivateReply,RequestButton} from "./private-actions"
import { SignalCard } from "../signals/signal-card"
import { SignalBadge } from "../signals/signal-pulse"
import { signalStyle } from "../radar/radar-motion"
import type { SignalViewFeedback } from "./signal-view-feedback"
import { motion, useIsPresent } from "framer-motion";
import { User } from "lucide-react";
import type { IRadarSignal } from "@radar/types";
import React from "react";
import { formatDistance } from "../../../lib/utils/format-distance";
import {useLocale} from "next-intl"
import { useUIStore } from "@radar/features";
import { FeedbackDialog } from "../feedback/dialog"

interface SignalDetailModalProps {
  viewFeedback?: SignalViewFeedback
  isAuthor?: boolean
  signal: IRadarSignal;
  age: string;
  onClose: () => void;
  onRespond: (signal: IRadarSignal) => void;
  onViewProfile: () => void;
  isUserConnected?: boolean;
  isConnectionPending: () => boolean;
  labels?: {
    respondSignal: string;
    pending: string;
    sendRequest: string;
    viewProfile: string;
    close: string;
  };
}

export const SignalDetailModal: React.FC<SignalDetailModalProps> = ({
  signal,
  age,
  isAuthor,
  viewFeedback,
  onClose,
  onRespond,
  onViewProfile,
  isUserConnected,
  isConnectionPending,
  labels,
}) => {
  const connected=!!isUserConnected
  const en=useLocale()==="en"
  const present = useIsPresent()
  const { openModal, closeModal } = useUIStore();


  const t = labels ?? {
    respondSignal: "Responder senal",
    pending: "Pendiente",
    sendRequest: "Enviar solicitud",
    viewProfile: "Ver perfil",
    close: "Cerrar",
  };

  React.useEffect(() => {
    if (!present) return
    openModal();
    return () => closeModal();
  }, [openModal, closeModal, present]);

  return (
    <FeedbackDialog onClose={onClose} label={signal.Sender?.displayName ?? "Radar"} dismissOnBackdrop
      overlayClass="fixed inset-0 bg-black/90 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
      panelClass="max-h-[90dvh] overflow-y-auto bg-[#0F2B33] rounded-3xl p-6 w-full max-w-sm border border-[#00FFB3]/30 shadow-2xl"
    >
        <div className="flex flex-col items-center mb-6">
          <div className="relative mb-3">
            <div style={{ borderColor: viewFeedback?.unavailable ? "#555" : signalStyle.violet }} className="w-20 h-20 rounded-full bg-white flex items-center justify-center text-black font-bold text-2xl border-2 overflow-hidden">
              {signal.Sender?.Profile?.photoUrl ? (
                <img src={signal.Sender?.Profile.photoUrl || "/placeholder.svg"} alt={signal.Sender?.displayName || "U"} className="w-full h-full object-cover" />
              ) : (
                <span>{signal.Sender?.displayName?.[0]?.toUpperCase()}</span>
              )}
            </div>
            {!viewFeedback?.unavailable && <span className="absolute -right-1 -top-1"><SignalBadge /></span>}
          </div>
          <h3 className="text-white font-bold text-lg">{signal.Sender?.displayName}</h3>
          <p className="text-[#1DE3F2] text-sm flex items-center gap-1">
            <span>{proximityLabel(signal,en)}</span>
          </p>
        </div>

        <div className="mb-2"><SignalCard signal={signal} age={age} feedback={viewFeedback} /></div>

        {!isAuthor && !viewFeedback?.unavailable && <div className="space-y-3">
          <PrivateReply key={signal.signalId} signal={signal} en={en} open={()=>onRespond(signal)}/>
          {!connected&&<RequestButton id={signal.senderId} pending={isConnectionPending()} en={en}/>}
          <button
            onClick={onViewProfile}
            className="w-full h-12 rounded-full bg-[#1A1A1A] border border-[#00FFB3]/30 text-white font-medium hover:bg-[#1A1A1A]/80 transition-all flex items-center justify-center gap-2"
          >
            <User className="w-5 h-5" />
            {t.viewProfile}
          </button>
        </div>}

        <button onClick={onClose} className="w-full mt-4 text-[#C5C5C5] text-sm hover:text-white transition-colors">
          {t.close}
        </button>
    </FeedbackDialog>
  );
};
