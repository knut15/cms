import { requireAdmin } from "@/application/auth/session";
import type { SiteActionResult } from "@/application/site/dto";
import { discardThumbnail } from "@/application/site/thumbnail-upload";
import type { DashboardDeps } from "@/application/ports";

/**
 * 항목을 삭제한다. 없는 것을 지우는 것은 실패가 아니다 — 결과 상태가 같다.
 *
 * **등록된 썸네일도 함께 지운다.** 남겨 두면 아무 글도 가리키지 않는 이미지가
 * 사이트의 `public/` 에 쌓이고, 그때 가서는 어느 것이 버려진 것인지 알 수 없다.
 */
export async function deleteContentEntry(
  deps: DashboardDeps,
  input: { id: string; siteSlug: string },
): Promise<SiteActionResult> {
  await requireAdmin(deps);

  const target = await deps.sites.findEntry(input.id);
  if (target === null) {
    return { ok: true, message: "이미 삭제된 항목입니다." };
  }

  await deps.sites.deleteEntry(input.id);

  const site = await deps.sites.findSiteBySlug(input.siteSlug);
  if (site !== null) {
    await discardThumbnail(deps, site.id, target.thumbnail, null);
  }

  return { ok: true, message: `'${target.title}' 을(를) 삭제했습니다.` };
}
