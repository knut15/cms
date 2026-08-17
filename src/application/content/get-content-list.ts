import { requireAdmin } from "@/application/auth/session";
import type { ContentListDto } from "@/application/content/dto";
import type { ListFilter } from "@/application/dto";
import type { DashboardDeps } from "@/application/ports";
import type { ContentItem, ContentStatus } from "@/domain/content/content-item";
import { isContentStatus } from "@/domain/content/content-item";

/**
 * `/content` 화면의 데이터를 만든다 (AC-005, AC-006).
 *
 * **필터가 빈 배열이면 "전체"** 다. 전체 조회를 항상 한 번 해서 `totalBeforeFilter` 를 얻고,
 * 필터가 걸렸을 때만 조회를 한 번 더 한다 — 그 수치가 있어야 화면이
 * "아직 없음"(no-data)과 "필터 결과 없음"(no-result)을 구분할 수 있다.
 */
export async function getContentList(
  deps: DashboardDeps,
  filter: ListFilter,
): Promise<ContentListDto> {
  // 방어선. `proxy` 의 낙관적 검사와 화면 가드가 모두 비껴가도 여기서 멈춘다
  await requireAdmin(deps);
  const appliedAppIds = filter.appIds;
  // URL 검색 파라미터에서 온 문자열을 도메인 타입 가드로 좁힌다. 단언을 쓰지 않는다.
  const appliedStatuses: readonly ContentStatus[] =
    filter.statuses.filter(isContentStatus);
  const filterApplied = appliedAppIds.length > 0 || filter.statuses.length > 0;

  const [apps, unfiltered] = await Promise.all([
    deps.apps.listApps(),
    deps.content.listContent({ appIds: [], statuses: [] }),
  ]);

  let items: readonly ContentItem[] = unfiltered;
  if (filterApplied) {
    // 상태를 지정했는데 유효한 값이 하나도 없으면 결과는 0건이다.
    // 빈 배열을 그대로 넘기면 "전체" 로 해석되어 필터가 사라진다.
    items =
      filter.statuses.length > 0 && appliedStatuses.length === 0
        ? []
        : await deps.content.listContent({
            appIds: appliedAppIds,
            statuses: appliedStatuses,
          });
  }

  return {
    items,
    apps,
    appliedAppIds,
    appliedStatuses,
    totalBeforeFilter: unfiltered.length,
    filterApplied,
  };
}
