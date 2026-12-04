import type React from "react";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { Analytics } from "@vercel/analytics/next";
import { Providers } from "./providers";
import { defaultLocale, type AppLocale } from "../i18n/config";
import { getLocaleMessages } from "../i18n/messages";
import "./globals.css";

const siteUrl = "https://use-radar.vercel.app";
const socialImage = "/radar-og.jpg";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Radar — Real connections, closer",
  description:
    "Discover people nearby and connect through real-time conversations.",
  openGraph: {
    type: "website",
    siteName: "Radar",
    title: "Radar — Real connections, closer",
    description:
      "Discover people nearby and connect through real-time conversations.",
    images: [
      {
        url: socialImage,
        width: 1200,
        height: 630,
        alt: "Radar — Discover people nearby and make real connections",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Radar — Real connections, closer",
    description:
      "Discover people nearby and connect through real-time conversations.",
    images: [socialImage],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = ((await getLocale()) || defaultLocale) as AppLocale;
  const messages = await getLocaleMessages(locale);

  return (
    <html lang={locale} className="dark">
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
        <Analytics />
        <div id="modal-root" />
      </body>
    </html>
  );
}
