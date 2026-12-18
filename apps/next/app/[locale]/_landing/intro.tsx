import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, ArrowUpRight, CalendarMinus2, MessageSquare, Radio } from "lucide-react";
import {
  initialMarker,
  landingMessages,
  markers,
  ringRadii,
  scaleDash,
  steps,
  type MarkerId,
} from "@radar/features/landing/demo";
import styles from "./landing.module.css";

function BrandIcon() {
  return (
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4" />
      <path d="M12 12 22 2" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

const stepIcons = { explore: BrandIcon, signal: Radio, chat: MessageSquare };

function RadarDemo() {
  const locale = useLocale();
  const copy = landingMessages(locale);
  const [selected, setSelected] = useState<MarkerId>(initialMarker);
  const Icon = selected === "event" ? CalendarMinus2 : Radio;

  return (
    <figure className={styles.demo}>
      <div className={styles.dial}>
        <svg aria-hidden="true" viewBox="0 0 400 400" fill="none" stroke="currentColor">
          <circle cx="200" cy="200" r="197" strokeWidth="5" strokeDasharray={`0.85 ${scaleDash - 0.85}`} />
          <g stroke="#00735d" strokeWidth="1.1">
            {ringRadii.map((r) => (
              <circle key={r} cx="200" cy="200" r={r} />
            ))}
            <path d="M20 200H380M200 20V380" />
          </g>
        </svg>
        <div className={styles.sweep} aria-hidden="true" />
        <span className={styles.center} aria-hidden="true" />
        {markers.map(({ id, x, y }) => (
          <button
            key={id}
            type="button"
            aria-label={id === "event" ? copy.event : `${copy.example} ${id}`}
            aria-pressed={selected === id}
            className={styles.marker}
            data-event={id === "event"}
            style={{ left: `${x}%`, top: `${y}%` }}
            onClick={() => setSelected(id)}
          >
            {id === "event" ? <CalendarMinus2 size={23} strokeWidth={1.6} aria-hidden /> : id}
          </button>
        ))}
        <div className={styles.example} role="status" aria-atomic="true">
          <span>
            <Icon size={27} strokeWidth={1.5} aria-hidden />
          </span>
          <p>
            <strong>{selected === "event" ? copy.event : copy.example}</strong>
            {copy.examples[selected]}
          </p>
        </div>
      </div>
      <figcaption>{copy.hint}</figcaption>
    </figure>
  );
}

export function LandingHeader() {
  const locale = useLocale();
  const t = useTranslations("landing");
  const copy = landingMessages(locale);

  return (
    <header className={styles.header}>
      <nav>
        <Link className={styles.brand} href={`/${locale}`}>
          <span>
            <BrandIcon />
          </span>
          {t("brand")}
        </Link>
        <div className={styles.links}>
          <a href="#funcionalidades">{t("nav.features")}</a>
          <a href="#como-funciona">{copy.how}</a>
          <a href="#eventos">{t("nav.events")}</a>
        </div>
        <Link className={styles.login} href={`/${locale}/login`}>
          {copy.login} <ArrowUpRight size={15} strokeWidth={2.5} aria-hidden />
        </Link>
      </nav>
    </header>
  );
}

export function LandingIntro() {
  const locale = useLocale();
  const copy = landingMessages(locale);

  return (
    <>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>
          <Radio size={27} strokeWidth={1.5} aria-hidden />
          {copy.eyebrow}
        </p>
        <h1>
          {copy.title}
          <br />
          {copy.plans} <span>{copy.nearby}</span>
        </h1>
        <p className={styles.subtitle}>{copy.subtitle}</p>
        <Link className={styles.cta} href={`/${locale}/register`}>
          {copy.cta} <ArrowRight size={17} strokeWidth={2.6} aria-hidden />
        </Link>
        <RadarDemo />
      </section>
      <section className={styles.how} id="como-funciona">
        <h2>{copy.how}</h2>
        <ol>
          {steps.map((step) => {
            const Icon = stepIcons[step];
            return (
              <li key={step}>
                <span>
                  <Icon size={26} strokeWidth={1.5} aria-hidden />
                </span>
                <div>
                  <h3>{copy[step].title}</h3>
                  <p>{copy[step].text}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
