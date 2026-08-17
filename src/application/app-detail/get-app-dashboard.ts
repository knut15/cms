import { requireAdmin } from "@/application/auth/session";
import {
  countBy,
  findSeries,
  lastTwo,
  sortByOccurredAtDesc,
  toComposition,
} from "@/application/aggregate";
import type { AppDashboardDto } from "@/application/app-detail/dto";
import type {
  BarChartDto,
  BarItemDto,
  CompositionDto,
  KpiDto,
  TrendChartDto,
} from "@/application/dto";
import type { DashboardDeps } from "@/application/ports";
import { nowIsoDate, nowIsoDateTime } from "@/application/time";
import type { ActivityEvent } from "@/domain/activity/activity-event";
import type { ManagedApp } from "@/domain/app/app";
import type { MetricKey, MetricSeries } from "@/domain/metric/metric";
import { sliceLastDays, toKpi } from "@/domain/metric/metric-calculations";
import type { AppId, IsoDate } from "@/domain/shared";
import { addDays } from "@/domain/shared";

const TREND_DAYS = 30;
const TREND_KEY: MetricKey = "sessions";
/** app-detail.md events region — 목록은 최대 20건 */
const EVENT_LIST_LIMIT = 20;
/** 종류 비중·요일 분포는 20건으로는 표본이 얇다. 집계용으로 더 넓게 읽는다 */
const EVENT_ANALYSIS_LIMIT = 200;

const REQUIRED_KEYS: readonly MetricKey[] = [
  "activeUsers",
  "sessions",
  "errorRate",
  "retention",
];

const WEEKDAY_LABELS: readonly string[] = ["일", "월", "화", "수", "목", "금", "토"];

/**
 * `/apps/[appId]` 화면의 데이터를 만든다 (AC-004).
 *
 * **없는 appId 는 `null` 이다. 예외를 던지지 않는다** (AC-003) —
 * 404 로 바꿀지는 라우트가 `notFound()` 로 결정한다. 유스케이스는 프레임워크를 모른다.
 */
export async function getAppDashboard(
  deps: DashboardDeps,
  appId: AppId,
): Promise<AppDashboardDto | null> {
  // 방어선. `proxy` 의 낙관적 검사와 화면 가드가 모두 비껴가도 여기서 멈춘다
  await requireAdmin(deps);
  const app = await deps.apps.findApp(appId);
  if (app === null) {
    return null;
  }

  const generatedAt = nowIsoDateTime(deps.clock);
  const today = nowIsoDate(deps.clock);

  const [rawSeries, events] = await Promise.all([
    deps.metrics.listSeries({
      appIds: [app.id],
      keys: REQUIRED_KEYS,
      days: TREND_DAYS,
    }),
    deps.activity.listEvents({
      appIds: [app.id],
      limit: EVENT_ANALYSIS_LIMIT,
    }),
  ]);

  const series = rawSeries.map((one) => sliceLastDays(one, TREND_DAYS, today));
  const orderedEvents = sortByOccurredAtDesc(events);

  return {
    generatedAt,
    today,
    app,
    kpis: buildAppKpis(app, series),
    trend: buildTrendChart(app, series, today),
    eventKindComposition: buildKindComposition(orderedEvents),
    eventsByWeekday: buildWeekdayVolume(orderedEvents),
    recentEvents: orderedEvents.slice(0, EVENT_LIST_LIMIT),
  };
}

function buildAppKpis(
  app: ManagedApp,
  series: readonly MetricSeries[],
): readonly KpiDto[] {
  const activeUsers = lastTwo(findSeries(series, app.id, "activeUsers")?.points ?? []);
  const sessions = lastTwo(findSeries(series, app.id, "sessions")?.points ?? []);
  const errorRate = lastTwo(findSeries(series, app.id, "errorRate")?.points ?? []);
  const retention = lastTwo(findSeries(series, app.id, "retention")?.points ?? []);

  return [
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
    toKpi({
      key: "retention",
      label: "리텐션",
      unit: "percent",
      value: retention.value,
      previousValue: retention.previousValue,
    }),
  ];
}

/** 계열은 이 앱 하나뿐이다 — 화면은 범례를 그리지 않는다 */
function buildTrendChart(
  app: ManagedApp,
  series: readonly MetricSeries[],
  today: IsoDate,
): TrendChartDto {
  const found = findSeries(series, app.id, TREND_KEY);
  return {
    key: TREND_KEY,
    unit: found?.unit ?? "count",
    days: TREND_DAYS,
    from: addDays(today, -(TREND_DAYS - 1)),
    to: today,
    series: [
      {
        appId: app.id,
        appName: app.name,
        key: TREND_KEY,
        unit: found?.unit ?? "count",
        points: found?.points ?? [],
      },
    ],
  };
}

/** 이벤트 종류(`kind`)별 비중. 종류는 자유 문자열이라 데이터에서 나오는 대로 센다 */
function buildKindComposition(
  events: readonly ActivityEvent[],
): CompositionDto {
  const counts = countBy(events, (event) => event.kind);
  const entries = [...counts.entries()]
    .map(([kind, count]): BarItemDto => ({ id: kind, label: kind, value: count }))
    .sort((a, b) => b.value - a.value);
  return toComposition("count", entries);
}

/** 요일별 이벤트 건수. UTC 기준이라 실행 환경이 달라도 같은 값이 나온다 */
function buildWeekdayVolume(events: readonly ActivityEvent[]): BarChartDto {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const event of events) {
    const day = new Date(event.occurredAt).getUTCDay();
    if (Number.isInteger(day)) {
      counts[day] += 1;
    }
  }
  const items = WEEKDAY_LABELS.map(
    (label, index): BarItemDto => ({
      id: String(index),
      label,
      value: counts[index],
    }),
  );
  return { unit: "count", items };
}
