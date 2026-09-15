import { requireAdmin } from "@/application/auth/session";
import type { SiteListDto, SiteSummaryDto } from "@/application/site/dto";
import type { DashboardDeps } from "@/application/ports";

/**
 * `/sites` 화면의 데이터를 만든다.
 *
 * 사이트마다 메뉴를 따로 조회하면 사이트가 늘 때마다 질의가 늘어난다(N+1).
 * 메뉴는 사이트별로만 읽을 수 있는 포트라 어쩔 수 없이 사이트 수만큼 돌지만,
 * **항목은 한 번에 전부 읽어** 메뉴 id 로 센다.
 */
export async function getSiteList(deps: DashboardDeps): Promise<SiteListDto> {
  await requireAdmin(deps);

  const sites = await deps.sites.listSites();
  const entries = await deps.sites.listEntries({ navIds: [] });

  const summaries: SiteSummaryDto[] = await Promise.all(
    sites.map(async (site): Promise<SiteSummaryDto> => {
      const menus = await deps.sites.listNavigation(site.id);
      const menuIds = new Set(menus.map((menu) => menu.id));
      return {
        site,
        menuCount: menus.length,
        entryCount: entries.filter((entry) => menuIds.has(entry.navId)).length,
      };
    }),
  );

  return { sites: summaries };
}
