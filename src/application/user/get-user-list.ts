import { requireAdmin } from "@/application/auth/session";
import type { ListFilter } from "@/application/dto";
import type { DashboardDeps } from "@/application/ports";
import type { UserListDto } from "@/application/user/dto";
import type { ManagedUser, UserStatus } from "@/domain/user/user";
import { isUserStatus } from "@/domain/user/user";

/**
 * `/users` 화면의 데이터를 만든다 (AC-005, AC-006).
 * 필터 해석 규칙은 `getContentList` 와 동일하다 — 빈 배열은 "전체" 다.
 */
export async function getUserList(
  deps: DashboardDeps,
  filter: ListFilter,
): Promise<UserListDto> {
  // 방어선. `proxy` 의 낙관적 검사와 화면 가드가 모두 비껴가도 여기서 멈춘다
  await requireAdmin(deps);
  const appliedAppIds = filter.appIds;
  const appliedStatuses: readonly UserStatus[] =
    filter.statuses.filter(isUserStatus);
  const filterApplied = appliedAppIds.length > 0 || filter.statuses.length > 0;

  const [apps, unfiltered] = await Promise.all([
    deps.apps.listApps(),
    deps.users.listUsers({ appIds: [], statuses: [] }),
  ]);

  let items: readonly ManagedUser[] = unfiltered;
  if (filterApplied) {
    items =
      filter.statuses.length > 0 && appliedStatuses.length === 0
        ? []
        : await deps.users.listUsers({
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
