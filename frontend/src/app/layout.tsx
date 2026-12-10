import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "./globals.css";
import { Header } from "@/components/Header";
import { BottomNavBar } from "@/components/BottomNavBar";
import { DelayedPageTransition } from "@/components/DelayedPageTransition";
import { SITE_URL } from "@/lib/pageMetadata";

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title: {
    default: "Kerala Wedding Marketplace",
    template: "%s | CLOCHE",
  },
  description: "Discover wedding professionals, venues, and inspiration across Kerala.",
  alternates: { canonical: SITE_URL },
  openGraph: {
    title: "Kerala Wedding Marketplace",
    description: "Discover wedding professionals, venues, and inspiration across Kerala.",
    url: SITE_URL,
    siteName: "CLOCHE",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kerala Wedding Marketplace | CLOCHE",
    description: "Discover wedding professionals, venues, and inspiration across Kerala.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/google-font-display -- display=swap avoids blocking initial render while loading ligatures. */}
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <DelayedPageTransition />
        </Suspense>
        <Header />
        {children}
        <BottomNavBar />
      </body>
    </html>
  );
}
