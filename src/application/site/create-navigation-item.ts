import { requireAdmin } from "@/application/auth/session";
import type { SiteActionResult } from "@/application/site/dto";
import { NAVIGATION_ERROR_MESSAGE } from "@/application/site/messages";
import type { DashboardDeps } from "@/application/ports";
import { validateSlugDraft } from "@/domain/site/slug";

/**
 * 사이트에 메뉴를 추가한다.
 *
 * 중복은 **그 사이트 안에서만** 본다 — 두 사이트가 같은 `works` 를 가질 수 있어야 한다.
 */
export async function createNavigationItem(
  deps: DashboardDeps,
  input: { siteSlug: string; name: string; slug: string },
): Promise<SiteActionResult> {
  await requireAdmin(deps);

  const site = await deps.sites.findSiteBySlug(input.siteSlug);
  if (site === null) {
    return { ok: false, message: "사이트를 찾을 수 없습니다." };
  }

  const existing = await deps.sites.listNavigation(site.id);
  const validated = validateSlugDraft(
    input,
    existing.map((item) => item.slug),
  );

  if (!validated.ok) {
    return { ok: false, message: NAVIGATION_ERROR_MESSAGE[validated.error] };
  }

  const created = await deps.sites.createNavigation(site.id, {
    label: validated.value.name,
    slug: validated.value.slug,
  });
  return { ok: true, message: `메뉴 '${created.label}' 을(를) 추가했습니다.` };
}
