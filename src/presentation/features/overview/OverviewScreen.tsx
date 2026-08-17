import { requireSession } from "@/presentation/features/auth/require-session";
import { Suspense } from "react";

import {
  AppSummaryRegion,
  ComparisonRegion,
  CompositionRegion,
  KpiRow,
  OverviewEmptyGate,
  RecentActivityRegion,
  TrendRegion,
} from "@/presentation/features/overview/regions";
import {
  ActivityCardSkeleton,
  AppSummarySkeleton,
  ChartCardSkeleton,
  KpiRowSkeleton,
} from "@/presentation/features/overview/skeletons";
import { Reveal } from "@/presentation/motion/Reveal";

/**
 * `/` 화면의 조립 지점 (screen-id `overview`).
 *
 * 서버 컴포넌트이고 `await` 하지 않는다 — 데이터를 기다리는 것은 각 영역의 몫이다.
 * 덕분에 셸과 영역 골격이 먼저 그려지고, 영역은 자기 `<Suspense>` 안에서 따로 채워진다 (AC-007).
 *
 * `Reveal` 로 content 직계 region 을 순차 등장시킨다 (AC-011). delay 는 index 로 결정되고
 * `prefers-reduced-motion: reduce` 대응은 `globals.css` 의 `.ui-reveal` 이 이미 갖고 있다.
 *
 * AppShell 을 여기서 다시 감싸지 않는다 — `src/app/layout.tsx` 의 `RouteShell` 이 이미 감쌌다.
 */
export async function OverviewScreen() {
  // 화면 진입 가드. 보안 경계는 유스케이스의 requireAdmin 이고 이건 리다이렉트용이다
  await requireSession();

  return (
    <div className="flex flex-col gap-[var(--space-6)]">
      {/* 등록된 앱이 0개일 때만 내용이 생긴다 (state:empty) */}
      <Suspense fallback={null}>
        <OverviewEmptyGate />
      </Suspense>

      <Reveal index={0}>
        <Suspense fallback={<KpiRowSkeleton />}>
          <KpiRow />
        </Suspense>
      </Reveal>

      <Reveal index={1}>
        <Suspense
          fallback={<ChartCardSkeleton title="최근 30일 일별 세션" height={320} />}
        >
          <TrendRegion />
        </Suspense>
      </Reveal>

      {/* split — 두 카드는 서로 독립적으로 로딩·에러 상태를 갖는다 */}
      <Reveal index={2}>
        <div className="grid grid-cols-1 gap-[var(--space-6)] md:grid-cols-2">
          <Suspense
            fallback={<ChartCardSkeleton title="앱별 세션 비중" height={280} />}
          >
            <CompositionRegion />
          </Suspense>
          <Suspense
            fallback={
              <ChartCardSkeleton title="앱별 오류 건수(최근 7일)" height={280} />
            }
          >
            <ComparisonRegion />
          </Suspense>
        </div>
      </Reveal>

      <Reveal index={3}>
        <Suspense fallback={<AppSummarySkeleton />}>
          <AppSummaryRegion />
        </Suspense>
      </Reveal>

      <Reveal index={4}>
        <Suspense fallback={<ActivityCardSkeleton title="최근 활동" />}>
          <RecentActivityRegion />
        </Suspense>
      </Reveal>
    </div>
  );
}
