import type { Kpi } from "@/domain/metric/kpi";
import type {
  MetricKey,
  MetricPoint,
  MetricSeries,
  MetricUnit,
} from "@/domain/metric/metric";
import type { IsoDate } from "@/domain/shared/identifiers";
import {
  MILLIS_PER_DAY,
  compareIsoDate,
  isoDateToUtcMillis,
} from "@/domain/shared/iso-date";
import type { Trend } from "@/domain/shared/trend";

/**
 * 지표 순수 계산.
 *
 * 프레임워크·I/O·현재 시각 직접 호출이 없다. 기준 날짜가 필요한 계산은
 * `today` 를 인자로 받는다 — 그래야 "최근 30일" 같은 규칙을 시간에 기대지 않고 검증할 수 있다.
 */

/**
 * 전일 대비 증감.
 *
 * `previous` 가 0 이면 비율이 정의되지 않으므로 `deltaRatio` 는 0 이다.
 * 다만 0 → 양수는 분명한 증가이므로 `trend` 는 값 비교로 따로 판정한다.
 * 즉 `deltaRatio === 0` 인데 `trend === 'up'` 인 조합이 나올 수 있다.
 */
export function computeDelta(
  current: number,
  previous: number,
): { deltaRatio: number; trend: Trend } {
  const deltaRatio = previous === 0 ? 0 : (current - previous) / previous;
  let trend: Trend = "flat";
  if (current > previous) {
    trend = "up";
  } else if (current < previous) {
    trend = "down";
  }
  return { deltaRatio, trend };
}

/** 여러 계열을 날짜별로 합산한다. 결과는 날짜 오름차순이다 */
export function sumSeries(
  series: readonly MetricSeries[],
): readonly MetricPoint[] {
  const totals = new Map<IsoDate, number>();
  for (const one of series) {
    for (const point of one.points) {
      totals.set(point.date, (totals.get(point.date) ?? 0) + point.value);
    }
  }
  return [...totals.entries()]
    .map(([date, value]): MetricPoint => ({ date, value }))
    .sort((a, b) => compareIsoDate(a.date, b.date));
}

/** 가장 최근 날짜의 값. 점이 없으면 0 */
export function latestValue(series: MetricSeries): number {
  let latest: MetricPoint | null = null;
  for (const point of series.points) {
    if (latest === null || compareIsoDate(point.date, latest.date) > 0) {
      latest = point;
    }
  }
  return latest === null ? 0 : latest.value;
}

/** 산술 평균. 점이 없으면 0 */
export function averageValue(series: MetricSeries): number {
  if (series.points.length === 0) {
    return 0;
  }
  let total = 0;
  for (const point of series.points) {
    total += point.value;
  }
  return total / series.points.length;
}

/**
 * `today` 를 마지막 날로 하는 `days` 일 창으로 계열을 자른다.
 * 결과 점은 날짜 오름차순이고, `days` 가 0 이하면 빈 계열이다.
 */
export function sliceLastDays(
  series: MetricSeries,
  days: number,
  today: IsoDate,
): MetricSeries {
  if (days <= 0) {
    return { ...series, points: [] };
  }
  const end = isoDateToUtcMillis(today);
  if (Number.isNaN(end)) {
    return { ...series, points: [] };
  }
  const start = end - (days - 1) * MILLIS_PER_DAY;
  const points = series.points
    .filter((point) => {
      const at = isoDateToUtcMillis(point.date);
      return !Number.isNaN(at) && at >= start && at <= end;
    })
    .slice()
    .sort((a, b) => compareIsoDate(a.date, b.date));
  return { ...series, points };
}

/** 값과 전일 값에서 KPI 하나를 만든다. `inverted` 기본값은 false */
export function toKpi(input: {
  key: MetricKey;
  label: string;
  unit: MetricUnit;
  value: number;
  previousValue: number;
  inverted?: boolean;
}): Kpi {
  const { deltaRatio, trend } = computeDelta(input.value, input.previousValue);
  return {
    key: input.key,
    label: input.label,
    value: input.value,
    unit: input.unit,
    previousValue: input.previousValue,
    deltaRatio,
    trend,
    inverted: input.inverted ?? false,
  };
}
