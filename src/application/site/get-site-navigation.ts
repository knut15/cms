import { requireAdmin } from "@/application/auth/session";
import type {
  MenuSummaryDto,
  SiteNavigationDto,
} from "@/application/site/dto";
import type { DashboardDeps } from "@/application/ports";

/**
 * `/sites/[site]` 화면의 데이터를 만든다.
 *
 * 사이트가 없으면 **`null` 을 돌려준다.** 던지지 않는다 — 주소를 잘못 친 것은
 * 오류 화면이 아니라 not-found 로 가야 하고, 그 판정은 라우트가 한다.
 *
 * 항목은 메뉴별로 세야 하므로 **그 사이트의 메뉴 전체를 한 번에** 넘겨 조회한다.
 */
export async function getSiteNavigation(
  deps: DashboardDeps,
  siteSlug: string,
): Promise<SiteNavigationDto | null> {
  await requireAdmin(deps);

  const site = await deps.sites.findSiteBySlug(siteSlug);
  if (site === null) {
    return null;
  }

  const menus = await deps.sites.listNavigation(site.id);
  // 메뉴가 없으면 조회를 건너뛴다. 빈 배열은 "전체" 라 그대로 넘기면 다른 사이트 항목까지 센다
  const entries =
    menus.length === 0
      ? []
      : await deps.sites.listEntries({ navIds: menus.map((menu) => menu.id) });

  const summaries: MenuSummaryDto[] = menus.map((item) => {
    const owned = entries.filter((entry) => entry.navId === item.id);
    return {
      item,
      entryCount: owned.length,
      publishedCount: owned.filter((entry) => entry.status === "published")
        .length,
    };
  });

  return { site, menus: summaries };
}
