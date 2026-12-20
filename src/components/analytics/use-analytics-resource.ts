"use client";

import { useCallback, useEffect, useState } from "react";

import { getAnalyticsErrorMessage } from "@/lib/analytics";

export type AnalyticsResource<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
};

/**
 * Fetches one analytics resource while the page is authorized. Previous data
 * is cleared on error so the UI never shows stale or partial metrics next to
 * an error state; retrying shows the loading state again.
 */
export function useAnalyticsResource<T>(
  enabled: boolean,
  loader: (() => Promise<T>) | null,
): AnalyticsResource<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || !loader) return;
    const load = loader;
    let cancelled = false;

    async function run() {
      setLoading(true);
      setError(null);
      try {
        const result = await load();
        if (cancelled) return;
        setData(result);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        setData(null);
        setError(getAnalyticsErrorMessage(err));
        setLoading(false);
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [enabled, loader, attempt]);

  const retry = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  const pending = enabled && (loading || (data === null && error === null));
  return { data, loading: pending, error, retry };
}
