import type React from "react";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { redirect } from "next/navigation";
import { defaultLocale, locales, type AppLocale } from "../../i18n/config";
import { getLocaleMessages } from "../../i18n/messages";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://use-radar.vercel.app";
const socialImage = "/radar-og.png";

type LocaleLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

function isLocale(value: string): value is AppLocale {
  return locales.includes(value as AppLocale);
}

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Omit<LocaleLayoutProps, "children">): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = isLocale(locale) ? locale : defaultLocale;

  const messages = await getLocaleMessages(resolvedLocale) as {metadata:{title:string;description:string}};
  const title = messages.metadata.title;
  const description = messages.metadata.description;

  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: "Radar",
      title,
      description,
      locale: resolvedLocale,
      images: [
        {
          url: socialImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [socialImage],
    },
    alternates: {
      canonical: `${baseUrl}/${resolvedLocale}`,
      languages: {
        es: `${baseUrl}/es`,
        en: `${baseUrl}/en`,
      },
    },
  };
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;

  if (!locale) {
    redirect(`/${defaultLocale}`);
  }

  if (!isLocale(locale)) {
    redirect(`/${defaultLocale}`);
  }

  const messages = await getLocaleMessages(locale);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}
