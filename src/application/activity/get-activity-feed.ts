import { requireAdmin } from "@/application/auth/session";
import type { ActivityFeedDto } from "@/application/activity/dto";
import { sortByOccurredAtDesc } from "@/application/aggregate";
import type { DashboardDeps } from "@/application/ports";
import type { ActivityEvent } from "@/domain/activity/activity-event";
import type { AppId } from "@/domain/shared";

/** activity.md feed region — 최대 50건까지 표시하고 그 이상은 자른다 */
const FEED_LIMIT = 50;

/**
 * `/activity` 화면의 데이터를 만든다.
 *
 * 이벤트 포트는 날짜 범위를 받지 않고 `limit` 만 받으므로 `totalBeforeFilter` 는
 * **같은 limit 아래에서 필터 없이 조회한 건수**다. 빈 상태 두 종을 구분하는 데는 충분하다
 * (AC-006 의 판정은 "0건인가" 이지 "정확히 몇 건인가" 가 아니다).
 */
export async function getActivityFeed(
  deps: DashboardDeps,
  filter: { appIds: readonly AppId[] },
): Promise<ActivityFeedDto> {
  // 방어선. `proxy` 의 낙관적 검사와 화면 가드가 모두 비껴가도 여기서 멈춘다
  await requireAdmin(deps);
  const appliedAppIds = filter.appIds;
  const filterApplied = appliedAppIds.length > 0;

  const [apps, unfiltered] = await Promise.all([
    deps.apps.listApps(),
    deps.activity.listEvents({ appIds: [], limit: FEED_LIMIT }),
  ]);

  let events: readonly ActivityEvent[] = unfiltered;
  if (filterApplied) {
    events = await deps.activity.listEvents({
      appIds: appliedAppIds,
      limit: FEED_LIMIT,
    });
  }

  const items = sortByOccurredAtDesc(events).slice(0, FEED_LIMIT);

  return {
    items,
    apps,
    appliedAppIds,
    limit: FEED_LIMIT,
    truncated: events.length >= FEED_LIMIT,
    totalBeforeFilter: unfiltered.length,
    filterApplied,
  };
}
