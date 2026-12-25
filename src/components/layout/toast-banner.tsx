"use client";

import { useEffect, useState } from "react";

const TOAST_KEY = "pixelmart_toast";

/** Shows a one-time confirmation toast stored for the next route render. */
export function ToastBanner() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    try {
      const pending = window.sessionStorage.getItem(TOAST_KEY);
      if (pending) {
        window.sessionStorage.removeItem(TOAST_KEY);
        const timer = window.setTimeout(() => {
          if (active) setMessage(pending);
        }, 0);
        return () => {
          active = false;
          window.clearTimeout(timer);
        };
      }
    } catch {
      // Session storage may be unavailable; no toast is shown.
    }
    return () => {
      active = false;
    };
  }, []);

  if (!message) return null;

  return (
    <div
      role="status"
      className="fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-3 rounded-xl border border-primary/30 bg-surface px-4 py-3 text-sm text-ink shadow-lg"
    >
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={() => setMessage(null)}
        aria-label="Dismiss notification"
        className="rounded-md px-1 text-muted-foreground hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        ×
      </button>
    </div>
  );
}
