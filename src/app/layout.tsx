import type { Metadata } from "next";

import { SessionProvider } from "@/components/auth/session-provider";
import { RouteScrollReset } from "@/components/layout/route-scroll-reset";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ToastBanner } from "@/components/layout/toast-banner";

import "./globals.css";

export const metadata: Metadata = {
  title: "PixelMart — Digital craft marketplace",
  description:
    "A curated marketplace for digital products, built with a distinct editorial identity.",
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
