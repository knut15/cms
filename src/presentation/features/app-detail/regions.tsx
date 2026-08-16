import Link from "next/link";

import type { AppDashboardDto } from "@/application";
import { ActivityFeed } from "@/presentation/components/ActivityFeed";
import { BarChartCard } from "@/presentation/charts/BarChartCard";
import { Card } from "@/presentation/components/Card";
import { DoughnutChartCard } from "@/presentation/charts/DoughnutChartCard";
import { EmptyState } from "@/presentation/components/EmptyState";
import { KpiCard } from "@/presentation/components/KpiCard";
import { LineChartCard } from "@/presentation/charts/LineChartCard";
import { StatusBadge } from "@/presentation/components/StatusBadge";
import { loadAppDashboard } from "@/presentation/features/app-detail/loader";
import { KPI_ROW_CLASS } from "@/presentation/features/app-detail/skeletons";
import {
  appStatusVariant,
  barHasValue,
  formatMetricValue,
  kpiDeltaPercent,
  paletteToken,
  seriesTokenOf,
  toActivityItems,
  toBarView,
  toDoughnutSlices,
  toTrendView,
  trendHasPoints,
} from "@/presentation/features/overview/dashboard-view";
import { RegionError } from "@/presentation/features/overview/RegionError";
import { APP_STATUS_LABEL } from "@/presentation/view-model/labels";
import { toSearchQuery } from "@/presentation/view-model/search-params";

/**
 * `/apps/[appId]` 의 데이터 영역들 (AC-004).
 *
 * 개요 화면과 같은 구조다 — 영역마다 자기 데이터를 직접 가져오는 async 서버 컴포넌트이고,
 * 조회 실패는 `try/catch` 로 잡아 **그 영역만** `RegionError` 로 치환한다 (AC-008).
 * 공용 변환(`dashboard-view.ts`)과 재시도 패널(`RegionError.tsx`)은 개요 피처 폴더에 있다 —
 * 두 화면 모두 이 담당의 소유라 사본을 두 벌 만들지 않았다.
 *
 * 없는 앱은 여기서 처리하지 않는다. `src/app/apps/[appId]/page.tsx` 가 `notFound()` 를
 * 부르고 `not-found.tsx` 가 404 화면을 낸다 (AC-003) — 응답 상태 코드를 404 로 만들려면
 * 스트리밍이 시작되기 전에 판정해야 하기 때문이다.
 */

/** 화면 스펙 state:error 의 문구 원문 (404 와 다르다) */
const ERROR_TITLE = "이 영역을 불러오지 못했습니다";
const ERROR_DESCRIPTION = "잠시 후 다시 시도해 주세요.";

/** 화면 스펙 state:empty 의 문구 원문. CTA 는 없다 */
const EMPTY_TITLE = "아직 수집된 데이터가 없습니다";
const EMPTY_DESCRIPTION = "앱에서 이벤트가 발생하면 여기에 표시됩니다.";

const TREND_HEIGHT = 320;
const EVENT_LIMIT = 20;

type Loaded = { ok: true; data: AppDashboardDto } | { ok: false };

/**
 * 영역용 조회. `null`(없는 앱)도 실패로 접는다 —
 * 여기까지 왔다면 `page.tsx` 가 이미 존재를 확인했으므로 `null` 은 정상 경로가 아니다.
 */
async function load(appId: string): Promise<Loaded> {
  try {
    const data = await loadAppDashboard(appId);
    return data === null ? { ok: false } : { ok: true, data };
  } catch {
    return { ok: false };
  }
}

function RegionFailure() {
  return <RegionError title={ERROR_TITLE} description={ERROR_DESCRIPTION} />;
}

function CardFailure({ title }: { title: string }) {
  return (
    <Card title={title}>
      <RegionFailure />
    </Card>
  );
}

function CardEmpty({ title }: { title: string }) {
  return (
    <Card title={title}>
      <EmptyState
        variant="no-data"
        title={EMPTY_TITLE}
        description={EMPTY_DESCRIPTION}
        size="sm"
      />
    </Card>
  );
}

/**
 * 앱 이름과 상태 뱃지.
 *
 * TopBar 의 `<h1>` 은 `RouteShell`(공용 UI 킷)이 "앱 상세" 로 고정해 렌더한다.
 * 그 파일은 이 담당의 소유가 아니고, 라우트가 제목을 넘길 통로도 없어
 * 앱 이름을 **content 최상단 제목**으로 그린다. 문서 제목(`<title>`)은
 * `page.tsx` 의 `generateMetadata` 가 앱 이름으로 채운다.
 */
export async function AppHeaderRegion({ appId }: { appId: string }) {
  const result = await load(appId);
  if (!result.ok) {
    return <RegionFailure />;
  }

  const app = result.data.app;
  const contentQuery = toSearchQuery({ appIds: [app.id] });

  return (
    <div className="flex flex-wrap items-center gap-[var(--space-3)]">
      <h2 className="ui-card__title">{app.name}</h2>
      <StatusBadge
        variant={appStatusVariant(app)}
        label={APP_STATUS_LABEL[app.status]}
        srPrefix
      />
      <span className="ui-card__desc">{app.description}</span>
      <Link className="ui-link" href={`/content${contentQuery}`}>
        이 앱의 콘텐츠 보기
      </Link>
    </div>
  );
}

/** AC-004 — 활성 사용자 · 세션 · 오류율 · 리텐션 */
export async function AppKpiRow({ appId }: { appId: string }) {
  const result = await load(appId);
  if (!result.ok) {
    return (
      <div className={KPI_ROW_CLASS}>
        <RegionFailure />
      </div>
    );
  }

  // state:empty — 지표가 0건이면 값 0 과 "전일 대비 변화 없음" 으로 표시한다.
  // KpiCard 는 delta=null 을 "비교할 전일 데이터 없음" 으로 읽으므로 0 을 넘겨야 한다.
  const empty = !trendHasPoints(result.data.trend);

  return (
    <div className={KPI_ROW_CLASS}>
      {result.data.kpis.map((kpi) => (
        <KpiCard
          key={kpi.key}
          label={kpi.label}
          value={formatMetricValue(kpi.value, kpi.unit)}
          delta={empty ? 0 : kpiDeltaPercent(kpi)}
          invertDelta={kpi.inverted}
        />
      ))}
    </div>
  );
}

/** 최근 30일 추이. 계열이 1개라 범례를 두지 않는다 (LineChartCard 가 자동으로 끈다) */
export async function AppTrendRegion({ appId }: { appId: string }) {
  const result = await load(appId);
  if (!result.ok) {
    return <CardFailure title="최근 30일 세션" />;
  }

  const title = `${result.data.app.name} 최근 30일 세션`;
  if (!trendHasPoints(result.data.trend)) {
    return <CardEmpty title={title} />;
  }

  const tokens = new Map([
    [result.data.app.id, seriesTokenOf(result.data.app.id, 0)],
  ]);
  const view = toTrendView(result.data.trend, tokens);

  return (
    <LineChartCard
      title={title}
      labels={view.labels}
      series={view.series}
      height={TREND_HEIGHT}
      yAxisLabel="세션"
      fill
    />
  );
}

/** 이벤트 종류별 비중 (도넛) */
export async function AppCompositionRegion({ appId }: { appId: string }) {
  const title = "이벤트 종류 비중";
  const result = await load(appId);
  if (!result.ok) {
    return <CardFailure title={title} />;
  }

  const composition = result.data.eventKindComposition;
  if (composition.slices.length === 0 || composition.total === 0) {
    return <CardEmpty title={title} />;
  }

  // 종류는 자유 문자열이라 고정 배정이 없다. 큰 조각부터 팔레트 순서대로 준다.
  const slices = toDoughnutSlices(composition, (_id, index) => paletteToken(index));

  return (
    <DoughnutChartCard
      title={title}
      slices={slices}
      centerLabel="총 이벤트"
      centerValue={formatMetricValue(composition.total, composition.unit)}
    />
  );
}

/** 요일별 이벤트 건수 (막대) */
export async function AppVolumeRegion({ appId }: { appId: string }) {
  const title = "요일별 이벤트 건수";
  const result = await load(appId);
  if (!result.ok) {
    return <CardFailure title={title} />;
  }

  if (!barHasValue(result.data.eventsByWeekday)) {
    return <CardEmpty title={title} />;
  }

  const view = toBarView(
    result.data.eventsByWeekday,
    result.data.app.id,
    "이벤트",
    seriesTokenOf(result.data.app.id, 0),
  );

  return <BarChartCard title={title} labels={view.labels} series={view.series} />;
}

/** 이 앱의 최근 이벤트. 시간 내림차순, 최대 20건 */
export async function AppEventsRegion({ appId }: { appId: string }) {
  const title = "최근 이벤트";
  const result = await load(appId);
  if (!result.ok) {
    return <CardFailure title={title} />;
  }

  if (result.data.recentEvents.length === 0) {
    return <CardEmpty title={title} />;
  }

  const items = toActivityItems(result.data.recentEvents, [result.data.app]);
  const activityQuery = toSearchQuery({ appIds: [result.data.app.id] });

  return (
    <Card
      title={title}
      padding={0}
      action={
        <Link className="ui-link" href={`/activity${activityQuery}`}>
          활동 전체 보기
        </Link>
      }
    >
      {/* 이 화면 안에서는 앱이 하나뿐이라 앱 이름을 링크로 만들지 않는다 */}
      <ActivityFeed items={items} limit={EVENT_LIMIT} showAppLink={false} />
    </Card>
  );
}
