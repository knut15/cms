import type {
  BarItemDto,
  CompositionDto,
  KpiDto,
  KpiKey,
  ShareSliceDto,
} from "@/application/dto";
import { computeDelta } from "@/domain/metric/metric-calculations";
import type {
  MetricKey,
  MetricPoint,
  MetricSeries,
  MetricUnit,
} from "@/domain/metric/metric";
import type { AppId, IsoDateTime } from "@/domain/shared";

/**
 * 여러 유스케이스가 함께 쓰는 조립 헬퍼.
 *
 * 지표 자체의 규칙(증감·합산·평균·구간 자르기)은 domain 의 순수 계산이 담당하고,
 * 여기서는 그 결과를 화면 단위(카드·도넛·막대)로 묶기만 한다.
 */

/** 값 하나짜리 조회 결과. 계열이 없으면 null 이다 */
export function findSeries(
  series: readonly MetricSeries[],
  appId: AppId,
  key: MetricKey,
): MetricSeries | null {
  for (const one of series) {
    if (one.appId === appId && one.key === key) {
      return one;
    }
  }
  return null;
}

export function seriesOfKey(
  series: readonly MetricSeries[],
  key: MetricKey,
): readonly MetricSeries[] {
  return series.filter((one) => one.key === key);
}

/**
 * 날짜 오름차순 점 배열에서 최신 값과 그 직전 값을 뽑는다.
 * 점이 없으면 0/0, 하나면 값/0 이다.
 */
export function lastTwo(points: readonly MetricPoint[]): {
  value: number;
  previousValue: number;
} {
  const count = points.length;
  return {
    value: count > 0 ? points[count - 1].value : 0,
    previousValue: count > 1 ? points[count - 2].value : 0,
  };
}

/** 날짜별 값을 나누는 스칼라 연산. 앱별 평균(오류율)을 만들 때 쓴다 */
export function dividePoints(
  points: readonly MetricPoint[],
  divisor: number,
): readonly MetricPoint[] {
  if (divisor === 0) {
    return points.map((point): MetricPoint => ({ date: point.date, value: 0 }));
  }
  return points.map(
    (point): MetricPoint => ({ date: point.date, value: point.value / divisor }),
  );
}

/**
 * KPI 카드 하나를 만든다.
 *
 * 도메인의 `toKpi` 는 `key: MetricKey` 만 받으므로 `appCount` 같은 화면 전용 키에는 쓸 수 없다.
 * 증감 계산은 여기서도 동일하게 domain 의 `computeDelta` 를 부른다 — 규칙이 두 벌이 되지 않게 한다.
 */
export function toKpiDto(input: {
  key: KpiKey;
  label: string;
  unit: MetricUnit;
  value: number;
  previousValue: number;
  inverted?: boolean;
}): KpiDto {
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

/** 값 목록을 비율(0~1)로 바꾼다. 합계가 0 이면 모든 비율이 0 이다 */
export function toComposition(
  unit: MetricUnit,
  entries: readonly BarItemDto[],
): CompositionDto {
  let total = 0;
  for (const entry of entries) {
    total += entry.value;
  }
  const slices = entries.map(
    (entry): ShareSliceDto => ({
      id: entry.id,
      label: entry.label,
      value: entry.value,
      ratio: total === 0 ? 0 : entry.value / total,
    }),
  );
  return { unit, total, slices };
}

/** 포트가 정렬을 보장하지 않아도 화면은 시간 내림차순을 본다 */
export function sortByOccurredAtDesc<
  T extends { readonly occurredAt: IsoDateTime },
>(events: readonly T[]): readonly T[] {
  return events.slice().sort((a, b) => -compareIsoDateTime(a, b));
}

function compareIsoDateTime(
  a: { readonly occurredAt: IsoDateTime },
  b: { readonly occurredAt: IsoDateTime },
): number {
  if (a.occurredAt < b.occurredAt) {
    return -1;
  }
  if (a.occurredAt > b.occurredAt) {
    return 1;
  }
  return 0;
}

/** 문자열 키별로 건수를 센다. 삽입 순서를 유지한다 */
export function countBy<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = keyOf(item);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}
