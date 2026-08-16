import Link from "next/link";

import type { OverviewDto } from "@/application";
import { ActivityFeed } from "@/presentation/components/ActivityFeed";
import { BarChartCard } from "@/presentation/charts/BarChartCard";
import { Card } from "@/presentation/components/Card";
import { DoughnutChartCard } from "@/presentation/charts/DoughnutChartCard";
import { EmptyState } from "@/presentation/components/EmptyState";
import { KpiCard } from "@/presentation/components/KpiCard";
import { LineChartCard } from "@/presentation/charts/LineChartCard";
import { StatusBadge } from "@/presentation/components/StatusBadge";
import {
  appStatusVariant,
  formatMetricValue,
  kpiDeltaPercent,
  paletteToken,
  seriesTokenMap,
  seriesTokenOf,
  toActivityItems,
  toBarView,
  toDoughnutSlices,
  toTrendView,
} from "@/presentation/features/overview/dashboard-view";
import { loadOverview } from "@/presentation/features/overview/loader";
import { RegionError } from "@/presentation/features/overview/RegionError";
import { KPI_ROW_CLASS } from "@/presentation/features/overview/skeletons";
import { APP_STATUS_LABEL } from "@/presentation/view-model/labels";

/**
 * `/` 화면의 데이터 영역들. **각각이 자기 데이터를 직접 가져오는 async 서버 컴포넌트**다.
 *
 * 상위에서 한 번 조회해 prop 으로 내리지 않는 이유: 그러면 상위가 await 하는 순간
 * 화면 전체가 하나의 로딩 단위가 되어 영역별 Skeleton(AC-007)이 의미를 잃는다.
 * 같은 요청 안의 중복 호출은 `loader.ts` 의 `cache()` 가 접는다.
 *
 * **에러 경계도 영역 단위다** (AC-008). 조회 실패를 여기서 `try/catch` 로 잡아
 * 그 영역만 `RegionError` 로 치환한다. `src/app/error.tsx` 는 최후의 그물일 뿐이고,
 * 그것만 두면 한 영역의 실패가 화면 전체를 지운다.
 */

/** 화면 스펙 state:error 의 문구 원문 */
const ERROR_TITLE = "지표를 불러오지 못했습니다";
const ERROR_DESCRIPTION = "잠시 후 다시 시도해 주세요.";

const TREND_HEIGHT = 320;

/** 조회 결과 또는 실패. 예외를 값으로 바꿔 영역이 자기 상태를 고를 수 있게 한다 */
type Loaded = { ok: true; data: OverviewDto } | { ok: false };

async function load(): Promise<Loaded> {
  try {
    return { ok: true, data: await loadOverview() };
  } catch {
    // 원인 문자열을 화면에 내보내지 않는다 — ErrorPanel 스펙이 기술 용어를 금지한다
    return { ok: false };
  }
}

function RegionFailure() {
  return <RegionError title={ERROR_TITLE} description={ERROR_DESCRIPTION} />;
}

function ChartFailure({ title }: { title: string }) {
  return (
    <Card title={title}>
      <RegionFailure />
    </Card>
  );
}

/**
 * 등록된 앱이 0개일 때만 나타나는 빈 상태 (state:empty).
 *
 * 다른 영역은 앱이 0개면 `null` 을 돌려주므로, 결과적으로 content 전체가
 * 이 EmptyState 하나로 치환된다. 앱이 있으면 이 영역은 아무것도 그리지 않는다.
 */
export async function OverviewEmptyGate() {
  const result = await load();
  if (!result.ok || result.data.apps.length > 0) {
    return null;
  }

  return (
    <EmptyState
      variant="no-data"
      title="등록된 앱이 없습니다"
      description="앱을 등록하면 여기에 지표가 표시됩니다."
      action={{ label: "설정으로 이동", href: "/settings" }}
    />
  );
}

/** AC-001 — 앱 수 · 총 활성 사용자 · 총 세션 · 평균 오류율 */
export async function KpiRow() {
  const result = await load();
  if (!result.ok) {
    return (
      <div className={KPI_ROW_CLASS}>
        <RegionFailure />
      </div>
    );
  }
  if (result.data.apps.length === 0) {
    return null;
  }

  return (
    <div className={KPI_ROW_CLASS}>
      {result.data.kpis.map((kpi) => (
        <KpiCard
          key={kpi.key}
          label={kpi.label}
          value={formatMetricValue(kpi.value, kpi.unit)}
          delta={kpiDeltaPercent(kpi)}
          invertDelta={kpi.inverted}
        />
      ))}
    </div>
  );
}

/** AC-002 — 최근 30일 일별 세션을 앱별 선으로 겹쳐 그린다 */
export async function TrendRegion() {
  const title = "최근 30일 일별 세션";
  const result = await load();
  if (!result.ok) {
    return <ChartFailure title={title} />;
  }
  if (result.data.apps.length === 0) {
    return null;
  }

  const tokens = seriesTokenMap(result.data.apps);
  const view = toTrendView(result.data.trend, tokens);

  return (
    <LineChartCard
      title={title}
      labels={view.labels}
      series={view.series}
      height={TREND_HEIGHT}
      yAxisLabel="세션"
    />
  );
}

/** 앱별 세션 비중 (도넛) */
export async function CompositionRegion() {
  const title = "앱별 세션 비중";
  const result = await load();
  if (!result.ok) {
    return <ChartFailure title={title} />;
  }
  if (result.data.apps.length === 0) {
    return null;
  }

  const tokens = seriesTokenMap(result.data.apps);
  const share = result.data.sessionShare;
  const slices = toDoughnutSlices(
    share,
    (id, index) => tokens.get(id) ?? seriesTokenOf(id, index),
  );

  return (
    <DoughnutChartCard
      title={title}
      slices={slices}
      centerLabel="총 세션"
      centerValue={formatMetricValue(share.total, share.unit)}
    />
  );
}

/** 앱별 오류 건수 비교 (막대) */
export async function ComparisonRegion() {
  const title = "앱별 오류 건수(최근 7일)";
  const result = await load();
  if (!result.ok) {
    return <ChartFailure title={title} />;
  }
  if (result.data.apps.length === 0) {
    return null;
  }

  // 계열 1개짜리 막대다. 막대마다 색을 달리하려면 계열을 앱 수만큼 만들어야 하는데
  // 그러면 범주당 빈 막대가 생겨 오히려 읽기 어렵다. 색 구분은 도넛·추이가 맡는다.
  // 계열 3번을 쓰는 이유: 1·2번은 앱 고정 배정이라 특정 앱 색으로 오독될 수 있다.
  const view = toBarView(
    result.data.errorComparison,
    "errors",
    "오류 건수",
    paletteToken(2),
  );

  return <BarChartCard title={title} labels={view.labels} series={view.series} />;
}

/** 등록된 앱을 카드로 나열한다. 앱 수 N개를 그대로 처리한다 */
export async function AppSummaryRegion() {
  const result = await load();
  if (!result.ok) {
    return (
      <Card ariaLabel="앱 요약">
        <RegionFailure />
      </Card>
    );
  }
  if (result.data.apps.length === 0) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 gap-[var(--space-6)] sm:grid-cols-2">
      {result.data.appSummaries.map((summary) => (
        <Card
          key={summary.app.id}
          title={summary.app.name}
          description={summary.app.description}
          action={
            <Link className="ui-link" href={`/apps/${summary.app.id}`}>
              상세 보기
            </Link>
          }
          footer={
            <StatusBadge
              variant={appStatusVariant(summary.app)}
              label={APP_STATUS_LABEL[summary.app.status]}
              srPrefix
            />
          }
        >
          <div className="grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-3">
            {summary.kpis.map((kpi) => (
              <KpiCard
                key={kpi.key}
                label={kpi.label}
                value={formatMetricValue(kpi.value, kpi.unit)}
                delta={kpiDeltaPercent(kpi)}
                invertDelta={kpi.inverted}
                compact
              />
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

/** 두 앱의 최근 이벤트 8건. 더 보려면 /activity 로 이동한다 */
export async function RecentActivityRegion() {
  const title = "최근 활동";
  const result = await load();
  if (!result.ok) {
    return (
      <Card title={title}>
        <RegionFailure />
      </Card>
    );
  }
  if (result.data.apps.length === 0) {
    return null;
  }

  const items = toActivityItems(result.data.recentActivity, result.data.apps);

  return (
    <Card
      title={title}
      padding={0}
      action={
        <Link className="ui-link" href="/activity">
          전체 보기
        </Link>
      }
    >
      <ActivityFeed items={items} limit={8} />
    </Card>
  );
}
