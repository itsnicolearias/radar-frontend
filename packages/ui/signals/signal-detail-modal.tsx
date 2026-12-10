"use client";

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
  onClose: () => void;
  onRespond: (signal: IRadarSignal) => void;
  onViewProfile: () => void;
  isUserConnected?: boolean;
  sendConnection?: () => void;
  isConnectionPending: () => boolean;
  labels?: {
    now: string;
    agoMinutes: (count: number) => string;
    agoHours: (count: number) => string;
    yesterday: string;
    agoDays: (count: number) => string;
    respondSignal: string;
    pending: string;
    sendRequest: string;
    viewProfile: string;
    close: string;
  };
}

export const SignalDetailModal: React.FC<SignalDetailModalProps> = ({
  signal,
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
    now: "Ahora",
    agoMinutes: (count: number) => `Hace ${count}m`,
    agoHours: (count: number) => `Hace ${count}h`,
    yesterday: "Ayer",
    agoDays: (count: number) => `Hace ${count} dias`,
    respondSignal: "Responder senal",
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

  const formatRelativeTime = (date: string | Date) => {
    const now = new Date();
    const diffMs = now.getTime() - new Date(date).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return t.now;
    if (diffMins < 60) return t.agoMinutes(diffMins);
    if (diffHours < 24) return t.agoHours(diffHours);
    if (diffDays === 1) return t.yesterday;
    return t.agoDays(diffDays);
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
            <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center text-black font-bold text-2xl border-2 border-[#FF005C] overflow-hidden">
              {signal.Sender?.Profile?.photoUrl ? (
                <img src={signal.Sender?.Profile.photoUrl || "/placeholder.svg"} alt={signal.Sender?.displayName || "U"} className="w-full h-full object-cover" />
              ) : (
                <span>{signal.Sender?.displayName?.[0]?.toUpperCase()}</span>
              )}
            </div>
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-[#1DE3F2] border-2 border-[#0F2B33] rounded-full shadow-lg shadow-[#1DE3F2]/50" />
          </div>
          <h3 className="text-white font-bold text-lg">{signal.Sender?.displayName}</h3>
          <p className="text-[#1DE3F2] text-sm flex items-center gap-1">
            <span>{formatDistance(signal.distance)}</span>
          </p>
        </div>

        <div className="bg-[#1A1A1A] rounded-2xl p-4 mb-2 border border-[#FF005C]/30">
          <p className="text-white font-semibold text-center flex items-center justify-center gap-2">{signal.note}</p>
          <p className="text-[#C5C5C5] text-xs text-center">{formatRelativeTime(signal.createdAt)}</p>
          {viewFeedback?.text && <p role="status" className="mt-1 text-center text-xs text-[#1DE3F2]">{viewFeedback.text}</p>}
          {viewFeedback?.retry && (
            <button type="button" onClick={viewFeedback.retry} className="mt-2 w-full text-sm text-[#1DE3F2]">
              {viewFeedback.retryLabel}
            </button>
          )}
        </div>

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
