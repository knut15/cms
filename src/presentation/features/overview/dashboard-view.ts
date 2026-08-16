import type {
  BarChartDto,
  CompositionDto,
  KpiDto,
  TrendChartDto,
} from "@/application";
import type { ActivityEvent } from "@/domain/activity/activity-event";
import type { ManagedApp } from "@/domain/app/app";
import type { MetricUnit } from "@/domain/metric/metric";
import type {
  ActivityItem,
  BarSeries,
  DoughnutSlice,
  LineSeries,
  StatusVariant,
} from "@/presentation/components/types";

/**
 * 개요(`/`)와 앱 상세(`/apps/[appId]`)가 **함께 쓰는** 표시값 변환.
 *
 * 두 화면 모두 이 담당의 소유(`features/overview/**`, `features/app-detail/**`)라
 * 공용 조각을 여기에 두고 app-detail 이 import 한다. 세 번째 화면이 같은 변환을 쓰게 되면
 * `src/presentation/view-model/` 로 올리는 것이 맞다 — 그 디렉터리는 이 담당의 소유가 아니라
 * 이번 라운드에서는 옮기지 않았다.
 *
 * 색·간격은 값이 아니라 **토큰 이름**으로만 다룬다. hex 리터럴을 여기에 쓰지 않는다.
 */

/**
 * 앱 → 계열 색 토큰 고정 배정. 정본은 `.curvez/design/tokens.md` 의 차트 팔레트 표다.
 * 겹쳐 그리는 추이·도넛·피드 점이 화면마다 같은 색을 쓰게 하는 유일한 근거다.
 */
const FIXED_SERIES_TOKEN: Readonly<Record<string, string>> = {
  weather: "--chart-series-1",
  stamp: "--chart-series-2",
};

/** 팔레트는 6색이다. 7번째부터는 순환한다 (스펙상 조각은 6개를 넘지 않는다) */
const PALETTE_SIZE = 6;

/** 도넛 조각 상한. 넘치면 상위 5개 + "기타" 로 접는다 (`components/DoughnutChartCard.md`) */
const MAX_SLICES = 6;

const OTHER_SLICE_ID = "__other__";

const integerFormatter = new Intl.NumberFormat("ko-KR");

/** `--chart-series-N`. index 는 0-based */
export function paletteToken(index: number): string {
  const slot = ((index % PALETTE_SIZE) + PALETTE_SIZE) % PALETTE_SIZE;
  return `--chart-series-${slot + 1}`;
}

/**
 * 앱의 계열 색 토큰. 고정 배정이 있으면 그것을 쓰고, 없으면 3번 이후 팔레트를 순서대로 준다.
 * `index` 는 앱 목록에서의 순번이다 — 앱 상세처럼 목록을 모르는 화면은 0 을 넘긴다.
 */
export function seriesTokenOf(appId: string, index: number): string {
  const fixed = FIXED_SERIES_TOKEN[appId];
  if (fixed !== undefined) {
    return fixed;
  }
  // 1·2 번은 고정 배정 몫이라 3번부터 나눠 준다
  return paletteToken(2 + index);
}

/** 앱 목록에서 appId → 계열 토큰 표를 만든다 */
export function seriesTokenMap(
  apps: readonly ManagedApp[],
): ReadonlyMap<string, string> {
  return new Map(apps.map((app, index) => [app.id, seriesTokenOf(app.id, index)]));
}

/** 지표 값 → 표시 문자열. 단위별 자릿수를 여기서만 정한다 */
export function formatMetricValue(value: number, unit: MetricUnit): string {
  if (unit === "percent") {
    return `${value.toFixed(1)}%`;
  }
  if (unit === "ms") {
    return `${Math.round(value)}ms`;
  }
  return integerFormatter.format(Math.round(value));
}

/**
 * KpiCard 의 `delta`(%) 로 변환한다.
 *
 * `previousValue` 가 0 이면 비율이 정의되지 않는다 — 그때 `deltaRatio` 도 0 이라
 * "변화 없음" 과 구분되지 않으므로 **`null`(비교 대상 없음)** 로 내린다.
 * 이 판정은 `src/domain/metric/metric-calculations.ts` 의 `computeDelta` 주석과 짝을 이룬다.
 */
export function kpiDeltaPercent(kpi: KpiDto): number | null {
  if (kpi.previousValue === 0) {
    return null;
  }
  return kpi.deltaRatio * 100;
}

/** 앱 상태 → StatusBadge variant. 두 union 의 값이 같아 단언 없이 대입된다 */
export function appStatusVariant(app: ManagedApp): StatusVariant {
  return app.status;
}

/** 'YYYY-MM-DD' → 'MM/DD'. locale 을 타지 않아 서버·클라이언트가 같은 문자열을 만든다 */
export function formatDayTick(date: string): string {
  return date.slice(5).replace("-", "/");
}

/**
 * 추이 DTO → LineChartCard 입력.
 *
 * 라벨은 계열들이 실제로 가진 날짜의 합집합이다. 결측은 `null` 로 남겨 선을 끊는다 —
 * 보간하면 없는 데이터를 있는 것처럼 보이게 만든다.
 */
export function toTrendView(
  trend: TrendChartDto,
  tokens: ReadonlyMap<string, string>,
): { labels: string[]; series: LineSeries[] } {
  const dates = new Set<string>();
  for (const one of trend.series) {
    for (const point of one.points) {
      dates.add(point.date);
    }
  }
  const ordered = [...dates].sort();

  const series = trend.series.map((one, index): LineSeries => {
    const byDate = new Map(one.points.map((point) => [point.date, point.value]));
    return {
      id: one.appId,
      name: one.appName,
      colorToken: tokens.get(one.appId) ?? seriesTokenOf(one.appId, index),
      data: ordered.map((date) => byDate.get(date) ?? null),
    };
  });

  return { labels: ordered.map(formatDayTick), series };
}

/** 추이에 실제 점이 하나라도 있는지. 빈 상태 판정에 쓴다 */
export function trendHasPoints(trend: TrendChartDto): boolean {
  return trend.series.some((one) => one.points.length > 0);
}

/**
 * 구성 비율 DTO → 도넛 조각.
 *
 * 값 내림차순으로 정렬하고 6개를 넘으면 상위 5개 + "기타" 로 접는다.
 * `tokenOf` 는 조각 id 와 순번을 받아 색 토큰을 돌려준다 — 앱별 도넛은 고정 배정을,
 * 이벤트 종류 도넛은 팔레트 순서를 쓰기 때문에 호출부가 정한다.
 */
export function toDoughnutSlices(
  composition: CompositionDto,
  tokenOf: (id: string, index: number) => string,
): DoughnutSlice[] {
  const sorted = [...composition.slices].sort((a, b) => b.value - a.value);

  if (sorted.length <= MAX_SLICES) {
    return sorted.map((slice, index) => ({
      id: slice.id,
      name: slice.label,
      value: slice.value,
      colorToken: tokenOf(slice.id, index),
    }));
  }

  const head = sorted.slice(0, MAX_SLICES - 1);
  const rest = sorted.slice(MAX_SLICES - 1);
  const restTotal = rest.reduce((sum, slice) => sum + slice.value, 0);

  return [
    ...head.map((slice, index) => ({
      id: slice.id,
      name: slice.label,
      value: slice.value,
      colorToken: tokenOf(slice.id, index),
    })),
    {
      id: OTHER_SLICE_ID,
      name: "기타",
      value: restTotal,
      colorToken: paletteToken(MAX_SLICES - 1),
    },
  ];
}

/** 막대 DTO → BarChartCard 입력. 계열은 1개라 범례가 그려지지 않는다 */
export function toBarView(
  chart: BarChartDto,
  seriesId: string,
  seriesName: string,
  colorToken: string,
): { labels: string[]; series: BarSeries[] } {
  return {
    labels: chart.items.map((item) => item.label),
    series: [
      {
        id: seriesId,
        name: seriesName,
        colorToken,
        data: chart.items.map((item) => item.value),
      },
    ],
  };
}

/** 막대에 0 이 아닌 값이 하나라도 있는지 */
export function barHasValue(chart: BarChartDto): boolean {
  return chart.items.some((item) => item.value > 0);
}

/**
 * 도메인 이벤트 → ActivityFeed 항목.
 *
 * `Date` 객체를 만들지 않는다. `occurredAt` 은 ISO 문자열 그대로 넘어가고
 * 상대 시각 변환은 `RelativeTime`(클라이언트 잎)이 한다.
 */
export function toActivityItems(
  events: readonly ActivityEvent[],
  apps: readonly ManagedApp[],
): ActivityItem[] {
  const tokens = seriesTokenMap(apps);
  const names = new Map(apps.map((app) => [app.id, app.name]));

  return events.map((event) => ({
    id: event.id,
    appId: event.appId,
    appName: names.get(event.appId) ?? event.appId,
    appColorToken: tokens.get(event.appId) ?? paletteToken(0),
    kind: event.kind,
    message: event.message,
    at: event.occurredAt,
  }));
}
