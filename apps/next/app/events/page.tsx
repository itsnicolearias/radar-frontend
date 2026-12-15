"use client";

import { useEventInterest } from "@radar/features/events/use-event-interest"
import { showFeedback } from "@radar/features/notifications/use-feedback-store"
import { DialogPresence } from "@radar/ui/feedback/dialog"
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Plus, Edit, Trash2 } from "lucide-react";
import { EventCard, EventCategoryFilter, BottomNav } from "@radar/ui";
import { eventListCategories, useEventsList, useEventsStore, useAuthStore } from "@radar/features";
import { eventService } from "@radar/api";
import type { IEventResponse } from "@radar/types";
import { canEditOwnEvent, canManageEvent } from "../../../../packages/features/events/event-source";
import { EventDetailModal } from "../../../../packages/ui/events/event-detail-modal";
import { isRadarEventInProgress } from "../../../../packages/features/events/radar-event-status";
import { PlaceAttribution } from "./create/location-picker";

export default function EventsPage() {
  return <Suspense><EventsList /></Suspense>;
}

function EventsList() {
  const t = useTranslations("eventsPage");
  const detail = useTranslations("dashboard.radar");
  const nav = useTranslations("dashboard.bottomNav");
  const locale = useLocale();
  const router = useRouter();
  const {
    events, now, showMyEvents, setShowMyEvents, selectedCategory, setSelectedCategory,
    radius, radiusOptions, setRadius, missingLocation, radiusUnavailable, isLoading, hasError, hasMore, loadMore,
  } = useEventsList();
  const { removeEvent } = useEventsStore();
  const { user } = useAuthStore();
  const detailId = useSearchParams().get("detail") ?? undefined;
  const [selection, setSelection] = useState<string | null>(null);
  const selectedEventId = detailId ?? selection;
  const ownedEvent = useEventsStore((state) => state.myEvents.find((event) => event.eventId === selectedEventId));
  const selectedEvent = events.find((event) => event.eventId === selectedEventId) ?? ownedEvent;
  const closeDetails = () => {
    setSelection(null);
    if (detailId) router.replace(`/${locale}/events`, { scroll: false });
  };
  const numberLocale = locale === "en" ? "en-US" : "es-AR";

  const { changeInterest, pending, claimInterest, interestCue } = useEventInterest(() => {
    showFeedback(t("alerts.interestError"), "error")
  })

  const handleTabChange = (tab: "radar" | "chats" | "events" | "profile") => {
    router.push(`/${locale}/${tab}`);
  };

  const handleDeleteEvent = async (event: IEventResponse) => {
    if (!canManageEvent(event, user?.userId, "canDelete") || !confirm(t("confirmDelete"))) return;
    const { eventId } = event;

    try {
      await eventService.deleteEvent(eventId);
      removeEvent(eventId);
      showFeedback(t("alerts.deleted"), "success");
    } catch (error) {
      console.error("[events] Error deleting event:", error);
      showFeedback(t("alerts.deleteError"), "error");
    }
  };

  return (
    <div className="min-h-screen bg-black pb-24 flex flex-col">
      <div className="absolute inset-0 bg-gradient-radial from-[#00FFB3]/5 via-transparent to-transparent pointer-events-none" />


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

          <EventCategoryFilter
            categories={eventListCategories}
            allLabel={t("categories.all")}
            getCategoryLabel={(category) => t(`categories.${category as typeof eventListCategories[number]}`)}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
          />

          {!showMyEvents && (
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t("radius")}>
              {radiusOptions.map((meters) => (
                <button key={meters} type="button" aria-pressed={radius === meters}
                  onClick={() => setRadius(meters)}
                  className={`rounded-full border border-[#00FFB3]/20 px-4 py-2 text-sm ${radius === meters ? "bg-[#00FFB3] text-black" : "bg-[#1A1A1A] text-white"}`}>
                  {(meters / 1000).toLocaleString(numberLocale)} km
                </button>
              ))}
            </div>
          )}

          <div className="mt-4">
            <button
              onClick={() => setShowMyEvents(!showMyEvents)}
              aria-pressed={showMyEvents}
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
          {events.some((event) => event.locationSource || event.geocodingProvider) && (
            <div className="mb-4"><PlaceAttribution /></div>
          )}
          {missingLocation && (
            <div className="py-16 text-center" role="status">
              <p className="text-[#C5C5C5] text-lg">{t("locationTitle")}</p>
              <p className="text-[#8B8B8B] text-sm mt-2">{t("locationSubtitle")}</p>
            </div>
          )}
          {radiusUnavailable && <p className="py-16 text-center text-[#C5C5C5]" role="status">{t("radiusUnavailable")}</p>}
          {events.length === 0 && !isLoading && !hasError && !missingLocation && !radiusUnavailable && !hasMore && (
            <div className="py-16 text-center" role="status">
              <p className="text-[#C5C5C5] text-lg">{t(showMyEvents ? "emptyOwnTitle" : "emptyTitle")}</p>
            </div>
          )}
          {events.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
              {events.map((event) => {
                const isInterested = event?.InterestedUsers?.some((u) => u.userId === user?.userId);
                const canEdit = canEditOwnEvent(event, user?.userId);
                const canDelete = canManageEvent(event, user?.userId, "canDelete");
                return (
                  <EventCard
                    key={event.eventId}
                    event={event}
                    status={Number.isFinite(Date.parse(event.startDate))
                      ? t(isRadarEventInProgress(event, now) ? "card.inProgress" : "card.upcoming")
                      : undefined}
                    isInterested={isInterested}
                    interestPending={pending.has(event.eventId)}
                    interestCue={interestCue(event.eventId)}
                    claimInterest={claimInterest}
                    locale={numberLocale}
                    labels={{
                      start: t("card.start"),
                      end: t("card.end"),
                      missing: t("card.missing"),
                      interested: t("card.interested"),
                      notInterested: t("card.notInterested"),
                    }}
                    onInterestClick={() => changeInterest(event.eventId, isInterested || false)}
                    onClick={() => setSelection(event.eventId)}
                    actions={(canEdit || canDelete) && (
                      <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-3">
                        {canEdit && <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/${locale}/events/create?eventId=${encodeURIComponent(event.eventId)}`);
                          }}
                          className="inline-flex items-center gap-2 rounded-full border border-[#00FFB3]/40 px-3 py-2 text-sm font-semibold text-[#00FFB3] hover:bg-[#00FFB3]/10"
                        >
                          <Edit className="size-4" aria-hidden="true" />
                          {t("edit.title")}
                        </button>}
                        {canDelete && <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteEvent(event);
                          }}
                          aria-label={t("deleteEvent")}
                          className="p-2 bg-[#FF005C] rounded-full hover:scale-110 transition-transform shadow-lg"
                        >
                          <Trash2 className="w-4 h-4 text-white" />
                        </button>}
                      </div>
                    )}
                  />
                );
              })}
            </div>
          )}
          {(isLoading || hasError || hasMore) && (
            <div className="mt-6 flex flex-col items-center gap-3 text-center text-[#C5C5C5]" aria-live="polite">
              {isLoading && <p>{t("loading")}</p>}
              {hasError && <p>{t("loadError")}</p>}
              {(hasError || hasMore) && (
                <button type="button" onClick={loadMore} className="rounded-full border border-[#00FFB3]/30 px-4 py-2 text-[#00FFB3]">
                  {t(hasError ? "retry" : "loadMore")}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <DialogPresence>
        {selectedEvent && (
          <EventDetailModal
            event={selectedEvent}
            onEdit={(eventId) => router.push(`/${locale}/events/create?eventId=${encodeURIComponent(eventId)}&fromDetail=1`)}
            editLabel={locale === "en" ? "Edit" : "Editar"}
            onClose={closeDetails}
            inProgress={isRadarEventInProgress(selectedEvent, now)}
            labels={{
              location: detail("eventDetail.location"),
              date: detail("eventDetail.date"),
              endDate: detail("eventDetail.endDate"),
              category: detail("eventDetail.category"),
              distance: detail("eventDetail.distance"),
              missing: detail("eventDetail.missing"),
              inProgress: detail("eventDetail.inProgress"),
              close: detail("close"),
              dateLocale: detail("eventDetail.dateLocale"),
              readMore: detail("eventDetail.readMore"),
              readLess: detail("eventDetail.readLess"),
            }}
          />
        )}
      </DialogPresence>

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
