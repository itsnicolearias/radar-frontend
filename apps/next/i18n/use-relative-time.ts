import { useTranslations } from "next-intl";

export function useRelativeTime() {
  const t = useTranslations("chatPage.distance");

  return (date: string | Date) => {
    const now = new Date();
    const diffMs = now.getTime() - new Date(date).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return t("now");
    if (diffMins < 60) return t("agoMinutes", { count: diffMins });
    if (diffHours < 24) return t("agoHours", { count: diffHours });
    if (diffDays === 1) return t("yesterday");
    return t("agoDays", { count: diffDays });
  };
}
