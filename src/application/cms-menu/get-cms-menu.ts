import { requireAdmin } from "@/application/auth/session";
import type { CmsMenuDto } from "@/application/cms-menu/dto";
import type { DashboardDeps } from "@/application/ports";

/**
 * 저장된 사이드바 구성을 읽는다.
 *
 * 저장된 적이 없으면 빈 배열이고, 그것은 오류가 아니다 —
 * 카탈로그 순서 그대로 쓰라는 뜻이다 (`resolveMenuOrder` 참조).
 */
export async function getCmsMenu(deps: DashboardDeps): Promise<CmsMenuDto> {
  await requireAdmin(deps);
  return { settings: await deps.cmsMenu.listSettings() };
}
