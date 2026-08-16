import type { CSSProperties } from "react";

import type { ActivityFeedDto } from "@/application";
import { getActivityFeed } from "@/application";
import { createDashboardDeps } from "@/composition";
import { ActivityFeed } from "@/presentation/components/ActivityFeed";
import { Card } from "@/presentation/components/Card";
import { EmptyState } from "@/presentation/components/EmptyState";
import type { ActivityItem } from "@/presentation/components/types";
import { ActivityErrorRegion } from "@/presentation/features/activity/ActivityErrorRegion";
import { buildAppSeriesTokens } from "@/presentation/features/activity/app-series-token";

const COUNT_STYLE: CSSProperties = {
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-secondary)",
};

const NOTE_STYLE: CSSProperties = {
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
};

const SECTION_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-3)",
};

/** 피드 영역의 로딩 fallback (AC-007). header·filter 는 이 경계 밖이라 남는다 */
export function ActivityFeedSkeleton() {
  return (
    <div style={SECTION_STYLE}>
      <p style={COUNT_STYLE}>&nbsp;</p>
      <Card padding={0} ariaLabel="활동 목록">
        <ActivityFeed items={[]} state="loading" />
      </Card>
    </div>
  );
}

/**
 * 활동 피드 영역. 이 컴포넌트만 데이터를 가져온다.
 * 조회 실패는 여기서 잡아 피드 영역만 치환한다 (AC-008).
 */
export async function ActivityFeedSection({
  filter,
}: {
  filter: { appIds: readonly string[] };
}) {
  const dto = await loadActivityFeed(filter);
  if (dto === null) return <ActivityErrorRegion />;
  return <ActivityFeedView dto={dto} />;
}

/** 조회 실패를 `null` 로 바꾼다. JSX 를 try/catch 안에서 만들지 않는다 */
async function loadActivityFeed(filter: {
  appIds: readonly string[];
}): Promise<ActivityFeedDto | null> {
  try {
    return await getActivityFeed(createDashboardDeps(), filter);
  } catch {
    return null;
  }
}

function ActivityFeedView({ dto }: { dto: ActivityFeedDto }) {
  const appName = new Map(dto.apps.map((app) => [app.id, app.name]));
  const seriesToken = buildAppSeriesTokens(dto.apps);

  // 도메인 이벤트 → UI 킷의 표시 타입. `at` 은 ISO 문자열이라 직렬화 가능하다
  const items: ActivityItem[] = dto.items.map((event) => ({
    id: event.id,
    appId: event.appId,
    appName: appName.get(event.appId) ?? event.appId,
    appColorToken: seriesToken.get(event.appId) ?? "--chart-series-1",
    kind: event.kind,
    message: event.message,
    at: event.occurredAt,
  }));

  if (items.length === 0) {
    return (
      <div style={SECTION_STYLE}>
        <p style={COUNT_STYLE} aria-live="polite">
          총 0건
        </p>
        {dto.totalBeforeFilter === 0 ? (
          <EmptyState
            variant="no-data"
            title="아직 활동이 없습니다"
            description="앱에서 이벤트가 발생하면 여기에 표시됩니다."
          />
        ) : (
          <EmptyState
            variant="no-result"
            title="이 앱의 활동이 없습니다"
            description="다른 앱을 선택하거나 필터를 초기화해 보세요."
            action={{ label: "필터 초기화", href: "/activity" }}
          />
        )}
      </div>
    );
  }

  return (
    <div style={SECTION_STYLE}>
      <p style={COUNT_STYLE} aria-live="polite">
        {dto.appliedAppIds.length > 0 ? `필터 적용 · 총 ${items.length}건` : `총 ${items.length}건`}
      </p>
      <Card padding={0} ariaLabel="활동 목록">
        <ActivityFeed items={items} grouped="byDay" limit={dto.limit} />
      </Card>
      {dto.truncated ? <p style={NOTE_STYLE}>최근 {dto.limit}건만 표시합니다</p> : null}
    </div>
  );
}
