"use client";

import { motion, MotionConfig } from "framer-motion";
import localFont from "next/font/local";
import { LandingHeader, LandingIntro } from "./_landing/intro";
import styles from "./_landing/landing.module.css";
import { useLocale, useTranslations } from "next-intl";
import { RadarIcon, Users, MessageCircle, Calendar, Shield, MapPin, Check } from "lucide-react";

const inter = localFont({
  src: "./_landing/inter-latin.woff2",
  weight: "100 900",
  display: "swap",
});

function Features() {
  const t = useTranslations("landing");

  const features = [
    {
      icon: RadarIcon,
      title: t("features.items.realTime.title"),
      description: t("features.items.realTime.description"),
    },
    {
      icon: Users,
      title: t("features.items.profiles.title"),
      description: t("features.items.profiles.description"),
    },
    {
      icon: MessageCircle,
      title: t("features.items.chats.title"),
      description: t("features.items.chats.description"),
    },
    {
      icon: Calendar,
      title: t("features.items.nearbyEvents.title"),
      description: t("features.items.nearbyEvents.description"),
    },
    {
      icon: Shield,
      title: t("features.items.privacy.title"),
      description: t("features.items.privacy.description"),
    },
    {
      icon: MapPin,
      title: t("features.items.geolocation.title"),
      description: t("features.items.geolocation.description"),
    },
  ];

  return (
    <section id="funcionalidades" className="relative py-14 sm:py-20 lg:py-28 px-4 sm:px-6 lg:px-8 bg-black">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(circle at 50% 50%, rgba(0, 255, 179, 0.08) 0%, transparent 70%)",
        }}
      />
      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div
          className="mb-10 sm:mb-14 lg:mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <div className="rounded-2xl sm:rounded-3xl border border-[#00FFB3]/20 bg-[#11151A]/80 p-5 sm:p-7 lg:p-8">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-3 sm:mb-4 text-balance">
              {t("about.title")}
            </h2>
            <p className="text-sm sm:text-base lg:text-lg text-[#C5C5C5] leading-relaxed max-w-4xl">{t("about.text")}</p>
          </div>
          <p className="text-lg sm:text-2xl lg:text-3xl font-semibold text-white text-center mt-7 sm:mt-9">{t("features.title")}</p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              className="h-full p-5 sm:p-6 bg-[#171B20] border border-[#00FFB3]/20 rounded-2xl hover:border-[#00FFB3]/50 transition-all hover:shadow-lg hover:shadow-[#00FFB3]/10"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-[#00FFB3] to-[#1DE3F2] rounded-full flex items-center justify-center mb-4 sm:mb-5">
                <feature.icon className="w-6 h-6 sm:w-7 sm:h-7 text-black" />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white mb-2 sm:mb-3 leading-snug">{feature.title}</h3>
              <p className="text-sm sm:text-base text-[#C5C5C5] leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Events() {
  const t = useTranslations("landing");

  const eventsList = [
    {
      icon: Calendar,
      title: t("events.cards.concert"),
      distance: "2.5",
      interested: 156,
      color: "bg-[#FF005C]",
    },
    {
      icon: Users,
      title: t("events.cards.meetup"),
      distance: "1.2",
      interested: 89,
      color: "bg-[#1DE3F2]",
    },
    {
      icon: MapPin,
      title: t("events.cards.fair"),
      distance: "3.8",
      interested: 234,
      color: "bg-[#00FFB3]",
    },
  ];

  const benefits = [
    t("events.benefits.one"),
    t("events.benefits.two"),
    t("events.benefits.three"),
    t("events.benefits.four"),
  ];

  return (
    <section id="eventos" className="relative py-14 sm:py-20 lg:py-28 px-4 sm:px-6 lg:px-8 bg-black">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-16 items-start">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-bold text-white mb-3 sm:mb-4 text-balance">
              {t("events.title")}
            </h2>
            <h3 className="text-lg sm:text-2xl lg:text-3xl font-semibold text-white mb-4 sm:mb-5 leading-snug">
              {t("events.heading")}
            </h3>
            <p className="text-sm sm:text-base lg:text-lg text-[#C5C5C5] mb-6 sm:mb-8 leading-relaxed">{t("events.text")}</p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {benefits.map((benefit, index) => (
                <motion.li
                  key={index}
                  className="flex items-start gap-3 p-3 sm:p-4 rounded-xl border border-[#00FFB3]/15 bg-[#12161B]"
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Check className="w-5 h-5 text-[#00FFB3] shrink-0 mt-0.5" />
                  <span className="text-sm text-[#C5C5C5] leading-relaxed">{benefit}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            className="bg-gradient-to-br from-[#0F2B33] to-[#1A1A1A] rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 border border-[#00FFB3]/20"
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="space-y-3 sm:space-y-4">
              {eventsList.map((event, index) => (
                <motion.div
                  key={index}
                  className="p-3 sm:p-4 bg-[#13181D] border border-[#00FFB3]/20 rounded-xl sm:rounded-2xl flex items-start gap-3 sm:gap-4 hover:border-[#00FFB3]/50 transition-all cursor-pointer"
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{ scale: 1.02 }}
                >
                  <div
                    className={`w-10 h-10 sm:w-12 sm:h-12 ${event.color} rounded-lg flex items-center justify-center shrink-0`}
                  >
                    <event.icon className="w-5 h-5 sm:w-6 sm:h-6 text-black" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <h4 className="font-semibold text-white text-sm sm:text-base leading-snug">{event.title}</h4>
                    <div className="flex flex-wrap gap-2 text-[11px] sm:text-xs text-[#D5D5D5]">
                      <span className="px-2.5 py-1 rounded-full border border-[#00FFB3]/30 bg-[#0F1418]">
                        {t("events.cards.away", { distance: t("events.cards.distanceKm", { distance: event.distance }) })}
                      </span>
                      <span className="px-2.5 py-1 rounded-full border border-[#00FFB3]/30 bg-[#0F1418]">
                        {t("events.cards.interested", { count: event.interested })}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  const t = useTranslations("landing");
  const locale = useLocale();

  return (
    <footer className="bg-[#0A0E12] border-t border-[#00FFB3]/20 text-white py-12 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-gradient-to-br from-[#00FFB3] to-[#1DE3F2] rounded-full flex items-center justify-center">
                <RadarIcon className="w-5 h-5 text-black" />
              </div>
              <span className="text-xl font-bold">{t("brand")}</span>
            </div>
            <p className="text-sm text-[#C5C5C5]">{t("footer.tagline")}</p>
          </div>

          <div>
            <h4 className="font-bold mb-4 text-sm">{t("footer.product")}</h4>
            <ul className="space-y-2 text-[#C5C5C5] text-sm">
              <li>
                <a href="#funcionalidades" className="hover:text-[#00FFB3] transition-colors">
                  {t("nav.features")}
                </a>
              </li>
              <li>
                <a href="#eventos" className="hover:text-[#00FFB3] transition-colors">
                  {t("nav.events")}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-4 text-sm">{t("footer.legal")}</h4>
            <ul className="space-y-2 text-[#C5C5C5] text-sm">
              <li>
                <a href={`/${locale}/privacy-policy`} className="hover:text-[#00FFB3] transition-colors">
                  {t("footer.privacy")}
                </a>
              </li>
              <li>
                <a href={`/${locale}/terms-conditions`} className="hover:text-[#00FFB3] transition-colors">
                  {t("footer.terms")}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-4 text-sm">{t("footer.follow")}</h4>
            <div className="flex gap-3">
              {[t("ui.social.instagram"), t("ui.social.x"), t("ui.social.facebook")].map((icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="w-9 h-9 bg-[#1A1A1A] border border-[#00FFB3]/30 rounded-full flex items-center justify-center hover:bg-[#00FFB3]/10 transition-colors"
                >
                  {icon}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-[#00FFB3]/20 pt-8 text-center text-[#C5C5C5] text-sm">
          <p>{t("footer.copyright")}</p>
        </div>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className={`${inter.className} ${styles.landing}`}>
        <LandingHeader />
        <main>
          <LandingIntro />
          <Features />
          <Events />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
