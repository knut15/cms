"use client";

import { useCssVariables } from "@/presentation/hooks/use-css-variables";

/**
 * Chart.js 가 읽어야 하는 토큰 목록.
 *
 * **CSS 변수를 그대로 넘길 수 없다.** Chart.js 는 canvas 에 그리므로 `var(--chart-series-1)`
 * 문자열을 이해하지 못한다. `getComputedStyle` 로 해석된 실제 값을 읽어 옵션에 주입하고,
 * 테마가 바뀌면 다시 읽어 차트를 갱신한다(`useCssVariables` 가 MutationObserver 로 감시한다).
 */
export const CHART_TOKENS = [
  "--chart-surface",
  "--chart-grid",
  "--chart-axis",
  "--chart-tick-label",
  "--chart-tooltip-bg",
  "--chart-tooltip-text",
  "--chart-series-1",
  "--chart-series-2",
  "--chart-series-3",
  "--chart-series-4",
  "--chart-series-5",
  "--chart-series-6",
  "--chart-fill-opacity",
  "--chart-line-width",
  "--chart-point-radius",
  "--chart-bar-radius",
  "--chart-doughnut-cutout",
  "--chart-segment-gap",
  "--color-text-secondary",
] as const;

export interface ChartTheme {
  /** 임의 토큰의 해석된 값. 계열 색(`--chart-series-N`)을 읽을 때 쓴다 */
  color: (token: string) => string;
  surface: string;
  grid: string;
  axis: string;
  tick: string;
  tooltipBg: string;
  tooltipText: string;
  legendText: string;
  fillOpacity: number;
  lineWidth: number;
  pointRadius: number;
  barRadius: number;
  segmentGap: number;
  cutout: string;
  /** 아직 CSS 변수를 읽지 못했으면 false. 첫 페인트 전에는 차트를 그리지 않는다 */
  ready: boolean;
}

function toNumber(value: string | undefined, fallback: number): number {
  const parsed = Number.parseFloat(value ?? "");
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * `#rrggbb` 를 알파가 붙은 `rgba()` 로 바꾼다.
 *
 * `color-mix()` 를 쓰지 않는 이유: canvas 의 `fillStyle` 은 브라우저에 따라
 * `color-mix()` 를 해석하지 못하고, 실패하면 조용히 검정으로 칠해진다.
 * 토큰 값이 hex 라는 것을 알고 있으므로 직접 환산한다.
 */
export function withAlpha(color: string, alpha: number): string {
  const hex = color.trim();
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex);
  if (match === null) return hex;

  const digits = match[1];
  const full =
    digits.length === 3
      ? digits
          .split("")
          .map((d) => d + d)
          .join("")
      : digits;

  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** 축 눈금 축약 포맷. 1200 → "1.2k" */
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  const scale = (divisor: number, suffix: string) => {
    const scaled = value / divisor;
    const text = Math.abs(scaled) >= 100 ? scaled.toFixed(0) : scaled.toFixed(1);
    return `${text.replace(/\.0$/, "")}${suffix}`;
  };

  if (abs >= 1_000_000_000) return scale(1_000_000_000, "b");
  if (abs >= 1_000_000) return scale(1_000_000, "m");
  if (abs >= 1_000) return scale(1_000, "k");
  return String(value);
}

export function useChartTheme(): ChartTheme {
  const values = useCssVariables(CHART_TOKENS);

  return {
    color: (token: string) => values[token] ?? "",
    surface: values["--chart-surface"] ?? "",
    grid: values["--chart-grid"] ?? "",
    axis: values["--chart-axis"] ?? "",
    tick: values["--chart-tick-label"] ?? "",
    tooltipBg: values["--chart-tooltip-bg"] ?? "",
    tooltipText: values["--chart-tooltip-text"] ?? "",
    legendText: values["--color-text-secondary"] ?? "",
    fillOpacity: toNumber(values["--chart-fill-opacity"], 0.12),
    lineWidth: toNumber(values["--chart-line-width"], 2),
    pointRadius: toNumber(values["--chart-point-radius"], 0),
    barRadius: toNumber(values["--chart-bar-radius"], 4),
    segmentGap: toNumber(values["--chart-segment-gap"], 2),
    cutout: values["--chart-doughnut-cutout"] ?? "68%",
    ready: (values["--chart-series-1"] ?? "").length > 0,
  };
}
