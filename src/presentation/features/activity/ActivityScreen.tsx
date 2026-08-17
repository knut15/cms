import { requireSession } from "@/presentation/features/auth/require-session";
import { Suspense } from "react";
import type { CSSProperties } from "react";

import {
  ActivityFilterSection,
  ActivityFilterSkeleton,
} from "@/presentation/features/activity/ActivityFilterSection";
import {
  ActivityFeedSection,
  ActivityFeedSkeleton,
} from "@/presentation/features/activity/ActivityFeedSection";
import type { RawSearchParams } from "@/presentation/view-model/search-params";
import { parseAppFilter } from "@/presentation/view-model/search-params";

const PAGE_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-6)",
};

/**
 * `/activity` 화면.
 *
 * 앱 필터만 있고 상태 필터는 없다 — 이벤트에는 상태 개념이 없다.
 * 필터 바와 피드는 서로 다른 `<Suspense>` 경계이며, 피드 경계의 `key` 에 필터 값을 넣어
 * 필터가 바뀌면 피드만 fallback 으로 돌아간다 (AC-007, AC-008).
 */
export async function ActivityScreen({ searchParams }: { searchParams: RawSearchParams }) {
  // 화면 진입 가드. 보안 경계는 유스케이스의 requireAdmin 이고 이건 리다이렉트용이다
  await requireSession();

  const filter = parseAppFilter(searchParams);
  const boundaryKey = filter.appIds.join(",");

  return (
    <div style={PAGE_STYLE}>
      <Suspense fallback={<ActivityFilterSkeleton />}>
        <ActivityFilterSection />
      </Suspense>

      <Suspense key={boundaryKey} fallback={<ActivityFeedSkeleton />}>
        <ActivityFeedSection filter={filter} />
      </Suspense>
    </div>
  );
}
