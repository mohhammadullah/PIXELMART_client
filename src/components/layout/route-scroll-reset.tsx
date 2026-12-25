"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Keep the sticky site header aligned to the top of the viewport on every
 * client-side route change. Next.js App Router can restore or focus-scroll to
 * the previous offset (commonly 65px, the header height), which hides the top
 * of the new page behind the sticky header. Hash links on the same page are
 * left untouched so in-page anchors keep working.
 */
export function RouteScrollReset() {
  const pathname = usePathname();

  // Disable browser popstate scroll restoration so Back/Forward cannot restore
  // the previous 65px offset (top of #main-content) behind the sticky header.
  useEffect(() => {
    if (!("scrollRestoration" in window.history)) return;
    window.history.scrollRestoration = "manual";
    return () => {
      window.history.scrollRestoration = "auto";
    };
  }, []);

  useEffect(() => {
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
