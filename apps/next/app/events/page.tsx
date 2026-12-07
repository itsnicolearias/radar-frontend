"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Plus, Edit, Trash2 } from "lucide-react";
import { EventCard, EventCategoryFilter, BottomNav } from "@radar/ui";
import { matchesEventCategory, useEventsStore, useAuthStore } from "@radar/features";
import { eventService } from "@radar/api";
import { PlaceAttribution } from "./create/location-picker";

export default function EventsPage() {
  const t = useTranslations("eventsPage");
  const nav = useTranslations("dashboard.bottomNav");
  const locale = useLocale();
  const router = useRouter();
  const { events, setEvents, toggleInterest, selectedCategory, setSelectedCategory, setLoading, removeEvent } = useEventsStore();
  const { user } = useAuthStore();
  const [showMyEvents, setShowMyEvents] = useState(false);
  const [alertMessage, setAlertMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const categories = useMemo(
    () => [t("categories.all"), t("categories.music"), t("categories.food"), t("categories.art"), t("categories.sports"), t("categories.social")],
    [t],
  );

  useEffect(() => {
    let active = true;
    const fetchEvents = async () => {
      setLoading(true);
      try {
        const response = await eventService.getAllEvents();
        if (active) setEvents(response.rows, { count: response.count, viewerId: useAuthStore.getState().user?.userId });
      } catch (error) {
        console.error("[events] Error fetching events:", error);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchEvents();
    return () => { active = false; };
  }, [setEvents, setLoading]);

  const handleInterestClick = async (eventId: string, isInterested: boolean) => {
    try {
      if (isInterested) {
        await eventService.unmarkInterest(eventId);
      } else {
        await eventService.markInterest(eventId);
      }
      toggleInterest(eventId, user!.userId);
    } catch (error) {
      console.error("[events] Error toggling interest:", error);
    }
  };

  const filteredEvents = events.filter((event) => {
    if (showMyEvents && event.userId !== user?.userId) return false;
    if (selectedCategory && selectedCategory !== categories[0] && !matchesEventCategory(event.category, selectedCategory)) return false;
    return true;
  });

  const handleTabChange = (tab: "radar" | "chats" | "events" | "profile") => {
    router.push(`/${tab === "radar" ? "radar" : tab}`);
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm(t("confirmDelete"))) return;

    try {
      await eventService.deleteEvent(eventId);
      removeEvent(eventId);
      setAlertMessage({ type: "success", text: t("alerts.deleted") });
      setTimeout(() => setAlertMessage(null), 3000);
    } catch (error) {
      console.error("[events] Error deleting event:", error);
      setAlertMessage({ type: "error", text: t("alerts.deleteError") });
      setTimeout(() => setAlertMessage(null), 3000);
    }
  };

  return (
    <div className="min-h-screen bg-black pb-24 flex flex-col">
      <div className="absolute inset-0 bg-gradient-radial from-[#00FFB3]/5 via-transparent to-transparent pointer-events-none" />

      {alertMessage && (
        <div
          className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-full shadow-lg backdrop-blur-lg ${
            alertMessage.type === "success" ? "bg-[#00FFB3]/20 border border-[#00FFB3] text-[#00FFB3]" : "bg-[#FF005C]/20 border border-[#FF005C] text-[#FF005C]"
          }`}
        >
          {alertMessage.text}
        </div>
      )}

      <header className="relative z-10 bg-black/90 backdrop-blur-lg px-6 py-4 pt-12 top-0 border-b border-[#00FFB3]/10 lg:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl lg:text-3xl font-bold text-white">{t("title")}</h1>
            <button
              onClick={() => router.push(`/${locale}/events/create`)}
              aria-label={t("create.title")}
              className="p-2 lg:p-3 bg-[#00FFB3] rounded-full hover:bg-[#00FFB3]/90 transition-all shadow-lg shadow-[#00FFB3]/30"
            >
              <Plus className="w-6 h-6 text-black" />
            </button>
          </div>

          <EventCategoryFilter categories={categories.slice(1)} selectedCategory={selectedCategory} onCategoryChange={setSelectedCategory} />

          <div className="mt-4">
            <button
              onClick={() => setShowMyEvents(!showMyEvents)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                showMyEvents ? "bg-[#FF005C] text-white shadow-lg shadow-[#FF005C]/30" : "bg-[#1A1A1A] text-[#C5C5C5] border border-[#1DE3F2]/30"
              }`}
            >
              {showMyEvents ? t("showingMyEvents") : t("myEvents")}
            </button>
          </div>
        </div>
      </header>

      <div className="relative flex-1 px-6 py-6 overflow-y-auto lg:px-12">
        <div className="max-w-7xl mx-auto">
          {filteredEvents.some((event) => event.locationSource || event.geocodingProvider) && (
            <div className="mb-4"><PlaceAttribution /></div>
          )}
          {filteredEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-[#C5C5C5] text-lg">{t("emptyTitle")}</p>
              <p className="text-[#8B8B8B] text-sm mt-2">{t("emptySubtitle")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
              {filteredEvents.map((event) => {
                const isInterested = event?.InterestedUsers?.some((u) => u.userId === user?.userId);
                const isOwner = event.userId === user?.userId;
                return (
                  <div key={event.eventId} className="relative group">
                    <EventCard
                      title={event.title}
                      description={event.description ?? ""}
                      location={event.location ?? ""}
                      startDate={event.startDate}
                      attendeesCount={event?.InterestedUsers?.length}
                      price={event.price ?? undefined}
                      distance={event.distance}
                      category={event.category ?? undefined}
                      isInterested={isInterested}
                      isBoosted={false}
                      locale={locale === "en" ? "en-US" : "es-AR"}
                      labels={{
                        today: t("card.today"),
                        tomorrow: t("card.tomorrow"),
                        interested: t("card.interested"),
                        notInterested: t("card.notInterested"),
                        boosted: t("card.boosted"),
                      }}
                      onInterestClick={() => handleInterestClick(event.eventId, isInterested || false)}
                      onClick={() => router.push(`/events/${event.eventId}`)}
                    />
                    {isOwner && (
                      <div className="absolute top-2 right-2 flex gap-2 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/${locale}/events/create?eventId=${encodeURIComponent(event.eventId)}`);
                          }}
                          aria-label={t("edit.title")}
                          className="p-2 bg-[#00FFB3] rounded-full hover:scale-110 transition-transform shadow-lg"
                        >
                          <Edit className="w-4 h-4 text-black" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteEvent(event.eventId);
                          }}
                          className="p-2 bg-[#FF005C] rounded-full hover:scale-110 transition-transform shadow-lg"
                        >
                          <Trash2 className="w-4 h-4 text-white" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <BottomNav
        activeTab="events"
        onTabChange={handleTabChange}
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
