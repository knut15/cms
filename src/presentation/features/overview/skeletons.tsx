import { ActivityFeed } from "@/presentation/components/ActivityFeed";
import { Card } from "@/presentation/components/Card";
import { KpiCard } from "@/presentation/components/KpiCard";
import { Skeleton } from "@/presentation/components/Skeleton";

/**
 * 영역별 로딩 자리표시자 (AC-007).
 *
 * 화면 전체를 덮는 `loading.tsx` 를 쓰지 않는다 — 스펙의 state:loading 은
 * "각 region 을 Skeleton 으로 치환하고 header·사이드바는 유지한다" 이다.
 * 그래서 각 영역이 자기 `<Suspense fallback>` 으로 이 컴포넌트들을 쓴다.
 *
 * KPI 는 라벨이 데이터와 무관하게 고정이라 **카드 골격과 라벨을 유지한 채** 수치 줄만 비운다.
 * 차트는 카드 골격을 유지하고 본문만 Skeleton 으로 바꾼다.
 */

/** AC-001 의 4개 카드. 라벨 순서는 `get-overview.ts` 가 만드는 순서와 같다 */
const OVERVIEW_KPI_LABELS: readonly string[] = [
  "앱 수",
  "총 활성 사용자",
  "총 세션",
  "평균 오류율",
];

export const KPI_ROW_CLASS =
  "grid grid-cols-1 gap-[var(--space-6)] sm:grid-cols-2 lg:grid-cols-4";

export function KpiRowSkeleton() {
  return (
    <div className={KPI_ROW_CLASS}>
      {OVERVIEW_KPI_LABELS.map((label) => (
        <KpiCard key={label} label={label} value="" delta={null} state="loading" />
      ))}
    </div>
  );
}

/** 차트 카드 골격 + 본문 Skeleton. 높이는 화면 스펙의 tokens 줄에서 온다 */
export function ChartCardSkeleton({
  title,
  height,
}: {
  title: string;
  height: number;
}) {
  return (
    <Card title={title}>
      <div aria-busy="true">
        <Skeleton width="100%" height={height} />
      </div>
    </Card>
  );
}

export function AppSummarySkeleton() {
  return (
    <div className="grid grid-cols-1 gap-[var(--space-6)] sm:grid-cols-2">
      {[0, 1].map((slot) => (
        <Card key={slot} ariaLabel="앱 요약 불러오는 중">
          <div aria-busy="true" className="flex flex-col gap-[var(--space-4)]">
            <Skeleton width={160} height={24} />
            <Skeleton width="100%" height={64} />
          </div>
        </Card>
      ))}
    </div>
  );
}

export function ActivityCardSkeleton({ title }: { title: string }) {
  return (
    <Card title={title} padding={0}>
      <ActivityFeed items={[]} state="loading" />
    </Card>
  );
}
