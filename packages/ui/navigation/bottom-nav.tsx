"use client"

import type React from "react"
import { MapPin, MessageCircle, Calendar, User } from "lucide-react"
import { cn } from "../lib/utils"
import { useUnreadMessages, claimNavCue } from "@radar/features/chat/use-unread-messages"
import { FeedbackView } from "../feedback/feedback-view"

interface BottomNavProps {
  activeTab: "radar" | "chats" | "events" | "profile"
  onTabChange: (tab: "radar" | "chats" | "events" | "profile") => void
  className?: string
  labels?: {
    radar: string
    chats: string
    events: string
    profile: string
  }
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange, className, labels }) => {
  const { count: unreadCount, cue } = useUnreadMessages()
  const text = labels ?? {
    radar: "Radar",
    chats: "Chats",
    events: "Eventos",
    profile: "Perfil",
  }

  const tabs = [
    { id: "radar" as const, label: text.radar, icon: MapPin },
    { id: "chats" as const, label: text.chats, icon: MessageCircle },
    { id: "events" as const, label: text.events, icon: Calendar },
    { id: "profile" as const, label: text.profile, icon: User },
  ]

  return (
    <nav
      className={cn(
        "relative z-20 bg-[#1A1A1A]/90 backdrop-blur-lg rounded-t-3xl px-6 py-4 shadow-lg border-t border-[#00FFB3]/20",
        className,
      )}
    >
      <div className="flex items-center justify-around ">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className="relative flex flex-col items-center gap-1.5 p-2 transition-colors"
            >
              {tab.id === "chats" && unreadCount > 0 && (
                <FeedbackView effect="unread" cue={cue} claim={claimNavCue} className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 bg-[#FF005C] rounded-full shadow-lg shadow-[#FF005C]/50 flex items-center justify-center">
                  <span className="text-white text-xs font-bold">{unreadCount > 99 ? "99+" : unreadCount}</span>
                </FeedbackView>
              )}
              <Icon className={cn("w-6 h-6 transition-colors", isActive ? "text-[#00FFB3]" : "text-[#C5C5C5]")} />
              <span
                className={cn("text-xs font-medium transition-colors", isActive ? "text-[#00FFB3]" : "text-[#C5C5C5]")}
              >
                {tab.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
