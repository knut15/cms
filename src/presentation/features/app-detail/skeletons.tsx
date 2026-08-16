import { ActivityFeed } from "@/presentation/components/ActivityFeed";
import { Card } from "@/presentation/components/Card";
import { KpiCard } from "@/presentation/components/KpiCard";
import { Skeleton } from "@/presentation/components/Skeleton";

/**
 * `/apps/[appId]` 의 영역별 로딩 자리표시자 (AC-007).
 *
 * 앱 이름은 데이터에서 오므로 제목 자리에 Skeleton(폭 160, 높이 24)을 둔다 —
 * 화면 스펙 state:loading 의 값 그대로다.
 */

/** `get-app-dashboard.ts` 가 만드는 KPI 순서와 같다 */
const APP_KPI_LABELS: readonly string[] = [
  "활성 사용자",
  "세션",
  "오류율",
  "리텐션",
];

export const KPI_ROW_CLASS =
  "grid grid-cols-1 gap-[var(--space-6)] sm:grid-cols-2 lg:grid-cols-4";

export function AppHeaderSkeleton() {
  return (
    <div className="flex items-center gap-[var(--space-3)]" aria-busy="true">
      <Skeleton width={160} height={24} />
    </div>
  );
}

export function AppKpiRowSkeleton() {
  return (
    <div className={KPI_ROW_CLASS}>
      {APP_KPI_LABELS.map((label) => (
        <KpiCard key={label} label={label} value="" delta={null} state="loading" />
      ))}
    </div>
  );
}

export function AppChartSkeleton({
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

export function AppEventsSkeleton({ title }: { title: string }) {
  return (
    <Card title={title} padding={0}>
      <ActivityFeed items={[]} state="loading" showAppLink={false} />
    </Card>
  );
}
