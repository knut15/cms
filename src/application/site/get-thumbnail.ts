import { requireAdmin } from "@/application/auth/session";
import type { DashboardDeps } from "@/application/ports";
import type { ThumbnailFile } from "@/domain/site/thumbnail";

/**
 * 등록된 썸네일을 읽는다. 편집 화면의 미리보기가 쓴다.
 *
 * **CMS 가 직접 내보내야 한다.** 이미지는 사이트의 `public/` 에 있지 사이트가 그것을
 * 서빙하는 것은 배포된 뒤의 일이고, 편집 중인 사람은 지금 올린 그림을 지금 봐야 한다.
 *
 * 관리자 확인을 거친다 — 경로가 좁게 제한돼 있어도 이 응답은 사용자의 저장소 파일이다.
 * 대상이 없으면 `null` 이고, 404 로 만들지는 라우트가 정한다.
 */
export async function getThumbnail(
  deps: DashboardDeps,
  input: { siteSlug: string; path: string },
): Promise<ThumbnailFile | null> {
  await requireAdmin(deps);

  const store = deps.thumbnails;
  if (store === null) return null;

  const site = await deps.sites.findSiteBySlug(input.siteSlug);
  if (site === null) return null;

  return store.read(site.id, input.path);
}
