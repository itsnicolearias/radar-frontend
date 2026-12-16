"use client";

import { SignalCard } from "../signals/signal-card"
import { SignalBadge } from "../signals/signal-pulse"
import { signalStyle } from "../radar/radar-motion"
import type { SignalViewFeedback } from "./signal-view-feedback"
import { motion, useIsPresent } from "framer-motion";
import { MessageCircle, User, Heart, Clock } from "lucide-react";
import type { IRadarSignal } from "@radar/types";
import React from "react";
import { formatDistance } from "../../../lib/utils/format-distance";
import { useConnectionStore, useUIStore } from "@radar/features";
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
  sendConnection?: () => void;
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
  sendConnection,
  isConnectionPending,
  labels,
}) => {
  const [isAnimating, setIsAnimating] = React.useState(false);
  const connected = isUserConnected ? isUserConnected : false;
  const present = useIsPresent()
  const { openModal, closeModal } = useUIStore();
  const { getLocalConnectionState, setLocalConnectionState } = useConnectionStore();

  const t = labels ?? {
    respondSignal: "Responder señal",
    pending: "Pendiente",
    sendRequest: "Enviar solicitud",
    viewProfile: "Ver perfil",
    close: "Cerrar",
  };

  const localState = getLocalConnectionState(signal.senderId);
  const isPending = localState === "pending" || isConnectionPending();

  const handleSendConnection = () => {
    if (sendConnection) {
      setIsAnimating(true);
      sendConnection();
      setLocalConnectionState(signal.senderId, "pending");
      setTimeout(() => setIsAnimating(false), 600);
    }
  };

  React.useEffect(() => {
    if (!present) return
    openModal();
    return () => closeModal();
  }, [openModal, closeModal, present]);

  return (
    <FeedbackDialog onClose={onClose} label={signal.Sender?.displayName ?? "Radar"} dismissOnBackdrop
      overlayClass="fixed inset-0 bg-black/90 backdrop-blur-sm z-[9999] flex items-center justify-center p-8"
      panelClass="bg-[#0F2B33] rounded-3xl p-6 w-full max-w-sm border border-[#00FFB3]/30 shadow-2xl"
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
            <span>{formatDistance(signal.distance)}</span>
          </p>
        </div>

        <div className="mb-2"><SignalCard signal={signal} age={age} feedback={viewFeedback} /></div>

        {!isAuthor && !viewFeedback?.unavailable && <div className="space-y-3">
          {connected ? (
            <button
              onClick={() => onRespond(signal)}
              className="w-full h-12 rounded-full bg-gradient-to-r from-[#00FFB3] to-[#1DE3F2] text-black font-semibold hover:shadow-lg transition-all duration-300 shadow-[#00FFB3]/30 flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-5 h-5" />
              {t.respondSignal}
            </button>
          ) : isPending ? (
            <button
              className="flex-1 h-14 rounded-full border border-yellow-500/30 flex items-center justify-center gap-2 bg-yellow-500/10 text-yellow-500 font-medium cursor-not-allowed"
              disabled
            >
              <Clock className="w-5 h-5" />
              {t.pending}
            </button>
          ) : (
            <motion.button
              onClick={handleSendConnection}
              className="w-full h-12 rounded-full border border-[#FF005C]/30 text-[#FF005C] font-semibold hover:bg-[#FF005C]/10 transition-all flex items-center justify-center gap-2 bg-[#1A1A1A]"
              animate={isAnimating ? { scale: [1, 1.05, 1] } : {}}
              transition={{ duration: 0.3 }}
            >
              <Heart className="w-5 h-5" />
              {t.sendRequest}
            </motion.button>
          )}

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
