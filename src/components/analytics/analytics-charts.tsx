"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import {
  AnalyticsPanel,
  EmptyState,
  formatBucketLong,
  formatBucketShort,
  formatCompactCurrencyCents,
  formatCurrencyCents,
  formatInteger,
  type RankBarItem,
  RankedBars,
} from "@/components/analytics/analytics-ui";
import type {
  AnalyticsInterval,
  BuyerSpendingPoint,
  SalesSeriesPoint,
} from "@/lib/analytics";

export type TrendSeries = {
  key: string;
  label: string;
  color: string;
  kind?: "currency" | "count";
  formatValue?: (value: number) => string;
};

export type TrendChartPoint = {
  bucket: string;
  label: string;
  fullLabel: string;
  values: Record<string, number>;
  detail?: string;
};

export function buildSalesTrendPoints(
  series: SalesSeriesPoint[],
  interval: AnalyticsInterval,
): TrendChartPoint[] {
  return series.map((point) => ({
    bucket: point.bucket,
    label: formatBucketShort(point.bucket, interval),
    fullLabel: formatBucketLong(point.bucket, interval),
    values: {
      grossSalesCents: point.grossSalesCents,
      sellerEarningsCents: point.sellerEarningsCents,
      platformCommissionCents: point.platformCommissionCents,
    },
    detail: `${formatInteger(point.paidOrders)} paid order${point.paidOrders === 1 ? "" : "s"}`,
  }));
}

export function buildBuyerSpendingPoints(
  series: BuyerSpendingPoint[],
  interval: AnalyticsInterval,
): TrendChartPoint[] {
  return series.map((point) => ({
    bucket: point.bucket,
    label: formatBucketShort(point.bucket, interval),
    fullLabel: formatBucketLong(point.bucket, interval),
    values: { spendingCents: point.spendingCents },
    detail: `${formatInteger(point.paidOrders)} paid purchase${point.paidOrders === 1 ? "" : "s"}`,
  }));
}

function niceCeiling(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 100;
  const exponent = Math.floor(Math.log10(value));
  const base = 10 ** exponent;
  const fraction = value / base;
  const niceFraction =
    fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return Math.max(1, Math.ceil(niceFraction * base));
}

function labelIndices(count: number, maxLabels: number): number[] {
  if (count <= 0) return [];
  if (count <= maxLabels) return Array.from({ length: count }, (_, index) => index);
  const result = new Set<number>([0, count - 1]);
  for (let index = 1; index < maxLabels - 1; index += 1) {
    result.add(Math.round((index * (count - 1)) / (maxLabels - 1)));
  }
  return [...result].sort((left, right) => left - right);
}

function seriesValueFormatter(series: TrendSeries): (value: number) => string {
  if (series.formatValue) return series.formatValue;
  return series.kind === "count" ? formatInteger : formatCurrencyCents;
}

function useContainerWidth(fallback = 640): [React.RefObject<HTMLDivElement | null>, number] {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(fallback);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const next = Math.round(entry.contentRect.width);
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [containerRef, Math.max(240, width)];
}

function TrendChartSvg({
  title,
  descriptionId,
  titleId,
  points,
  series,
  interval,
}: {
  title: string;
  descriptionId: string;
  titleId: string;
  points: TrendChartPoint[];
  series: TrendSeries[];
  interval: AnalyticsInterval;
}) {
  const [containerRef, measuredWidth] = useContainerWidth();
  const width = measuredWidth;
  const height = 252;
  const compact = width < 460;
  const left = compact ? 44 : 58;
  const right = 14;
  const top = 16;
  const bottom = 38;
  const plotWidth = Math.max(20, width - left - right);
  const plotHeight = height - top - bottom;

  const allValues = points.flatMap((point) =>
    series.map((entry) => Math.max(0, point.values[entry.key] ?? 0)),
  );
  const maxValue = niceCeiling(Math.max(...allValues, 0));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(maxValue * ratio));
  const xFor = (index: number) =>
    points.length <= 1 ? left + plotWidth / 2 : left + (index / (points.length - 1)) * plotWidth;
  const yFor = (value: number) =>
    top + plotHeight - (Math.max(0, Math.min(value, maxValue)) / maxValue) * plotHeight;
  const labelSteps = labelIndices(points.length, compact ? 3 : width < 640 ? 4 : 6);
  const showDots = points.length <= 24;

  return (
    <div ref={containerRef} className="w-full min-w-0 overflow-hidden">
      <svg
        role="img"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        className="block w-full select-none"
        preserveAspectRatio="xMidYMid meet"
      >
        <title id={titleId}>{title}</title>
        <desc id={descriptionId}>
          {series
            .map((entry) => {
              const values = points.map((point) => point.values[entry.key] ?? 0);
              const total = values.reduce((sum, value) => sum + value, 0);
              const peakValue = Math.max(...values, 0);
              const peakIndex = values.findIndex((value) => value === peakValue);
              const formatter = seriesValueFormatter(entry);
              const peakLabel = points[peakIndex]?.fullLabel ?? points[0]?.fullLabel ?? "—";
              return `${entry.label} totals ${formatter(total)} with a peak of ${formatter(peakValue)} at ${peakLabel}.`;
            })
            .join(" ")}
        </desc>

        <g aria-hidden="true">
          {ticks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={left}
                  x2={width - right}
                  y1={y}
                  y2={y}
                  style={{ stroke: "var(--line)" }}
                  strokeWidth={1}
                  strokeDasharray={tick === 0 ? undefined : "3 4"}
                />
                <text
                  x={left - 8}
                  y={y}
                  textAnchor="end"
                  dominantBaseline="middle"
                  style={{ fill: "var(--muted)", fontSize: 11 }}
                >
                  {formatCompactCurrencyCents(tick)}
                </text>
              </g>
            );
          })}

          {labelSteps.map((index) => {
            const point = points[index];
            if (!point) return null;
            const x = xFor(index);
            const anchor =
              points.length === 1
                ? "middle"
                : index === 0
                  ? "start"
                  : index === points.length - 1
                    ? "end"
                    : "middle";
            return (
              <text
                key={`${point.bucket}-${index}`}
                x={x}
                y={height - 12}
                textAnchor={anchor}
                style={{ fill: "var(--muted)", fontSize: 11 }}
              >
                {compact && interval === "day" && points.length > 3
                  ? formatBucketShort(point.bucket, "day").replace(" ", "\u00a0")
                  : point.label}
              </text>
            );
          })}

          {series.map((entry) => {
            const path = points
              .map((point, index) => {
                const x = xFor(index);
                const y = yFor(point.values[entry.key] ?? 0);
                return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
              })
              .join(" ");
            return (
              <path
                key={entry.key}
                d={path}
                fill="none"
                style={{ stroke: entry.color }}
                strokeWidth={points.length === 1 ? 0 : 2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {showDots
            ? series.flatMap((entry) =>
                points.map((point, index) => {
                  const x = xFor(index);
                  const y = yFor(point.values[entry.key] ?? 0);
                  const formatter = seriesValueFormatter(entry);
                  return (
                    <circle
                      key={`${entry.key}-${point.bucket}`}
                      cx={x}
                      cy={y}
                      r={points.length === 1 ? 5 : 3.25}
                      style={{
                        fill: points.length === 1 ? entry.color : "var(--surface)",
                        stroke: entry.color,
                      }}
                      strokeWidth={2}
                    >
                      <title>
                        {`${point.fullLabel} — ${entry.label}: ${formatter(point.values[entry.key] ?? 0)}${point.detail ? ` (${point.detail})` : ""}`}
                      </title>
                    </circle>
                  );
                }),
              )
            : null}
        </g>
      </svg>
    </div>
  );
}

export function TrendChartPanel({
  title,
  description,
  interval,
  points,
  series,
  emptyTitle,
  emptyDescription,
  emptyAction,
  footnote,
  action,
}: {
  title: string;
  description: string;
  interval: AnalyticsInterval;
  points: TrendChartPoint[];
  series: TrendSeries[];
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: ReactNode;
  footnote?: string;
  action?: ReactNode;
}) {
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const descriptionId = `${baseId}-desc`;

  if (points.length === 0) {
    return (
      <AnalyticsPanel title={title} description={description} action={action}>
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
      </AnalyticsPanel>
    );
  }

  const first = points[0];
  const last = points[points.length - 1];
  const summaryParts = series.map((entry) => {
    const values = points.map((point) => point.values[entry.key] ?? 0);
    const total = values.reduce((sum, value) => sum + value, 0);
    return `${entry.label.toLowerCase()} ${seriesValueFormatter(entry)(total)}`;
  });

  return (
    <AnalyticsPanel title={title} description={description} action={action}>
      <figure className="m-0 min-w-0">
        <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            {series.map((entry) => (
              <span key={entry.key} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-1 w-4 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                {entry.label}
              </span>
            ))}
          </div>
          <span className="text-xs text-muted-foreground">
            {first?.fullLabel} – {last?.fullLabel}
          </span>
        </figcaption>

        <TrendChartSvg
          title={title}
          titleId={titleId}
          descriptionId={descriptionId}
          points={points}
          series={series}
          interval={interval}
        />

        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {points.length} {interval === "day" ? "day" : interval === "week" ? "week" : "month"}
          {points.length === 1 ? " bucket" : " buckets"} with paid activity. Total:{" "}
          {summaryParts.join(" · ")}.
        </p>
        {footnote ? (
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{footnote}</p>
        ) : null}
      </figure>
    </AnalyticsPanel>
  );
}

export function CategoryBreakdownPanel({
  title,
  description,
  items,
  emptyTitle,
  emptyDescription,
  emptyAction,
  ariaLabel,
}: {
  title: string;
  description?: string;
  items: RankBarItem[];
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: ReactNode;
  ariaLabel: string;
}) {
  return (
    <AnalyticsPanel title={title} description={description}>
      <RankedBars
        items={items}
        ariaLabel={ariaLabel}
        emptyTitle={emptyTitle}
        emptyDescription={emptyDescription}
        emptyAction={emptyAction}
      />
    </AnalyticsPanel>
  );
}
