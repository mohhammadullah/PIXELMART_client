import type { Metadata } from "next";

import { SessionProvider } from "@/components/auth/session-provider";
import { RouteScrollReset } from "@/components/layout/route-scroll-reset";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ToastBanner } from "@/components/layout/toast-banner";

import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://pixelmart-client-eight.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "PixelMart — Digital craft marketplace",
    template: "%s | PixelMart",
  },
  description:
    "PixelMart is a curated multi-vendor marketplace for original digital products — UI kits, templates, icons, type, developer tools, and guides.",
  applicationName: "PixelMart",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icons/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/icons/favicon-16x16.png", type: "image/png", sizes: "16x16" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/favicon.ico"],
  },
  openGraph: {
    type: "website",
    siteName: "PixelMart",
    title: "PixelMart — Digital craft marketplace",
    description:
      "Discover and sell original digital products with secure checkout, private delivery, and verified reviews.",
    url: siteUrl,
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "PixelMart digital marketplace" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "PixelMart — Digital craft marketplace",
    description:
      "Discover and sell original digital products with secure checkout, private delivery, and verified reviews.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col">
        <SessionProvider>
          <RouteScrollReset />
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink focus:shadow-md focus:outline-none focus:ring-2 focus:ring-brand"
          >
            Skip to content
          </a>
          <SiteHeader />
          <main id="main-content" tabIndex={-1} className="flex-1 outline-none">{children}</main>
          <SiteFooter />
          <ToastBanner />
        </SessionProvider>
      </body>
    </html>
  );
}
