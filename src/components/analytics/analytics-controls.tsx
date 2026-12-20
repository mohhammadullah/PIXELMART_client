"use client";

import { useId, useState } from "react";
import { CalendarRange, Download } from "lucide-react";

import {
  formatRangeLabel,
  intervalLabel,
} from "@/components/analytics/analytics-ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  type AdminExportDataset,
  type AnalyticsFilterState,
  type AnalyticsInterval,
  type AnalyticsRangePreset,
  type AnalyticsScope,
  type BuyerExportDataset,
  type SellerExportDataset,
  exportAnalyticsCsv,
  getAnalyticsErrorMessage,
  getPresetRange,
  validateAnalyticsDateRange,
} from "@/lib/analytics";
import { cn } from "@/lib/utils";

const PRESETS: Array<{ id: AnalyticsRangePreset; label: string }> = [
  { id: "last-7", label: "Last 7 days" },
  { id: "last-30", label: "Last 30 days" },
  { id: "last-12-months", label: "Last 12 months" },
  { id: "all-time", label: "All time" },
];

const INTERVALS: AnalyticsInterval[] = ["day", "week", "month"];

export function AnalyticsFilterBar({
  draft,
  applied,
  onDraftChange,
  onApply,
  showInterval = false,
  busy = false,
}: {
  draft: AnalyticsFilterState;
  applied: AnalyticsFilterState;
  onDraftChange: (next: AnalyticsFilterState) => void;
  onApply: (next: AnalyticsFilterState) => void;
  showInterval?: boolean;
  busy?: boolean;
}) {
  const baseId = useId();
  const fromId = `${baseId}-from`;
  const toId = `${baseId}-to`;
  const helpId = `${baseId}-help`;
  const [validationError, setValidationError] = useState<string | null>(null);

  function applyPreset(preset: AnalyticsRangePreset) {
    const range = getPresetRange(preset);
    setValidationError(null);
    onApply({ from: range.from, to: range.to, interval: draft.interval });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = validateAnalyticsDateRange(draft.from, draft.to);
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError(null);
    onApply({ from: draft.from.trim(), to: draft.to.trim(), interval: draft.interval });
  }

  function handleReset() {
    setValidationError(null);
    onApply({ from: "", to: "", interval: "month" });
  }

  return (
    <Card>
      <CardContent className="p-5">
        <form
          onSubmit={handleSubmit}
          aria-label="Analytics date filters"
          aria-describedby={helpId}
          noValidate
          className="space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                <CalendarRange className="size-4 text-primary" aria-hidden="true" />
                Date range &amp; grouping
              </p>
              <p id={helpId} className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
                Calendar dates are evaluated in UTC (YYYY-MM-DD) and can span up to 1,095 days.
                Paid revenue only includes orders with a paid-like lifecycle status.
              </p>
            </div>
            <div
              role="group"
              aria-label="Quick date ranges"
              className="flex flex-wrap gap-2"
            >
              {PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPreset(preset.id)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[144px] flex-1 sm:max-w-[190px]">
              <label
                htmlFor={fromId}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground"
              >
                From date
              </label>
              <Input
                id={fromId}
                type="date"
                value={draft.from}
                onChange={(event) => {
                  setValidationError(null);
                  onDraftChange({ ...draft, from: event.target.value });
                }}
              />
            </div>
            <div className="min-w-[144px] flex-1 sm:max-w-[190px]">
              <label
                htmlFor={toId}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground"
              >
                To date
              </label>
              <Input
                id={toId}
                type="date"
                value={draft.to}
                onChange={(event) => {
                  setValidationError(null);
                  onDraftChange({ ...draft, to: event.target.value });
                }}
              />
            </div>

            {showInterval ? (
              <fieldset className="min-w-0">
                <legend className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Group by
                </legend>
                <div
                  role="group"
                  aria-label="Group by interval"
                  className="inline-flex rounded-md border border-line bg-surface p-1"
                >
                  {INTERVALS.map((interval) => {
                    const active = draft.interval === interval;
                    return (
                      <button
                        key={interval}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setValidationError(null);
                          onDraftChange({ ...draft, interval });
                        }}
                        className={cn(
                          "min-h-8 rounded-sm px-3 text-xs font-semibold transition-colors",
                          active
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted-surface hover:text-ink",
                        )}
                      >
                        {intervalLabel(interval)}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit">Apply</Button>
              <Button type="button" variant="outline" onClick={handleReset}>
                Reset
              </Button>
            </div>
          </div>

          {validationError ? (
            <p
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-danger-brand"
            >
              {validationError}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <p>
              Showing{" "}
              <span className="font-medium text-ink">
                {formatRangeLabel({ from: applied.from, to: applied.to })}
              </span>
              {showInterval ? (
                <>
                  {" "}
                  · grouped by{" "}
                  <span className="font-medium text-ink">
                    {intervalLabel(applied.interval).toLowerCase()}
                  </span>
                </>
              ) : null}
            </p>
            {busy ? (
              <span role="status" aria-live="polite" className="font-medium text-primary">
                Updating analytics…
              </span>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function ExportCsvButton({
  scope,
  dataset,
  from,
  to,
  interval,
  label,
}: {
  scope: AnalyticsScope;
  dataset: AdminExportDataset | SellerExportDataset | BuyerExportDataset;
  from?: string;
  to?: string;
  interval?: AnalyticsInterval;
  label: string;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleExport() {
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const result = await exportAnalyticsCsv({
        scope,
        dataset,
        from,
        to,
        interval: dataset === "sales" || dataset === "spending" ? interval : undefined,
      });
      setMessage(`Downloaded ${result.filename}`);
    } catch (err) {
      setError(getAnalyticsErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-col items-end gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={busy}
        aria-busy={busy}
        onClick={() => void handleExport()}
      >
        <Download className="size-4" aria-hidden="true" />
        {busy ? "Exporting…" : label}
      </Button>
      {message ? (
        <span
          role="status"
          aria-live="polite"
          className="max-w-[240px] break-words text-right text-[11px] leading-snug text-muted-foreground"
        >
          {message}
        </span>
      ) : null}
      {error ? (
        <span role="alert" className="max-w-[240px] text-right text-[11px] leading-snug text-danger-brand">
          {error}
        </span>
      ) : null}
    </div>
  );
}
