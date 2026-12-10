"use client";

import { acceptConnection } from "@radar/features/connection/accept-connection"
import { useDirectoryProfile } from "@radar/features/connection/use-directory-profile"
import { UserDirectory } from "@radar/ui/connections/user-directory"
import { showFeedback } from "@radar/features/notifications/use-feedback-store"
import { DialogPresence } from "@radar/ui/feedback/dialog"
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { MessageCircle, Users, Check, X, Crown } from "lucide-react";
import { motion } from "framer-motion";
import { useChatStore, useConnectionStore, useSocketEvent, useProfileViewsStore, useAuthStore } from "@radar/features";
import { messageService, connectionService, profileViewService } from "@radar/api";
import type { IConnectionResponse, IUserProfilePreview } from "@radar/types";
import { BottomNav, UserProfileModal } from "@radar/ui";
import { formatDistance } from "../../../../lib/utils/format-distance";

import { FeedbackView } from "@radar/ui/feedback/feedback-view"
import { useAcceptedConnectionNotifications } from "@radar/features/notifications/use-accepted-connection-notifications"
import { claimUnreadCue } from "@radar/features/chat/use-unread-messages"

export default function ChatsPage() {
  const t = useTranslations("chatPage");
  const nav = useTranslations("dashboard.bottomNav");
  const profileT = useTranslations("profilePage.userProfile");
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"chats" | "solicitudes" | "conectados">("chats");
  const [selectedUser, setSelectedUser] = useState<IUserProfilePreview | null>(null);
  const openDirectoryProfile = useDirectoryProfile(setSelectedUser, activeTab === "conectados")
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  const { user, token } = useAuthStore();
  const { chats, setChats, unreadCues } = useChatStore();
  const { connections, pendingRequests, setConnections, setPendingRequests, myPendingRequests, setMyPendingRequests } = useConnectionStore();
  const { profileViews, setProfileViews } = useProfileViewsStore();
  const { unreadAcceptedNotifications, markingNotificationIds, markNotificationAsRead } = useAcceptedConnectionNotifications();

  useEffect(() => {
    if (!token) return;
    let active = true;

    const fetchData = async () => {
      try {
        const [chatsData, connectionsData, requestsData, viewsData, pendingData] = await Promise.all([
          messageService.getConversations(),
          connectionService.getAcceptedConnections(),
          connectionService.getPendingConnections(),
          profileViewService.getProfileViews(),
          connectionService.getMyPendingConnections(),
        ]);
        if (!active || token !== useAuthStore.getState().token) return;
        setChats(chatsData);
        setConnections(connectionsData);
        setPendingRequests(requestsData);
        setProfileViews(viewsData);
        setMyPendingRequests(pendingData);
      } catch (error) {
        console.error("[chats] Error fetching chats data:", error);
      }
    };

    fetchData();
    return () => { active = false };
  }, [setChats, setConnections, setPendingRequests, setProfileViews, setMyPendingRequests, token]);

  useSocketEvent<IConnectionResponse>(
    "new-connection-request",
    (connection) => {
      setPendingRequests([connection, ...pendingRequests]);
    },
    [pendingRequests, setPendingRequests],
  );

  const handleTabChange = (tab: "radar" | "chats" | "events" | "profile") => {
    router.push(`/${tab === "radar" ? "radar" : tab}`);
  };

  const formatTimestamp = (date: string) => {
    const messageDate = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - messageDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${diffMins}m`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h`;
    return messageDate.toLocaleDateString(undefined, { day: "2-digit", month: "2-digit" });
  };

  const formatRelativeTime = (date: string | Date) => {
    const now = new Date();
    const diffMs = now.getTime() - new Date(date).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return t("distance.now");
    if (diffMins < 60) return t("distance.agoMinutes", { count: diffMins });
    if (diffHours < 24) return t("distance.agoHours", { count: diffHours });
    if (diffDays === 1) return t("distance.yesterday");
    return t("distance.agoDays", { count: diffDays });
  };

  const handleAcceptConnection = async (connectionId: string) => {
    try {
      if (!await acceptConnection(connectionId)) return
      showFeedback(t("request.accepted"), "success");
    } catch (error) {
      console.error("[chats] Error accepting connection:", error);
    }
  };

  const handleRejectConnection = async (connectionId: string) => {
    try {
      await connectionService.deleteConnection(connectionId);
      setPendingRequests(pendingRequests.filter((r) => r.connectionId !== connectionId));
    } catch (error) {
      console.error("[chats] Error rejecting connection:", error);
    }
  };

  const isConnectionPending = (userId: string) => myPendingRequests.some((c) => c.receiverId === userId);
  const formatProfileDistance = (distance?: number) => {
    if (distance == null) return profileT("near");
    const displayDistance = distance < 50 ? 50 : distance;
    if (displayDistance < 1000) return profileT("distanceMeters", { count: Math.round(displayDistance) });
    return profileT("distanceKm", { count: (displayDistance / 1000).toFixed(1) });
  };

  return (
    <div className="h-screen bg-black flex flex-col relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(circle at 50% 50%, rgba(0, 255, 179, 0.12) 0%, transparent 70%)" }} />

      <header className="relative z-10 bg-[#1A1A1A]/50 backdrop-blur-lg p-6 pb-4 border-b border-[#00FFB3]/20">
        <h1 className="text-2xl font-bold text-white">{nav("chats")}</h1>
      </header>

      <div className="relative z-10 flex bg-[#1A1A1A] backdrop-blur-sm rounded-full p-1 mx-6 mt-4 mb-4 border border-[#00FFB3]/20">
        <button
          onClick={() => setActiveTab("chats")}
          className={`flex-1 py-3 rounded-full transition-all duration-300 flex items-center justify-center gap-2 relative ${
            activeTab === "chats" ? "bg-linear-to-r from-[#00FFB3] to-[#1DE3F2] text-black shadow-lg" : "text-white/70"
          }`}
        >
          <MessageCircle className="w-4 h-4" />
          <span className="text-sm font-medium">{t("tabs.chats")}</span>
        </button>

        <button
          onClick={() => setActiveTab("solicitudes")}
          className={`flex-1 py-3 rounded-full transition-all duration-300 flex items-center justify-center gap-2 relative ${
            activeTab === "solicitudes" ? "bg-linear-to-r from-[#00FFB3] to-[#1DE3F2] text-black shadow-lg" : "text-white/70"
          }`}
        >
          <Users className="w-4 h-4" />
          <span className="text-sm font-medium">{t("tabs.requests")}</span>
          {pendingRequests.length + unreadAcceptedNotifications.length > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#FF005C] rounded-full text-white text-xs flex items-center justify-center font-bold">{pendingRequests.length + unreadAcceptedNotifications.length}</span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("conectados")}
          className={`flex-1 py-3 rounded-full transition-all duration-300 flex items-center justify-center gap-2 ${
            activeTab === "conectados" ? "bg-linear-to-r from-[#00FFB3] to-[#1DE3F2] text-black shadow-lg" : "text-white/70"
          }`}
        >
          <Check className="w-4 h-4" />
          <span className="text-sm font-medium">{t("tabs.connected")}</span>
        </button>
      </div>

      <div className="relative flex-1 overflow-y-auto px-6 pb-24">
        {activeTab === "chats" && (
          <div className="space-y-3">
            {chats.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                <p className="text-[#C5C5C5]">{t("emptyChats.title")}</p>
                <p className="text-sm text-white/50 mt-2">{t("emptyChats.subtitle")}</p>
              </div>
            ) : (
              chats.map((chat, index) => (
                <motion.div
                  key={chat.conversationId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => router.push(`/chats/${chat.user.userId}`)}
                  className="bg-[#1A1A1A] border border-[#00FFB3]/20 rounded-2xl p-4 cursor-pointer hover:border-[#00FFB3]/50 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0">
                      <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center border-2 border-[#00FFB3]/50 overflow-hidden">
                        {chat.user.Profile?.photoUrl ? (
                          <img src={chat.user.Profile.photoUrl || "/placeholder.svg"} alt={chat.user.displayName} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-[#1A1A1A] font-semibold text-base">{chat.user.displayName?.[0] || "U"}</span>
                        )}
                      </div>
                      {chat.unreadCount > 0 && <FeedbackView effect="unread" cue={unreadCues[chat.conversationId]} claim={claimUnreadCue} className="absolute -top-1 -right-1 w-5 h-5 bg-[#FF005C] rounded-full text-white text-xs flex items-center justify-center font-bold">{chat.unreadCount}</FeedbackView>}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-semibold text-white">{chat.user.displayName}</h3>
                        {chat.lastMessage && <span className="text-xs text-[#C5C5C5]">{formatTimestamp(String(chat.lastMessage.createdAt))}</span>}
                      </div>
                      {chat.lastMessage && <p className="text-sm text-[#C5C5C5] truncate">{chat.lastMessage.content}</p>}
                      <div className="flex items-center gap-1 mt-1">
                        <div className="w-2 h-2 bg-[#1DE3F2] rounded-full" />
                        <span className="text-xs text-[#1DE3F2]">{formatDistance(chat.user.distance)}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}

        {activeTab === "solicitudes" && (
          <div className="space-y-4">
            {unreadAcceptedNotifications.map((notification) => (
              <article key={notification.notificationId} className="flex items-start justify-between gap-4 rounded-2xl border border-[#00FFB3]/30 bg-[#00FFB3]/10 p-4">
                <div>
                  <p className="font-semibold text-white">{t("request.accepted")}</p>
                  <p className="mt-1 text-sm text-white/70">{notification.message}</p>
                  <time className="mt-2 block text-xs text-white/50" dateTime={String(notification.createdAt)}>
                    {formatTimestamp(String(notification.createdAt))}
                  </time>
                </div>
                <button
                  type="button"
                  onClick={() => markNotificationAsRead(notification.notificationId)}
                  disabled={markingNotificationIds.includes(notification.notificationId)}
                  className="shrink-0 rounded-full border border-white/20 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/10 disabled:opacity-50"
                  aria-label={t("acceptedNotification.markAsReadLabel")}
                >
                  {markingNotificationIds.includes(notification.notificationId) ? t("acceptedNotification.saving") : t("acceptedNotification.markAsRead")}
                </button>
              </article>
            ))}
            {pendingRequests.length === 0 && unreadAcceptedNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                <p className="text-[#C5C5C5]">{t("emptyRequests.title")}</p>
              </div>
            ) : (
              pendingRequests.map((request, index) => (
                <motion.div
                  key={request.connectionId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="rounded-2xl p-5 bg-gradient-to-br from-[#00FFB3]/10 to-[#1DE3F2]/5 border border-[#00FFB3]/30 cursor-pointer"
                  onClick={() => request.Sender?.userId && setSelectedUser({ ...request.Sender, userId: request.Sender.userId })}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center border-2 border-[#00FFB3] overflow-hidden">
                      {request.Sender?.Profile?.photoUrl ? (
                        <img src={request.Sender.Profile.photoUrl || "/placeholder.svg"} alt={request.Sender.displayName?.trim() || profileT("unnamed")} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-[#1A1A1A] font-bold text-lg">{request.Sender?.displayName?.trim()[0] || "U"}</span>
                      )}
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <h3 className="font-semibold text-white text-base">
                            {request.Sender?.Profile?.showAge === true && request.Sender.Profile.age != null
                              ? `${request.Sender.displayName?.trim() || profileT("unnamed")}, ${request.Sender.Profile.age}`
                              : request.Sender?.displayName?.trim() || profileT("unnamed")}
                          </h3>
                          <div className="flex items-center gap-1 mt-1">
                            <div className="w-2 h-2 bg-[#1DE3F2] rounded-full" />
                            <span className="text-xs text-[#1DE3F2]">{formatDistance(request.Sender?.distance)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2 mt-4">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAcceptConnection(request.connectionId);
                          }}
                          className="flex-1 h-10 rounded-xl bg-gradient-to-r from-[#00FFB3] to-[#1DE3F2] text-black font-medium shadow-lg shadow-[#00FFB3]/30 hover:scale-105 transition-transform"
                        >
                          {t("request.accept")}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRejectConnection(request.connectionId);
                          }}
                          className="flex-1 h-10 rounded-xl bg-[#1A1A1A] border border-[#FF005C]/30 hover:bg-[#FF005C]/10 text-[#FF005C] transition-all"
                        >
                          <X className="w-4 h-4 inline mr-1" />
                          {t("request.reject")}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}

        {activeTab === "conectados" && (
          <UserDirectory onSelect={openDirectoryProfile} labels={{
            open: t("directory.open"), close: t("directory.close"), placeholder: t("directory.placeholder"),
            loading: t("directory.loading"), empty: t("directory.empty"), error: t("directory.error"),
            retry: t("directory.retry"), more: t("directory.more"), unnamed: profileT("unnamed"),
          }}>
          <div>
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-10 h-10 bg-[#1A1A1A] rounded-full flex items-center justify-center border border-[#00FFB3]/30">
                  <Users className="w-5 h-5 text-[#1DE3F2]" />
                </div>
                <h2 className="text-white font-semibold">{t("profileViews.title")}</h2>
              </div>

              <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                {profileViews.map((view, index) => {
                  const viewer = view.Viewer;
                  const name = viewer?.displayName?.trim() || profileT("unnamed");
                  const photoUrl = viewer?.Profile?.photoUrl;

                  return (
                    <motion.div
                      key={view.profileViewId}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.1 }}
                      className={`shrink-0 text-center cursor-pointer ${index > 2 ? "blur-sm opacity-30" : ""}`}
                      onClick={() => viewer && setSelectedUser(viewer)}
                      inert={index > 2}
                    >
                      <div className="relative">
                        <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center border-2 border-[#1DE3F2] shadow-lg shadow-[#1DE3F2]/30 overflow-hidden">
                          {photoUrl ? (
                            <img src={photoUrl} alt={name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[#1A1A1A] font-semibold text-lg">{name[0].toUpperCase()}</span>
                          )}
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-[#1DE3F2] border-2 border-black rounded-full" />
                      </div>
                      <p className="text-white text-xs font-medium mt-2">{name}</p>
                      <p className="text-[#1DE3F2] text-xs">{formatRelativeTime(view.createdAt)}</p>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 rounded-2xl bg-linear-to-r from-[#00FFB3] to-[#1DE3F2] cursor-pointer hover:scale-[1.02] transition-transform"
              onClick={() => setShowPremiumModal(true)}
            >
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-black" />
                <p className="text-black font-semibold flex-1">{t("premium.title")}</p>
              </div>
            </motion.div>

            <div className="space-y-3">
              {connections.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <p className="text-[#C5C5C5]">{t("emptyConnected.title")}</p>
                </div>
              ) : (
                connections.map((connection, index) => {
                  const connectedUser = connection.senderId === user?.userId ? connection.Receiver : connection.Sender;
                  return (
                    <motion.div
                      key={connection.connectionId}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => connectedUser?.userId && setSelectedUser({ ...connectedUser, userId: connectedUser.userId })}
                      className="bg-[#1A1A1A] border border-[#00FFB3]/20 rounded-2xl p-4 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center border-2 border-[#00FFB3]/50 overflow-hidden">
                          {connectedUser?.Profile?.photoUrl ? (
                            <img src={connectedUser.Profile.photoUrl || "/placeholder.svg"} alt={connectedUser.displayName} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[#1A1A1A] font-semibold">{connectedUser.displayName?.[0] || "A"}</span>
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-white">{connectedUser.displayName}</h3>
                          <div className="flex items-center gap-1 mt-1">
                            <div className="w-2 h-2 bg-[#1DE3F2] rounded-full" />
                            <span className="text-xs text-[#1DE3F2]">{formatDistance(connectedUser.distance)}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => router.push(`/chats/${connectedUser.userId}`)}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00FFB3] to-[#1DE3F2] text-black font-medium shadow-lg shadow-[#00FFB3]/30 hover:scale-105 transition-transform flex items-center gap-2"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>{t("tabs.chats")}</span>
                      </button>
                    </motion.div>
                  );
                })
              )}
            </div>
          </div>
          </UserDirectory>
        )}
      </div>

      <DialogPresence>
        {selectedUser && (
          <UserProfileModal
            user={selectedUser}
            onClose={() => setSelectedUser(null)}
            onMessage={() => {
              setSelectedUser(null);
              router.push(`/chats/${selectedUser.userId}`);
            }}
            sendConnection={async () => {
              try {
                await connectionService.createConnection(selectedUser.userId);
              } catch (error) {
                console.error("[chats] Error sending connection:", error);
              }
            }}
            isConnectionPending={() => isConnectionPending(selectedUser.userId)}
            labels={{
              near: profileT("near"),
              unnamed: profileT("unnamed"),
              distanceMeters: (count) => profileT("distanceMeters", { count }),
              distanceKm: (count) => profileT("distanceKm", { count }),
              distanceLabel: (distance) => formatProfileDistance(distance),
              interests: profileT("interests"),
              about: profileT("about"),
              message: profileT("message"),
              removeFriend: profileT("removeFriend"),
              removeFriendError: profileT("removeFriendError"),
              pending: profileT("pending"),
              sendRequest: profileT("sendRequest"),
            }}
          />
        )}
      </DialogPresence>

      {showPremiumModal && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-6"
          onClick={() => setShowPremiumModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#1A1A1A] border border-[#00FFB3]/30 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold text-white mb-2">{t("premium.title")}</h3>
            <p className="text-[#C5C5C5] text-sm mb-6">{t("premium.unlockProfileViews")}</p>
            <div className="flex gap-3">
              <button className="flex-1 h-11 rounded-xl border border-white/20 text-white" onClick={() => setShowPremiumModal(false)}>
                {t("premium.close")}
              </button>
              <button className="flex-1 h-11 rounded-xl bg-gradient-to-r from-[#00FFB3] to-[#1DE3F2] text-black font-semibold">
                {t("premium.cta")}
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNav
        activeTab="chats"
        onTabChange={(tab) => router.push(`/${tab === "chats" ? "chats" : tab}`)}
        labels={{ radar: nav("radar"), chats: nav("chats"), events: nav("events"), profile: nav("profile") }}
      />
    </div>
  );
}
