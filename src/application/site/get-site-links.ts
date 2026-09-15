import { requireAdmin } from "@/application/auth/session";
import type { SiteLinkDto } from "@/application/site/dto";
import type { DashboardDeps } from "@/application/ports";

/**
 * 사이드바에 나열할 사이트 목록.
 *
 * `getSiteList` 와 나눈 이유는 **쓰임이 다르기 때문이다.** 이쪽은 모든 화면의
 * 레이아웃에서 불리므로 메뉴·항목 수를 세지 않는다 — 사이드바는 이름과 주소만 쓴다.
 * 같은 유스케이스를 쓰면 로그인 화면을 그릴 때도 항목 전체를 읽게 된다.
 */
export async function getSiteLinks(
  deps: DashboardDeps,
): Promise<readonly SiteLinkDto[]> {
  await requireAdmin(deps);

  const sites = await deps.sites.listSites();
  return sites.map((site) => ({ slug: site.slug, name: site.name }));
}
