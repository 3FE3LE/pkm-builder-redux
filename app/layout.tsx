import type { Metadata, Viewport } from "next";
import { Suspense } from "react";

import "./globals.css";

import { GeistMono } from "geist/font/mono";
import { GeistPixelCircle, GeistPixelSquare } from "geist/font/pixel";
import { GeistSans } from "geist/font/sans";
import { NuqsAdapter } from "nuqs/adapters/next/app";

import { AppFooter } from "@/components/AppFooter";
import { AppNav } from "@/components/AppNav";
import { GameSync } from "@/components/providers/GameSync";
import { PerfMonitor } from "@/components/providers/PerfMonitor";
import { SwrProvider } from "@/components/providers/SwrProvider";
import { BackToTopButton } from "@/components/ui/BackToTopButton";
import { TooltipProvider } from "@/components/ui/tooltip";
import { absoluteUrl, siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: {
    default: siteConfig.defaultTitle,
    template: `%s | ${siteConfig.shortName}`,
  },
  description: siteConfig.description,
  keywords: [...siteConfig.keywords],
  applicationName: siteConfig.shortName,
  openGraph: {
    type: "website",
    url: absoluteUrl("/"),
    siteName: siteConfig.shortName,
    title: siteConfig.defaultTitle,
    description: siteConfig.description,
    locale: "es_ES",
    images: [
      {
        url: absoluteUrl("/opengraph-image"),
        width: 1200,
        height: 630,
        alt: siteConfig.defaultTitle,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.defaultTitle,
    description: siteConfig.description,
    images: [absoluteUrl("/opengraph-image")],
  },
  icons: {
    icon: [
      { url: "/brand/snivy.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/snivy.png", sizes: "192x192", type: "image/png" },
      { url: "/brand/snivy.png", sizes: "512x512", type: "image/png" },
    ],
    // iOS no lee el manifest: necesita su propio ícono y los metadatos de appleWebApp.
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/brand/snivy.png"],
  },
  appleWebApp: {
    capable: true,
    title: "PKM Builder",
    statusBarStyle: "black-translucent",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  category: "gaming",
};

/** Color de la barra de la ventana instalada: el fondo oscuro de la interfaz. */
export const viewport: Viewport = {
  themeColor: "#060f13",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={cn(
        "font-sans",
        GeistSans.variable,
        GeistMono.variable,
        GeistPixelCircle.variable,
        GeistPixelSquare.variable,
      )}
    >
      <body className="flex min-h-dvh flex-col">
        <NuqsAdapter>
          <TooltipProvider>
            <SwrProvider>
              <Suspense fallback={null}>
                <PerfMonitor />
              </Suspense>
              <GameSync />
              <AppNav />
              <div className="flex-1">{children}</div>
              <BackToTopButton />
              <AppFooter />
            </SwrProvider>
          </TooltipProvider>
        </NuqsAdapter>
      </body>
    </html>
  );
}
