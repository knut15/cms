import { requireSession } from "@/presentation/features/auth/require-session";
import { Suspense } from "react";

import {
  AppCompositionRegion,
  AppEventsRegion,
  AppHeaderRegion,
  AppKpiRow,
  AppTrendRegion,
  AppVolumeRegion,
} from "@/presentation/features/app-detail/regions";
import {
  AppChartSkeleton,
  AppEventsSkeleton,
  AppHeaderSkeleton,
  AppKpiRowSkeleton,
} from "@/presentation/features/app-detail/skeletons";
import { Reveal } from "@/presentation/motion/Reveal";

/**
 * `/apps/[appId]` 화면의 조립 지점 (screen-id `app-detail`).
 *
 * `await` 하지 않는다. 영역마다 `<Suspense>` 를 두어 KPI·추이·구성·요일·이벤트가
 * 각자 로딩·에러 상태를 갖게 한다 (AC-007, AC-008).
 *
 * 반응형(AC-013): >=1280 에서 구성:요일 = 5:7 이고, 1024~1279 는 1:1 2열,
 * 그 아래는 1열이다. `md`=1024 / `lg`=1280 은 `globals.css` 의 `@theme inline` 이
 * AC-013 구간에 맞춰 재정의한 값이다.
 *
 * 라우트 전환 애니메이션은 `RouteShell` 의 `PageTransition` 이 이미 감싸고 있다.
 */
export async function AppDetailScreen({ appId }: { appId: string }) {
  // 화면 진입 가드. 보안 경계는 유스케이스의 requireAdmin 이고 이건 리다이렉트용이다
  await requireSession();

  return (
    <div className="flex flex-col gap-[var(--space-6)]">
      <Reveal index={0}>
        <Suspense fallback={<AppHeaderSkeleton />}>
          <AppHeaderRegion appId={appId} />
        </Suspense>
      </Reveal>

      <Reveal index={1}>
        <Suspense fallback={<AppKpiRowSkeleton />}>
          <AppKpiRow appId={appId} />
        </Suspense>
      </Reveal>

      <Reveal index={2}>
        <Suspense fallback={<AppChartSkeleton title="최근 30일 세션" height={320} />}>
          <AppTrendRegion appId={appId} />
        </Suspense>
      </Reveal>

      <Reveal index={3}>
        <div className="grid grid-cols-1 gap-[var(--space-6)] md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Suspense
              fallback={<AppChartSkeleton title="이벤트 종류 비중" height={280} />}
            >
              <AppCompositionRegion appId={appId} />
            </Suspense>
          </div>
          <div className="lg:col-span-7">
            <Suspense
              fallback={<AppChartSkeleton title="요일별 이벤트 건수" height={280} />}
            >
              <AppVolumeRegion appId={appId} />
            </Suspense>
          </div>
        </div>
      </Reveal>

      <Reveal index={4}>
        <Suspense fallback={<AppEventsSkeleton title="최근 이벤트" />}>
          <AppEventsRegion appId={appId} />
        </Suspense>
      </Reveal>
    </div>
  );
}
