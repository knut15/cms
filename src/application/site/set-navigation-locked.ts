import { requireAdmin } from "@/application/auth/session";
import type { SiteActionResult } from "@/application/site/dto";
import type { DashboardDeps } from "@/application/ports";

/**
 * 메뉴의 콘텐츠를 편집 가능/불가로 바꾼다.
 *
 * **사이트 노출(`hidden`)과 무관하다.** 감춰 두고 계속 다듬을 수도, 내보내면서
 * 더는 손대지 않기로 할 수도 있다 — 두 축을 묶으면 그 조합이 사라진다.
 */
export async function setNavigationLocked(
  deps: DashboardDeps,
  input: { siteSlug: string; slug: string; locked: boolean },
): Promise<SiteActionResult> {
  await requireAdmin(deps);

  const site = await deps.sites.findSiteBySlug(input.siteSlug);
  if (site === null) {
    return { ok: false, message: "사이트를 찾을 수 없습니다." };
  }

  const updated = await deps.sites.setNavigationLocked(
    site.id,
    input.slug,
    input.locked,
  );
  if (updated === null) {
    return { ok: false, message: "메뉴를 찾을 수 없습니다." };
  }

  return {
    ok: true,
    message: input.locked
      ? `'${updated.label}' 의 콘텐츠를 편집할 수 없게 했습니다.`
      : `'${updated.label}' 의 콘텐츠를 다시 편집할 수 있습니다.`,
  };
}
