import { requireAdmin } from "@/application/auth/session";
import type { SiteActionResult } from "@/application/site/dto";
import { SITE_ERROR_MESSAGE } from "@/application/site/messages";
import type { DashboardDeps } from "@/application/ports";
import { validateSlugDraft } from "@/domain/site/slug";

/**
 * 사이트를 추가한다.
 *
 * 중복 판정에 쓸 기존 슬러그는 **이 레이어가 읽어서 도메인에 넘긴다.**
 * 도메인은 저장소를 모르고, 저장소에 맡기면 DB 제약 위반 문자열이 화면까지 올라온다.
 */
export async function createSite(
  deps: DashboardDeps,
  input: { name: string; slug: string },
): Promise<SiteActionResult> {
  await requireAdmin(deps);

  const existing = await deps.sites.listSites();
  const validated = validateSlugDraft(
    input,
    existing.map((site) => site.slug),
  );

  if (!validated.ok) {
    return { ok: false, message: SITE_ERROR_MESSAGE[validated.error] };
  }

  const created = await deps.sites.createSite(validated.value);
  return { ok: true, message: `사이트 '${created.name}' 을(를) 추가했습니다.` };
}
