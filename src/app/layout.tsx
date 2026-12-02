import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import localFont from "next/font/local";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MobileQuickBar } from "@/components/MobileQuickBar";
import { ScrollProgressBar } from "@/components/ScrollProgressBar";
import { EVENT_CONFIG } from "@/config/event";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const fraunces = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2",
      style: "normal",
      weight: "100 900",
    },
    {
      path: "../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-italic.woff2",
      style: "italic",
      weight: "100 900",
    },
  ],
  variable: "--font-fraunces",
  display: "swap",
});

const manrope = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
      style: "normal",
      weight: "200 800",
    },
  ],
  variable: "--font-manrope",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
      style: "normal",
      weight: "100 800",
    },
  ],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${EVENT_CONFIG.name} — ${EVENT_CONFIG.tagline}`,
    template: `%s | ${EVENT_CONFIG.name}`,
  },
  description: `${EVENT_CONFIG.type} organized by ${EVENT_CONFIG.organizer.full}. Event date: ${EVENT_CONFIG.dates.eventDateDisplay}.`,
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://greenspark2026.local"
  ),
  openGraph: {
    title: `${EVENT_CONFIG.name} — ${EVENT_CONFIG.tagline}`,
    description: `${EVENT_CONFIG.type} · ${EVENT_CONFIG.organizer.full}`,
    type: "website",
    locale: "en_IN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${manrope.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-paper text-ink bg-paper-grain">
        <ScrollProgressBar />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] border border-ink bg-lime px-4 py-2 font-mono text-xs font-semibold uppercase text-ink shadow-hard-sm"
        >
          Skip to main content
        </a>
        <Suspense
          fallback={
            <div className="h-[72px] sm:h-[78px] border-b border-ink bg-paper" />
          }
        >
          <Navbar />
        </Suspense>
        <main id="main-content" className="flex-1 pb-16 md:pb-0">
          {children}
        </main>
        <Footer />
        <Suspense fallback={null}>
          <MobileQuickBar />
        </Suspense>
      </body>
    </html>
  );
}
