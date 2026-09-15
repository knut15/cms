import { requireAdmin } from "@/application/auth/session";
import { ABOUT_ERROR_MESSAGE } from "@/application/preset/messages";
import type { SiteActionResult } from "@/application/site/dto";
import type { DashboardDeps } from "@/application/ports";
import { validateAboutCopy } from "@/domain/preset/preset";

/** 소개 화면(`/about`)의 제목·설명과 메타 문구를 고친다 */
export async function updateAbout(
  deps: DashboardDeps,
  input: {
    siteSlug: string;
    title: string;
    /** 빈 줄로 나눈 문단들. 나누는 일은 도메인이 한다 */
    body: string;
    metaTitle: string;
    metaDescription: string;
  },
): Promise<SiteActionResult> {
  await requireAdmin(deps);

  const repository = deps.presets;
  if (repository === null) {
    return { ok: false, message: "이 사이트는 소개 글을 파일로 두지 않습니다." };
  }

  const site = await deps.sites.findSiteBySlug(input.siteSlug);
  if (site === null) {
    return { ok: false, message: "사이트를 찾을 수 없습니다." };
  }

  const validated = validateAboutCopy(input);
  if (!validated.ok) {
    return { ok: false, message: ABOUT_ERROR_MESSAGE[validated.error] };
  }

  await repository.writeAbout(site.id, validated.value);
  return { ok: true, message: "소개 글을 저장했습니다." };
}
