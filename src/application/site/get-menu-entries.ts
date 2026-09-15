import { requireAdmin } from "@/application/auth/session";
import type { MenuEntriesDto } from "@/application/site/dto";
import type { DashboardDeps } from "@/application/ports";

/**
 * `/sites/[site]/[menu]` 화면의 데이터를 만든다.
 *
 * 사이트나 메뉴가 없으면 `null` 이다. 메뉴는 **사이트 범위로** 찾는다 —
 * 슬러그가 사이트 안에서만 유일하므로 전역으로 찾으면 다른 사이트의 `works` 가 걸린다.
 */
export async function getMenuEntries(
  deps: DashboardDeps,
  siteSlug: string,
  menuSlug: string,
): Promise<MenuEntriesDto | null> {
  await requireAdmin(deps);

  const site = await deps.sites.findSiteBySlug(siteSlug);
  if (site === null) {
    return null;
  }

  const menu = await deps.sites.findNavigation(site.id, menuSlug);
  if (menu === null) {
    return null;
  }

  const entries = await deps.sites.listEntries({ navIds: [menu.id] });
  return {
    site,
    menu,
    entries,
    canUploadThumbnail: deps.thumbnails !== null,
  };
}
