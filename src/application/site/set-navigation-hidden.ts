import { requireAdmin } from "@/application/auth/session";
import type { SiteActionResult } from "@/application/site/dto";
import type { DashboardDeps } from "@/application/ports";

/**
 * 메뉴를 사이트에서 감추거나 다시 보인다.
 *
 * **삭제가 아니다.** 글은 그대로 있고 사이트의 상단 메뉴에만 나오지 않는다 —
 * 준비가 덜 된 메뉴를 지웠다가 다시 만들면 그 안의 글이 사라진다.
 */
export async function setNavigationHidden(
  deps: DashboardDeps,
  input: { siteSlug: string; slug: string; hidden: boolean },
): Promise<SiteActionResult> {
  await requireAdmin(deps);

  const site = await deps.sites.findSiteBySlug(input.siteSlug);
  if (site === null) {
    return { ok: false, message: "사이트를 찾을 수 없습니다." };
  }

  const updated = await deps.sites.setNavigationHidden(
    site.id,
    input.slug,
    input.hidden,
  );
  if (updated === null) {
    return { ok: false, message: "메뉴를 찾을 수 없습니다." };
  }

  return {
    ok: true,
    message: input.hidden
      ? `'${updated.label}' 을(를) 사이트에서 감췄습니다. 글은 그대로 있습니다.`
      : `'${updated.label}' 을(를) 사이트에 다시 표시합니다.`,
  };
}
