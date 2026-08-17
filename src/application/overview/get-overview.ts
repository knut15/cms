import { requireAdmin } from "@/application/auth/session";
import {
  dividePoints,
  findSeries,
  lastTwo,
  seriesOfKey,
  sortByOccurredAtDesc,
  toComposition,
  toKpiDto,
} from "@/application/aggregate";
import type {
  BarChartDto,
  BarItemDto,
  CompositionDto,
  KpiDto,
  TrendChartDto,
  TrendSeriesDto,
} from "@/application/dto";
import type { AppSummaryDto, OverviewDto } from "@/application/overview/dto";
import type { DashboardDeps } from "@/application/ports";
import { nowIsoDate, nowIsoDateTime } from "@/application/time";
import type { ManagedApp } from "@/domain/app/app";
import type { MetricKey, MetricSeries } from "@/domain/metric/metric";
import {
  sliceLastDays,
  sumSeries,
  toKpi,
} from "@/domain/metric/metric-calculations";
import type { IsoDate } from "@/domain/shared";
import { addDays, compareIsoDate, isoDateFromDateTime } from "@/domain/shared";

/** AC-002 — 추이 창은 30일이고 계열 지표는 세션이다 (`.curvez/design/screens/overview.md` trend region) */
const TREND_DAYS = 30;
const TREND_KEY: MetricKey = "sessions";
/** 오류 건수 비교 창 (overview.md comparison region) */
const COMPARISON_DAYS = 7;
/** overview.md recent-activity region */
const RECENT_ACTIVITY_LIMIT = 8;

const REQUIRED_KEYS: readonly MetricKey[] = [
  "activeUsers",
  "sessions",
  "requests",
  "errorRate",
];

/**
 * `/` 화면의 데이터를 만든다 (AC-001, AC-002).
 *
 * 세 포트를 병렬로 호출한다 — 서로 의존하지 않으므로 직렬로 기다릴 이유가 없다.
 */
export async function getOverview(deps: DashboardDeps): Promise<OverviewDto> {
  // 방어선. `proxy` 의 낙관적 검사와 화면 가드가 모두 비껴가도 여기서 멈춘다
  await requireAdmin(deps);
  const generatedAt = nowIsoDateTime(deps.clock);
  const today = nowIsoDate(deps.clock);

  const [apps, rawSeries, recentActivity] = await Promise.all([
    deps.apps.listApps(),
    deps.metrics.listSeries({
      appIds: [],
      keys: REQUIRED_KEYS,
      days: TREND_DAYS,
    }),
    deps.activity.listEvents({ appIds: [], limit: RECENT_ACTIVITY_LIMIT }),
  ]);

  // 창을 한 번 자르고 그 결과만 쓴다. sliceLastDays 는 날짜 오름차순 정렬까지 보장한다.
  const series = rawSeries.map((one) => sliceLastDays(one, TREND_DAYS, today));

  return {
    generatedAt,
    today,
    apps,
    kpis: buildOverviewKpis(apps, series, today),
    trend: buildTrendChart(apps, series, today),
    sessionShare: buildSessionShare(apps, series),
    errorComparison: buildErrorComparison(apps, series, today),
    appSummaries: buildAppSummaries(apps, series),
    recentActivity: sortByOccurredAtDesc(recentActivity),
  };
}

/** AC-001 — 앱 수 · 총 활성 사용자 · 총 세션 · 평균 오류율. 순서를 고정한다 */
function buildOverviewKpis(
  apps: readonly ManagedApp[],
  series: readonly MetricSeries[],
  today: IsoDate,
): readonly KpiDto[] {
  const yesterday = addDays(today, -1);
  // 전일 앱 수 = 어제까지 등록된 앱. 앱 수는 시계열 지표가 아니라 등록 시각에서 나온다.
  const previousAppCount = apps.filter(
    (app) =>
      compareIsoDate(isoDateFromDateTime(app.registeredAt), yesterday) <= 0,
  ).length;

  const activeUsers = lastTwo(sumSeries(seriesOfKey(series, "activeUsers")));
  const sessions = lastTwo(sumSeries(seriesOfKey(series, "sessions")));

  const errorRateSeries = seriesOfKey(series, "errorRate");
  const errorRate = lastTwo(
    dividePoints(sumSeries(errorRateSeries), errorRateSeries.length),
  );

  return [
    toKpiDto({
      key: "appCount",
      label: "앱 수",
      unit: "count",
      value: apps.length,
      previousValue: previousAppCount,
    }),
    toKpi({
      key: "activeUsers",
      label: "총 활성 사용자",
      unit: "count",
      value: activeUsers.value,
      previousValue: activeUsers.previousValue,
    }),
    toKpi({
      key: "sessions",
      label: "총 세션",
      unit: "count",
      value: sessions.value,
      previousValue: sessions.previousValue,
    }),
    // 오류율만 "증가 = 나쁨" 이다 (AC-001)
    toKpi({
      key: "errorRate",
      label: "평균 오류율",
      unit: "percent",
      value: errorRate.value,
      previousValue: errorRate.previousValue,
      inverted: true,
    }),
  ];
}

/** AC-002 — 앱마다 계열 하나. 데이터가 없는 앱도 빈 계열로 남겨 범례에서 사라지지 않게 한다 */
function buildTrendChart(
  apps: readonly ManagedApp[],
  series: readonly MetricSeries[],
  today: IsoDate,
): TrendChartDto {
  const trendSeries = apps.map((app): TrendSeriesDto => {
    const found = findSeries(series, app.id, TREND_KEY);
    return {
      appId: app.id,
      appName: app.name,
      key: TREND_KEY,
      unit: found?.unit ?? "count",
      points: found?.points ?? [],
    };
  });
  return {
    key: TREND_KEY,
    unit: "count",
    days: TREND_DAYS,
    from: addDays(today, -(TREND_DAYS - 1)),
    to: today,
    series: trendSeries,
  };
}

/** 앱별 세션 비중. 창은 추이 차트와 같은 30일이다 */
function buildSessionShare(
  apps: readonly ManagedApp[],
  series: readonly MetricSeries[],
): CompositionDto {
  const entries = apps.map((app): BarItemDto => {
    const found = findSeries(series, app.id, "sessions");
    const total = (found?.points ?? []).reduce(
      (sum, point) => sum + point.value,
      0,
    );
    return { id: app.id, label: app.name, value: total };
  });
  return toComposition("count", entries);
}

/**
 * 앱별 오류 건수(최근 7일).
 *
 * `errorRate` 의 분모는 아직 미결이다 (`.curvez/requirements.md` 미결 질문 3).
 * 여기서는 **요청 수 대비 백분율**로 가정하고 `requests * errorRate / 100` 을 날짜별로 더한다.
 * 분모 정의가 확정되면 이 함수 하나만 고치면 된다.
 */
function buildErrorComparison(
  apps: readonly ManagedApp[],
  series: readonly MetricSeries[],
  today: IsoDate,
): BarChartDto {
  const items = apps.map((app): BarItemDto => {
    const requests = findSeries(series, app.id, "requests");
    const errorRate = findSeries(series, app.id, "errorRate");
    let total = 0;
    if (requests !== null && errorRate !== null) {
      const requestWindow = sliceLastDays(requests, COMPARISON_DAYS, today);
      const rateWindow = sliceLastDays(errorRate, COMPARISON_DAYS, today);
      const rateByDate = new Map(
        rateWindow.points.map((point) => [point.date, point.value]),
      );
      for (const point of requestWindow.points) {
        total += (point.value * (rateByDate.get(point.date) ?? 0)) / 100;
      }
    }
    return { id: app.id, label: app.name, value: Math.round(total) };
  });
  return { unit: "count", items };
}

/** 앱 요약 카드용 compact KPI 3종 */
function buildAppSummaries(
  apps: readonly ManagedApp[],
  series: readonly MetricSeries[],
): readonly AppSummaryDto[] {
  return apps.map((app): AppSummaryDto => {
    const activeUsers = lastTwo(
      findSeries(series, app.id, "activeUsers")?.points ?? [],
    );
    const sessions = lastTwo(findSeries(series, app.id, "sessions")?.points ?? []);
    const errorRate = lastTwo(
      findSeries(series, app.id, "errorRate")?.points ?? [],
    );
    return {
      app,
      kpis: [
        toKpi({
          key: "activeUsers",
          label: "활성 사용자",
          unit: "count",
          value: activeUsers.value,
          previousValue: activeUsers.previousValue,
        }),
        toKpi({
          key: "sessions",
          label: "세션",
          unit: "count",
          value: sessions.value,
          previousValue: sessions.previousValue,
        }),
        toKpi({
          key: "errorRate",
          label: "오류율",
          unit: "percent",
          value: errorRate.value,
          previousValue: errorRate.previousValue,
          inverted: true,
        }),
      ],
    };
  });
}
