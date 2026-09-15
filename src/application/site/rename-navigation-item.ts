import { requireAdmin } from "@/application/auth/session";
import type { SiteActionResult } from "@/application/site/dto";
import { NAVIGATION_ERROR_MESSAGE } from "@/application/site/messages";
import type { DashboardDeps } from "@/application/ports";
import { validateSlugDraft } from "@/domain/site/slug";

/**
 * 메뉴의 표시 이름을 바꾼다. **주소는 그대로다.**
 *
 * 이름 검증에 `validateSlugDraft` 를 그대로 쓴다 — 길이·공백 규칙이 추가와 같아야
 * 하고, 슬러그는 바꾸지 않으므로 현재 값을 그대로 넘겨 통과시킨다.
 */
export async function renameNavigationItem(
  deps: DashboardDeps,
  input: { siteSlug: string; slug: string; label: string },
): Promise<SiteActionResult> {
  await requireAdmin(deps);

  const site = await deps.sites.findSiteBySlug(input.siteSlug);
  if (site === null) {
    return { ok: false, message: "사이트를 찾을 수 없습니다." };
  }

  // 슬러그는 이미 쓰고 있는 값이라 중복 목록에서 자기 자신을 뺀다
  const existing = await deps.sites.listNavigation(site.id);
  const validated = validateSlugDraft(
    { name: input.label, slug: input.slug },
    existing
      .filter((item) => item.slug !== input.slug)
      .map((item) => item.slug),
  );

  if (!validated.ok) {
    return { ok: false, message: NAVIGATION_ERROR_MESSAGE[validated.error] };
  }

  const renamed = await deps.sites.renameNavigation(
    site.id,
    input.slug,
    validated.value.name,
  );
  if (renamed === null) {
    return { ok: false, message: "메뉴를 찾을 수 없습니다." };
  }

  return {
    ok: true,
    message: `메뉴 이름을 '${renamed.label}' 로 바꿨습니다.`,
  };
}
